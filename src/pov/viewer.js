import * as THREE from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { createArms } from "./arms.js";
import { createPanel } from "./panel.js";
import { carveHands } from "../characters/ravages.js";
import { detailHands } from "./skin.js";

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

const EYE_HEIGHT = 1.63;

/** Adam seen from inside, whatever the set: body, hands, eyes and System. */
export function createViewer(
  scene,
  camera,
  character,
  { carved = false } = {},
) {
  scene.add(character.root);
  detailHands(character.root);
  if (carved) carveHands(character.root);
  const arms = createArms(character.root);
  // Seen from inside: his own head is folded away, or it would hide the view.
  const skull = character.root.getObjectByName("head");
  const fingertip = character.root.getObjectByName("index_03_r");
  const tip = new THREE.Vector3();
  const panel = createPanel();
  scene.add(panel.mesh);
  const eyes = new ShaderPass(EyeShader);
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

  return {
    panel,
    eyes,
    /** His body for sample `s`, before the set moves. */
    stand(s, config, time) {
      if (skull) skull.scale.setScalar(1);
      character.root.rotation.y = 0;
      character.applyPose(s.pose, config, time);
      if (!s.standing) return;
      // Feet on the floor, shoulders just behind the eyes.
      const { yaw } = s.standing;
      const [px, py, pz] = s.camera.path;
      character.root.rotation.y = yaw;
      character.root.position.set(
        px - 0.13 * Math.sin(yaw),
        py - EYE_HEIGHT,
        pz - 0.13 * Math.cos(yaw),
      );
    },
    /** His hands, his view and the System, once every matrix is current. */
    look(s) {
      character.jointPosition("head", head);
      // Eyes sit above and in front of the head joint, whatever he looks at.
      aim(s.camera);
      const eye = head.clone().add(place([0, 0.075, 0.085]));
      eye.lerp(new THREE.Vector3(...s.camera.path), s.camera.free);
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
      camera.near = s.camera.near ?? (s.standing ? 0.26 : 0.17);
      camera.updateProjectionMatrix();

      if (s.panel) {
        // A label that belongs to something in the world, facing him.
        panel.mesh.position.set(...s.panel.at);
        panel.mesh.quaternion.copy(gaze.quaternion);
      } else {
        aim(s.anchor);
        panel.mesh.position.copy(eye).add(place([0, 0.015, 0.56]));
        panel.mesh.quaternion.copy(gaze.quaternion);
      }
      panel.set(s.page, s.system, s.pulse, s.countdown, s.panel?.size);
      if (s.touch?.amount > 0) {
        panel.mesh.updateMatrixWorld();
        character.root.updateMatrixWorld(true);
        fingertip?.getWorldPosition(tip);
        panel.touch(panel.mesh.worldToLocal(tip), s.touch);
      } else panel.touch(null);
      eyes.uniforms.uBlur.value = s.blur;
      eyes.uniforms.uLids.value = s.inner ? 0 : s.lids;
      return eye;
    },
  };
}
