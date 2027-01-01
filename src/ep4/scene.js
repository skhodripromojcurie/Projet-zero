import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createAvenue } from "../environments/avenue.js";
import { ageShopFront, strewStreet } from "../environments/aftermath.js";
import { createIronBar } from "../environments/iron-bar.js";
import { createShop } from "../environments/shop.js";
import { createStaffCorner } from "../environments/staff-corner.js";
import { createStreet } from "../environments/street.js";
import { RACK } from "../environments/shop-plan.js";
import { createPipeline, createRenderer } from "../scenes/rendering.js";
import { createPlayer } from "../actors/cast.js";
import { createSheet } from "../pov/sheet.js";
import { createViewer } from "../pov/viewer.js";
import { CUES as BEFORE } from "../ep3/cues.js";
import { skidOf } from "../ep3/props.js";
import { mix, noise, smooth } from "../animations/curves.js";
import { DEAD } from "./people.js";
import { CUES, LAST, sampleEpisode } from "./timeline.js";

/** The street only exists while he can see the window. */
export const zonesAt = (t) => ({
  street: t > CUES.leave - 0.5,
  store: true,
});

/** cast: Adam, the one under the shelf, the woman, the man at the window. */
export function createSystemShot(canvas, config, cast) {
  const [adam, worker, woman, man] = cast;
  const strands = config.quality === "standard" ? 1800 : 5000;
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#66798a");
  scene.fog = new THREE.FogExp2("#71828f", 0.022);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(75, 9 / 16, 0.14, 60);

  const had = new Set(scene.children);
  const street = createStreet(scene);
  const avenue = createAvenue(scene);
  street.root.getObjectByName("Faisceau des phares").intensity *= 0.5;
  const wind = strewStreet(avenue.root);
  const outside = new THREE.Group();
  outside.name = "Rue";
  for (const child of scene.children.filter((one) => !had.has(one)))
    outside.add(child);
  scene.add(outside);

  const parts = createShop(scene);
  ageShopFront(parts.root, parts.door);
  const reserve = parts.root.getObjectByName("Réserve");
  const corner = createStaffCorner(reserve);
  const pane = parts.root.getObjectByName("Vitrine");
  const paneAt = pane.position.x;
  const bar = createIronBar(scene);

  // The room exactly as the last episode left it.
  parts.door.rotation.y = LAST.shopDoor;
  parts.bolt.rotation.x = LAST.bolt;
  parts.pass.rotation.y = LAST.storeDoor;
  parts.unstable.rotation.x = LAST.lean;
  parts.unstable.position.z = RACK.z + skidOf(LAST.lean);
  const floor = parts.root.position.y;
  const settle = (object, { position: [x, y, z], rotation }) => {
    object.position.set(x, y - floor, z);
    object.rotation.set(...rotation, "YXZ");
  };
  LAST.cartons.forEach((state, i) => settle(parts.load[i], state));
  settle(parts.loose, LAST.loose);

  const people = {
    worker: createPlayer(scene, worker, { strands, soiled: true, pale: 2.6 }),
    woman: createPlayer(scene, woman, {
      strands,
      tint: "#4a3138",
      pale: 3.4,
      torn: false,
    }),
    man: createPlayer(scene, man, { strands, pale: 1.3 }),
  };
  const viewer = createViewer(scene, camera, adam, { carved: true });
  const { eyes } = viewer;
  const sheet = createSheet(scene);
  const pipeline = createPipeline(renderer, scene, camera, [eyes]);
  pipeline.setQuality(config.quality);

  const { bulb, bounce } = parts.lights;
  const power = { bulb: bulb.intensity, bounce: bounce.intensity };
  const tube = parts.tubes.store.color.clone();
  const up = new THREE.Vector3(0, 1, 0);
  const along = new THREE.Vector3();
  const local = ([x, y, z]) => [x, y - floor, z];

  return {
    render(time) {
      const s = sampleEpisode(time);
      viewer.stand(s, config, time);
      const on = zonesAt(time);
      outside.visible = on.street;
      if (on.street) {
        street.update(BEFORE.end + time, true);
        wind.update(BEFORE.end + time);
      }
      // An old tube: it breathes, and sometimes misses a beat.
      const pulse50 =
        LAST.storeLight *
        (1 +
          0.035 * noise(time * 9, 17) -
          0.3 * (noise(Math.floor(time * 13), 29) > 0.93 ? 1 : 0));
      bulb.intensity = power.bulb * pulse50;
      bounce.intensity = power.bounce * mix(1, pulse50, 0.6);
      parts.tubes.store.color.copy(tube).multiplyScalar(pulse50);

      corner.update({
        small: { ...s.small, position: local(s.small.position) },
        drip: s.drip,
        draught: s.draught,
        bag: { ...s.bag, at: local(s.bag.at) },
        bottle: { ...s.bottle, at: local(s.bottle.at) },
      });
      pane.position.x = paneAt + s.glass;
      bar.position.set(...s.bar.at);
      bar.quaternion.setFromUnitVectors(up, along.set(...s.bar.dir));
      people.worker.apply(DEAD, config, BEFORE.end);
      people.woman.apply(s.woman, config, time);
      people.man.apply(s.man, config, time);
      scene.updateMatrixWorld(true);

      viewer.look(s);
      viewer.panel.mesh.visible = false;
      sheet.set(s.sheet);
      renderer.toneMappingExposure = config.exposure * 1.45 * s.adapt;
      scene.environmentIntensity =
        0.1 + 0.03 * smooth(CUES.leave, CUES.cover, time);
      pipeline.render(time);
    },
    setSize(width, height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      eyes.uniforms.uAspect.value = width / height;
      pipeline.setSize(width, height);
    },
    scene,
    camera,
    pipeline,
    people,
  };
}
