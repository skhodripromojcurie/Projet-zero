import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createAvenue } from "../environments/avenue.js";
import { createEntrance } from "../environments/entrance.js";
import { createIronBar } from "../environments/iron-bar.js";
import { createLanding } from "../environments/landing.js";
import { createShop } from "../environments/shop.js";
import { createStreet } from "../environments/street.js";
import { createPipeline, createRenderer } from "../scenes/rendering.js";
import { createPlayer } from "../actors/cast.js";
import { createReflection } from "../pov/reflection.js";
import { createViewer } from "../pov/viewer.js";
import { CUES as BEFORE } from "../ep2/cues.js";
import { lampAt } from "../ep2/light.js";
import { cartAt } from "../ep2/props.js";
import { mix, smooth } from "../animations/curves.js";
import { firstAt, packAt, runnerAt, stoopedAt, workerAt } from "./people.js";
import { RACK } from "../environments/shop-plan.js";
import { skidOf } from "./props.js";
import { CUES, sampleEpisode } from "./timeline.js";

/** What is worth lighting and drawing at t: he only ever sees one place. */
export const zonesAt = (t) => ({
  stairs: t < 12.6,
  hall: t > 6 && t < 22,
  street: t > 9 && t < 51.5,
  shop: t > 12,
  store: t > 35,
});

/** cast: Adam, the first one, the three others, the one who worked here. */
export function createFirstBloodShot(canvas, config, cast) {
  const [adam, first, d, c, b, c2, worker] = cast;
  // Fewer strands of hair when it plays live, on a phone.
  const strands = config.quality === "standard" ? 1800 : 5000;
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b1015");
  scene.fog = new THREE.FogExp2("#16212a", 0.03);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(75, 9 / 16, 0.26, 60);

  /** Everything `build` adds to the scene, in one group. */
  const zone = (name, build) => {
    const had = new Set(scene.children);
    const result = build();
    const root = new THREE.Group();
    root.name = name;
    for (const child of scene.children.filter((one) => !had.has(one)))
      root.add(child);
    scene.add(root);
    return { root, ...result };
  };
  const stairs = zone("Escalier", () =>
    createLanding(scene, { from: -2, to: 1, street: true }),
  );
  const hall = zone("Hall", () => createEntrance(scene, stairs.walls));
  const street = zone("Rue", () => {
    const { root, ...rest } = createStreet(scene);
    const avenue = createAvenue(scene);
    return { ...rest, avenue };
  });
  const shop = zone("Commerce", () => ({ parts: createShop(scene) }));
  const { parts } = shop;
  const reserve = parts.root.getObjectByName("Réserve");
  const bar = createIronBar(scene);

  const people = {
    first: createPlayer(scene, first, { strands, soiled: true }),
    others: [
      createPlayer(scene, c, { strands }),
      createPlayer(scene, d, { strands }),
      createPlayer(scene, b, { strands }),
      createPlayer(scene, c2, { strands, tint: "#6f7f8c" }),
    ],
    worker: createPlayer(scene, worker, { strands }),
  };
  const viewer = createViewer(scene, camera, adam);
  const { panel, eyes } = viewer;
  const reflection = createReflection(scene, camera);
  const pipeline = createPipeline(renderer, scene, camera, [eyes]);
  pipeline.setQuality(config.quality);

  const { neon, bulb } = parts.lights;
  const power = { neon: neon.intensity, bulb: bulb.intensity };
  const colour = {
    shop: parts.tubes.shop.color.clone(),
    store: parts.tubes.store.color.clone(),
  };
  const night = scene.background.clone();
  const morning = new THREE.Color("#66798a");
  const haze = [scene.fog.color.clone(), new THREE.Color("#71828f")];
  const up = new THREE.Vector3(0, 1, 0);
  const along = new THREE.Vector3();

  return {
    render(time) {
      const s = sampleEpisode(time);
      viewer.stand(s, config, time);
      const on = zonesAt(time);
      stairs.root.visible = on.stairs;
      hall.root.visible = on.hall;
      street.root.visible = on.street;
      shop.root.visible = on.shop;
      reserve.visible = on.store;

      // Kicked out of the way on the half-landing.
      const cart = cartAt(BEFORE.end + time);
      const kicked = smooth(2.75, 3.15, time);
      stairs.cart.root.position.set(
        mix(cart.position[0], 5.52, kicked),
        cart.position[1],
        mix(cart.position[2], 7.9, kicked),
      );
      stairs.cart.root.rotation.set(
        cart.roll,
        cart.yaw + 0.9 * kicked,
        cart.pitch,
        "YZX",
      );
      for (const wheel of stairs.cart.wheels) wheel.rotation.z = cart.spin;

      hall.door.rotation.y = s.streetDoor;
      parts.door.rotation.y = s.shopDoor;
      parts.bolt.rotation.x = s.bolt;
      parts.bell.rotation.z = s.bell;
      parts.clapper.position.x =
        -0.02 * Math.sign(s.bell) * Math.min(1, Math.abs(s.bell) * 9);
      parts.pass.rotation.y = s.storeDoor;
      parts.unstable.rotation.x = s.lean;
      parts.unstable.position.z = RACK.z + skidOf(s.lean);
      const floor = parts.root.position.y;
      s.cartons.forEach(({ position: [x, y, z], rotation }, i) => {
        parts.load[i].position.set(x, y - floor, z);
        parts.load[i].rotation.set(...rotation, "YXZ");
      });
      const { position, rotation } = s.loose;
      parts.loose.position.set(position[0], position[1] - floor, position[2]);
      parts.loose.rotation.set(...rotation, "YXZ");
      neon.intensity = power.neon * s.tube;
      parts.tubes.shop.color.copy(colour.shop).multiplyScalar(s.tube);
      bulb.intensity = power.bulb * s.storeLight;
      parts.tubes.store.color.copy(colour.store).multiplyScalar(s.storeLight);

      bar.position.set(...s.bar.at);
      bar.quaternion.setFromUnitVectors(up, along.set(...s.bar.dir));

      people.first.apply(firstAt(time), config, time);
      packAt(time).forEach((state, i) =>
        people.others[i].apply(
          // In the street there are others: the same bodies, further away.
          (i === 2 && runnerAt(time)) || (i === 3 && stoopedAt(time)) || state,
          config,
          time,
        ),
      );
      people.worker.apply(workerAt(time), config, time);
      scene.updateMatrixWorld(true);

      viewer.look(s);
      // The same dying block as before; daylight comes up from the hall.
      const lamp = lampAt(BEFORE.end + time);
      const day = smooth(6.5, 11, time);
      stairs.dim(mix(lamp, 1, day), mix(1, 1.6, day));
      reflection.update((1 - smooth(8.5, 10.5, time)) * mix(0.12, 0.42, lamp));
      panel.mesh.renderOrder = 5;
      const out = smooth(9.5, 12.4, time) * (1 - smooth(50.5, 51.5, time));
      const inside = smooth(21.5, 23.4, time);
      scene.background.copy(night).lerp(morning, out);
      scene.fog.color.copy(haze[0]).lerp(haze[1], out);
      scene.fog.density = mix(0.03, 0.022, out);
      renderer.toneMappingExposure = config.exposure * 1.45 * s.adapt;
      scene.environmentIntensity =
        mix(0.032, 0.07, smooth(6.5, 11, time)) +
        0.2 * out * (1 - inside) +
        0.03 * inside;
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
export { CUES };
