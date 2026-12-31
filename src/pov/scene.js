import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createApartment } from "../environments/apartment.js";
import { facadeTexture } from "../environments/exterior.js";
import { box } from "../environments/objects.js";
import { createStreet, STREET_Y } from "../environments/street.js";
import { createHallway } from "../environments/hallway.js";
import { createBelongings } from "../environments/belongings.js";
import { createRenderer, createPipeline } from "../scenes/rendering.js";
import { dressStranger } from "./stranger.js";
import { createViewer } from "./viewer.js";
import { LEVER, samplePov } from "./timeline.js";

// The facade is pushed back to make room for a real street, and enlarged by as
// much: from the bed the view is unchanged.
const FACADE = 1.24;

/** Someone stands still in the lit window across the street, facing Adam. */
function createWatcher() {
  const body = new THREE.Shape();
  body.moveTo(-0.27, 0);
  body.lineTo(-0.27, 1.22);
  body.quadraticCurveTo(-0.25, 1.4, -0.07, 1.44);
  body.lineTo(-0.07, 1.52);
  body.absellipse(0, 1.63, 0.105, 0.145, Math.PI * 1.25, -Math.PI * 0.25, true);
  body.lineTo(0.07, 1.44);
  body.quadraticCurveTo(0.25, 1.4, 0.27, 1.22);
  body.lineTo(0.27, 0);
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(body),
    new THREE.MeshBasicMaterial({ color: "#0c0f12", fog: false }),
  );
  mesh.name = "Silhouette d’en face";
  mesh.position.set(-14.9, -2.48, 3.86);
  mesh.scale.setScalar(FACADE);
  mesh.rotation.y = Math.PI / 2;
  return mesh;
}

export function createPovShot(canvas, config, character, stranger) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0e151b");
  scene.fog = new THREE.FogExp2("#16212a", 0.03);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  // The near plane also clears what is left of his neck under the view.
  const camera = new THREE.PerspectiveCamera(80, 9 / 16, 0.17, 45);
  const apartment = createApartment(scene);
  const facade = scene.getObjectByName("Immeuble d’en face");
  const facadeLit = facade.material.map;
  const facadeDark = facadeTexture(false);
  facade.position.set(-14.99, 0.27, 0.24);
  facade.scale.setScalar(FACADE);
  scene.getObjectByName("Toits").position.set(-14.95, 12.5, 0);
  const street = createStreet(scene);
  const beam = scene.getObjectByName("Faisceau des phares");
  const headlights = scene.getObjectByName("Phare").material;
  const beamPower = beam.intensity;
  createBelongings(scene);
  const hall = createHallway(scene);
  // The bedroom door gets hinges (on his left) and a handle on both sides.
  const { door } = apartment.objects;
  const hinge = new THREE.Group();
  hinge.position.set(0.59, 0, 0);
  door.add(hinge);
  for (const name of ["Porte fermée", "Poignée"]) {
    const part = door.children.find((child) => child.name === name);
    part.position.x -= 0.59;
    hinge.add(part);
  }
  // A lever that turns about its spindle, on a round rose.
  const latch = new THREE.Group();
  const metal = hinge.children[1].material;
  hinge.remove(hinge.children[1]);
  latch.position.set(LEVER.arm, LEVER.y, LEVER.z);
  const turned = (radius, length, z, x = 0) => {
    const part = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, length, 24).rotateX(
        Math.PI / 2,
      ),
      metal,
    );
    part.position.set(x, 0, z);
    part.castShadow = true;
    latch.add(part);
  };
  turned(0.027, 0.008, 0.047);
  turned(0.009, 0.05, 0.024);
  const lever = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0105, 0.115, 8, 18).rotateZ(Math.PI / 2),
    metal,
  );
  lever.name = "Béquille";
  lever.position.x = 0.057;
  lever.castShadow = true;
  latch.add(lever);
  hinge.add(latch);
  const moulding = hinge.children[0].material.clone();
  moulding.color.multiplyScalar(1.18);
  for (const [y, h] of [
    [0.6, 0.8],
    [1.68, 0.92],
  ])
    for (const z of [-0.036, 0.036])
      box(hinge, "Moulure", [0.8, h, 0.014], [-0.59, y, z], moulding);

  // The other person: same skeleton, kept too dark to be recognised.
  let dress;
  if (stranger) {
    dress = dressStranger(stranger.root);
    scene.add(stranger.root);
  }
  const watcher = createWatcher();
  scene.add(watcher);
  const shade = apartment.lamp.parent.getObjectByName("Table de chevet");
  const viewer = createViewer(scene, camera, character);
  const { panel, eyes } = viewer;
  const pipeline = createPipeline(renderer, scene, camera, [eyes]);
  pipeline.setQuality(config.quality);

  const glowing = [];
  shade.traverse((object) => {
    if (object.material?.emissiveIntensity && object.material.emissive.getHex())
      glowing.push([object.material, object.material.emissiveIntensity]);
  });
  const bulb = scene.getObjectByName("Ampoule");
  const clock = scene.getObjectByName("Affichage 06:42");
  const clockLight = shade.children.find((child) => child.isPointLight);
  const clockGlow = clockLight?.intensity ?? 0;

  return {
    camera,
    pipeline,
    render(time) {
      const s = samplePov(time);
      viewer.stand(s, config, time);
      const other = s.street.passerby;
      if (stranger) {
        stranger.root.visible = Boolean(other);
        if (other) {
          stranger.applyPose(other.pose, config, time);
          const [x, y, z] = other.position;
          stranger.root.position.set(x, STREET_Y + y, z);
          stranger.root.rotation.y = other.yaw;
          dress(other.torn, time);
        }
      }
      hinge.rotation.y = s.door;
      latch.rotation.z = -s.latch;
      street.update(time, s.street.on && time > 9);
      beam.intensity = beamPower * s.street.beam;
      headlights.color
        .set("#fff3d8")
        .multiplyScalar(0.06 + 0.94 * s.street.beam);
      hall.update({ time, ...s.hall });
      scene.updateMatrixWorld(true);
      viewer.look(s);
      // Eyes shut: everything goes but the panel.
      for (const object of scene.children)
        if (object !== panel.mesh) object.visible = !s.inner;
      if (stranger && !other) stranger.root.visible = false;
      if (!s.hall.on) hall.root.visible = false;
      scene.background.set(s.inner ? "#000000" : "#0e151b");

      const dawn = config.coldLight;
      renderer.toneMappingExposure =
        config.exposure * (1.45 + 0.1 * s.power) * s.adapt;
      scene.environmentIntensity = 0.05 + 0.07 * s.power;
      apartment.cold.intensity = dawn * (1.5 + 0.9 * s.power);
      apartment.windowGlow.intensity = dawn * 0.45;
      apartment.shaft.update(time, dawn);
      apartment.lamp.intensity = config.lampLight * 0.5 * s.power;
      apartment.sodium.intensity = 18 * s.power;
      const lit = s.power > 0.5 ? facadeLit : facadeDark;
      facade.material.map = facade.material.emissiveMap = lit;
      facade.material.emissiveIntensity = 0.1 + 0.22 * s.power;
      for (const [material, base] of glowing)
        material.emissiveIntensity = base * s.power;
      watcher.visible = s.power > 0.5;
      bulb.visible = clock.visible = s.power > 0.5;
      if (clockLight) clockLight.intensity = clockGlow * s.power;
      apartment.duvet.update(s.standing ? null : character);
      // From above, the slack hides the jumper that would show through.
      apartment.duvet.mesh.position.y = 0.045;
      pipeline.render(time);
    },
    setSize(width, height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      eyes.uniforms.uAspect.value = width / height;
      pipeline.setSize(width, height);
    },
  };
}
