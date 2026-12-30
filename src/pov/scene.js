import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { createApartment } from "../environments/apartment.js";
import { createRenderer, createPipeline } from "../scenes/rendering.js";
import { createArms } from "./arms.js";
import { createPanel } from "./panel.js";
import { samplePov } from "./timeline.js";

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
  mesh.position.set(-11.93, -1.72, 2.92);
  mesh.rotation.y = Math.PI / 2;
  return mesh;
}

export function createPovShot(canvas, config, character) {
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
  const street = scene.getObjectByName("Immeuble d’en face").material;
  const watcher = createWatcher();
  scene.add(watcher);
  const shade = apartment.lamp.parent.getObjectByName("Table de chevet");
  scene.add(character.root);
  const arms = createArms(character.root);
  // Seen from inside: his own head is folded away, or it would hide the view.
  const skull = character.root.getObjectByName("head");
  const panel = createPanel(config);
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
      character.applyPose(s.pose, config, time);
      scene.updateMatrixWorld(true);
      character.jointPosition("head", head);

      // Eyes sit above and in front of the head joint, whatever he looks at.
      aim(s.camera);
      const eye = head.clone().add(place([0, 0.075, 0.085]));
      eye.y += s.camera.lift;
      if (arms)
        for (const side of ["L", "R"]) {
          arms.curl(side, 0.3);
          for (const goal of s.hands[side])
            arms.reach(side, {
              ...goal,
              target: place(goal.target).add(eye),
              fingers: place(goal.fingers),
              palm: place(goal.palm),
              elbow: place(goal.elbow),
            });
        }
      if (skull) skull.scale.setScalar(0.0001);

      aim(s.camera, s.camera.roll);
      camera.position.copy(eye);
      camera.quaternion.copy(gaze.quaternion);
      camera.fov = s.camera.fov;
      camera.updateProjectionMatrix();

      aim(s.anchor);
      panel.mesh.position.copy(eye).add(place([0, 0.015, 0.56]));
      panel.mesh.quaternion.copy(gaze.quaternion);
      panel.set(s.system, s.pulse);

      const dawn = config.coldLight;
      renderer.toneMappingExposure = config.exposure * (1.45 + 0.1 * s.power);
      scene.environmentIntensity = 0.05 + 0.07 * s.power;
      apartment.cold.intensity = dawn * (1.5 + 0.9 * s.power);
      apartment.windowGlow.intensity = dawn * 0.45;
      apartment.shaft.update(time, dawn);
      apartment.lamp.intensity = config.lampLight * 0.5 * s.power;
      apartment.sodium.intensity = 18 * s.power;
      street.emissiveIntensity = 0.1 + 0.22 * s.power;
      for (const [material, base] of glowing)
        material.emissiveIntensity = base * s.power;
      watcher.visible = s.power > 0.5;
      bulb.visible = clock.visible = s.power > 0.5;
      if (clockLight) clockLight.intensity = clockGlow * s.power;
      apartment.duvet.update(character);
      // From above, the slack hides the jumper that would show through.
      apartment.duvet.mesh.position.y = 0.045;
      eyes.uniforms.uBlur.value = s.blur;
      eyes.uniforms.uLids.value = s.lids;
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
