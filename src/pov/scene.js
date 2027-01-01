import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createApartment } from "../environments/apartment.js";
import { facadeTexture } from "../environments/exterior.js";
import { box } from "../environments/objects.js";
import { createStreet, STREET_Y } from "../environments/street.js";
import { createHallway } from "../environments/hallway.js";
import { createBelongings } from "../environments/belongings.js";
import { createRenderer, createPipeline } from "../scenes/rendering.js";
import { createPlayer } from "../actors/cast.js";
import { createViewer } from "./viewer.js";
import { FACADE, createDistance, createWatcher } from "./across.js";
import { chainLineAt } from "../ep2/props.js";
import { LEVER, samplePov } from "./timeline.js";

export function createPovShot(canvas, config, [character, runner, walker]) {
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
  createDistance(scene, facadeDark);
  const beam = scene.getObjectByName("Faisceau des phares");
  const headlights = scene.getObjectByName("Phare").material;
  const beamPower = beam.intensity;
  createBelongings(scene);
  // Out of the way of his feet and of the bedroom door.
  scene.getObjectByName("Sac à dos").position.set(0.02, 0, 2.7);
  const hall = createHallway(scene);
  const hooked = chainLineAt(0);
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

  const people = {
    // Adam's body, kept too dark to be recognised.
    runner: createPlayer(scene, runner, { strands: 0, shade: 0.3 }),
    walker: createPlayer(scene, walker, {
      soiled: true,
      shade: 0.68,
      fill: 0.7,
    }),
  };
  const watcher = createWatcher();
  scene.add(watcher.root);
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
    scene,
    camera,
    pipeline,
    render(time) {
      const s = samplePov(time);
      viewer.stand(s, config, time);
      const other = s.street.passerby;
      for (const [who, player] of Object.entries(people)) {
        const [x, y, z] = other?.position ?? [];
        player.apply(
          other?.who === who
            ? { ...other, position: [x, STREET_Y + y, z] }
            : null,
          config,
          time,
        );
      }
      hinge.rotation.y = s.door;
      latch.rotation.z = -s.latch;
      street.update(time, s.street.on && time > 9);
      beam.intensity = beamPower * s.street.beam;
      headlights.color
        .set("#fff3d8")
        .multiplyScalar(0.06 + 0.94 * s.street.beam);
      hall.update({ time, ...s.hall });
      // Hooked on, as the next episode finds it.
      hall.hang(hooked, time, s.hall.shock);
      scene.updateMatrixWorld(true);
      viewer.look(s);
      // Eyes shut: everything goes but the panel.
      for (const object of scene.children)
        if (object !== panel.mesh) object.visible = !s.inner;
      for (const who in people)
        if (other?.who !== who) people[who].root.visible = false;
      if (!s.hall.on) hall.root.visible = false;
      if (s.unseen) character.root.visible = false;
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
      watcher.update(time, s.power);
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
