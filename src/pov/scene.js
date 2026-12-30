import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { createApartment } from "../environments/apartment.js";
import { facadeTexture } from "../environments/exterior.js";
import { box } from "../environments/objects.js";
import { createStreet, STREET_Y } from "../environments/street.js";
import { createHallway } from "../environments/hallway.js";
import { createBelongings } from "../environments/belongings.js";
import { createRenderer, createPipeline } from "../scenes/rendering.js";
import { createArms } from "./arms.js";
import { detailHands } from "./skin.js";
import { dressStranger } from "./stranger.js";
import { createPanel } from "./panel.js";
import { LEVER, samplePov } from "./timeline.js";

// His eyes: focus (golden-angle disc blur), then the eyelids.
const EyeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uBlur: { value: 0 },
    uLids: { value: 0 },
    uAspect: { value: 9 / 16 },
  },
  vertexShader: `varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uBlur; uniform float uLids; uniform float uAspect;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (uBlur > 0.003) {
        for (int i = 1; i < 48; i++) {
          float a = float(i) * 2.39996;
          float r = sqrt(float(i) / 48.0) * uBlur * 0.03;
          c += texture2D(tDiffuse, vUv + r * vec2(cos(a) / uAspect, sin(a))).rgb;
        }
        c /= 48.0;
      }
      vec2 p = vUv - 0.5;
      float open = 1.0 - uLids;
      float edge = open * 0.95 - 0.08 * uLids - p.x * p.x * (1.1 - 0.7 * open);
      float soft = 0.05 + 0.1 * open;
      c *= smoothstep(-soft, soft, edge - abs(p.y + 0.06 * uLids));
      gl_FragColor = vec4(c, 1.0);
    }`,
};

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

const EYE_HEIGHT = 1.63;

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
  scene.add(character.root);
  detailHands(character.root);
  const arms = createArms(character.root);
  // Seen from inside: his own head is folded away, or it would hide the view.
  const skull = character.root.getObjectByName("head");
  const panel = createPanel();
  scene.add(panel.mesh);
  const eyes = new ShaderPass(EyeShader);
  const pipeline = createPipeline(renderer, scene, camera, [eyes]);
  pipeline.setQuality(config.quality);

  const head = new THREE.Vector3();
  const gaze = new THREE.Object3D();
  gaze.rotation.order = "YXZ";
  const aim = ({ yaw, pitch }, roll = 0) => {
    // Adam faces +z, a camera looks down -z.
    gaze.rotation.set(pitch, Math.PI + yaw, roll);
    gaze.updateMatrix();
  };
  // [right, up, forward] in the frame of his gaze.
  const place = ([x, y, z]) =>
    new THREE.Vector3(x, y, -z).applyQuaternion(gaze.quaternion);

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
    render(time) {
      const s = samplePov(time);
      if (skull) skull.scale.setScalar(1);
      character.root.rotation.y = 0;
      character.applyPose(s.pose, config, time);
      const [px, py, pz] = s.camera.path;
      if (s.standing) {
        // Feet on the floor, shoulders just behind the eyes.
        const { yaw } = s.standing;
        character.root.rotation.y = yaw;
        character.root.position.set(
          px - 0.13 * Math.sin(yaw),
          py - EYE_HEIGHT,
          pz - 0.13 * Math.cos(yaw),
        );
      }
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
      character.jointPosition("head", head);

      // Eyes sit above and in front of the head joint, whatever he looks at.
      aim(s.camera);
      const eye = head.clone().add(place([0, 0.075, 0.085]));
      eye.lerp(new THREE.Vector3(px, py, pz), s.camera.free);
      eye.y += s.camera.lift;
      if (arms)
        for (const side of ["L", "R"]) {
          arms.curl(side, 0.3);
          for (const goal of s.hands[side]) {
            // Goals are given in his gaze, or in the room when he touches it.
            const turn = goal.world ? (v) => new THREE.Vector3(...v) : place;
            const target = turn(goal.target);
            arms.reach(side, {
              ...goal,
              target: goal.world ? target : target.add(eye),
              fingers: turn(goal.fingers),
              palm: turn(goal.palm),
              elbow: turn(goal.elbow),
            });
          }
        }
      if (skull) skull.scale.setScalar(0.0001);

      aim(s.camera, s.camera.roll);
      camera.position.copy(eye);
      camera.quaternion.copy(gaze.quaternion);
      camera.fov = s.camera.fov;
      // Standing, his own collar is the nearest thing to clear.
      camera.near = s.standing ? 0.26 : 0.17;
      camera.updateProjectionMatrix();

      aim(s.anchor);
      panel.mesh.position.copy(eye).add(place([0, 0.015, 0.56]));
      panel.mesh.quaternion.copy(gaze.quaternion);
      panel.set(s.page, s.system, s.pulse, s.countdown);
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
      eyes.uniforms.uBlur.value = s.blur;
      eyes.uniforms.uLids.value = s.inner ? 0 : s.lids;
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
