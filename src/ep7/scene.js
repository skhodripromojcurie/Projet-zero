import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createPlayer } from "../actors/cast.js";
import { mix, smooth } from "../animations/curves.js";
import {
  createBackpack,
  createBottle,
  PACK_STANDS,
} from "../environments/backpack.js";
import { createIronBar, layBar } from "../environments/iron-bar.js";
import { createKeys } from "../environments/keys.js";
import { createNight } from "../environments/night.js";
import { createResidenceB } from "../environments/residence-b.js";
import { FLAT, UPPER } from "../environments/residence-plan.js";
import { createResidenceStreet } from "../environments/residence-street.js";
import { createSnack } from "../environments/snack.js";
import { createTorch } from "../environments/survival-kit.js";
import { chestAt } from "../ep6/props.js";
import { createBook } from "../pov/book.js";
import { createSheet } from "../pov/sheet.js";
import { createViewer } from "../pov/viewer.js";
import { createPipeline, createRenderer } from "../scenes/rendering.js";
import { TABLE_SHIFT, TORCH_AT } from "./props.js";
import { sampleEpisode } from "./timeline.js";

const PUSHED = chestAt(80);
/** cast: Adam, three who drift in the street, and the one who stands still. */
export function createNightShot(canvas, config, cast) {
  const [adam, ...others] = cast;
  const strands = config.quality === "standard" ? 1400 : 3600;
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a111b");
  scene.fog = new THREE.FogExp2("#0d1622", 0.012);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(62, 9 / 16, 0.1, 130);

  const street = createResidenceStreet(scene);
  const house = createResidenceB(scene);
  const night = createNight(scene);
  for (const light of house.lights) light.visible = false;
  house.table.position.z += TABLE_SHIFT;

  /* What he emptied out of his bag. */
  const snack = createSnack(scene);
  const bottle = createBottle(scene);
  const torch = createTorch(scene);
  torch.root.position.set(...TORCH_AT);
  torch.root.rotation.z = Math.PI / 2;
  const pack = createBackpack(scene);
  pack.set({
    at: [-12.92, UPPER + 0.51 + PACK_STANDS, -33.0],
    yaw: 0.35,
    zip: 0.35,
    gape: 0.4,
    sag: 0.9,
  });
  const keys = createKeys(scene);
  keys.set(
    {
      at: [-12.93, UPPER + 0.42, -32.02],
      dir: [0.5, 0, 0.8],
      face: 0,
      turn: 0,
    },
    [-12.1, UPPER + 1.25, -32.7],
  );
  const bar = createIronBar(scene);

  /* The torch on the table, its disc on the ceiling, and what comes back. */
  const beam = new THREE.SpotLight("#ffe3b8", 0, 5, 0.5, 0.75, 1.1);
  beam.name = "Faisceau de la lampe";
  beam.position.set(TORCH_AT[0], TORCH_AT[1] + 0.08, TORCH_AT[2]);
  beam.target.position.set(TORCH_AT[0], UPPER + 3, TORCH_AT[2] + 0.1);
  const bounce = new THREE.PointLight("#ffd9a8", 0, 8, 1.25);
  bounce.name = "Lumière du plafond";
  bounce.position.set(TORCH_AT[0], UPPER + FLAT.height - 0.35, TORCH_AT[2]);
  const spill = new THREE.PointLight("#ffe0b4", 0, 1.3, 1.6);
  spill.name = "Autour de la lampe";
  spill.position.set(TORCH_AT[0], TORCH_AT[1] + 0.2, TORCH_AT[2]);
  // Night through the gap in the curtains.
  const cold = new THREE.SpotLight("#8db4ea", 0, 11, 0.62, 0.7, 1.1);
  cold.name = "Lueur de la rue";
  cold.position.set(-7.2, UPPER + 2.9, -30.7);
  cold.target.position.set(-12.6, UPPER + 0.1, -30.9);
  cold.castShadow = true;
  cold.shadow.mapSize.set(1024, 1024);
  cold.shadow.bias = -0.0001;
  const hush = new THREE.PointLight("#5d7fb4", 0, 6, 1.1);
  hush.name = "Pénombre";
  hush.position.set(-11.6, UPPER + 1.9, -30.9);
  const lap = new THREE.PointLight("#ffdcb0", 0, 2, 1.4);
  lap.name = "Mur du canapé";
  scene.add(lap, beam, beam.target, bounce, spill, cold, cold.target, hush);

  const sheet = createSheet(scene);
  const book = createBook(scene);
  const looks = [
    { pale: 1.3 },
    { pale: 3.4, torn: false },
    { pale: 2.1 },
    { pale: 6.6, torn: false },
  ];
  const people = others.map((character, i) =>
    createPlayer(scene, character, { strands, ...looks[i] }),
  );
  const viewer = createViewer(scene, camera, adam, { carved: true });
  const { eyes } = viewer;
  const pipeline = createPipeline(renderer, scene, camera, [eyes]);
  pipeline.setQuality(config.quality);
  const up = new THREE.Vector3(0, 1, 0);
  const v = new THREE.Vector3();
  const basis = new THREE.Matrix4();

  return {
    render(time) {
      const s = sampleEpisode(time);
      viewer.stand(s, config, time);
      street.update(time);
      house.update({ ...s.doors, chest: PUSHED });
      snack.set(s.snack);
      bottle.position.set(...s.bottle.at);
      bottle.quaternion.setFromUnitVectors(up, v.set(...s.bottle.axis));
      placePhoto(s.photo);
      layBar(bar, s.bar);
      [...s.drifters, s.variant].forEach((state, i) =>
        people[i].apply(state, config, time),
      );
      torch.set({ on: s.torch });
      beam.intensity = 15 * s.torch;
      bounce.intensity = 3.4 * s.torch;
      spill.intensity = 0.16 * s.torch;
      const dark = smooth(68.1, 70.5, time);
      cold.intensity = mix(16, 30, dark) * (1 - 0.97 * smooth(71, 71.8, time));
      // The wall behind the sofa gives back enough to see a face by.
      lap.intensity = 0.5 * s.photo.lifted;
      lap.position.set(...s.camera.path).add(v.set(0.25, 0.3, -0.05));
      hush.intensity = mix(0.25, 0.55, dark);
      // The world grows dim while he reads what became of it.
      const read = smooth(50, 52, time) * (1 - smooth(64.2, 65.2, time));
      bounce.intensity *= 1 - 0.5 * read;
      scene.environmentIntensity = mix(0.05, 0.035, dark);
      scene.updateMatrixWorld(true);
      viewer.look(s);
      const { mesh } = viewer.panel;
      if (s.panel) {
        mesh.lookAt(...s.camera.path);
        mesh.updateMatrixWorld(true);
      }
      const drawn = { ...s.pane, opacity: s.opacity ?? 0, glow: s.glow ?? 0 };
      sheet.set(s.sheet && { ...s.sheet, ...drawn });
      book.set(s.book && { ...s.book, ...drawn });
      renderer.toneMappingExposure =
        config.exposure * mix(1.35, 2.1, smooth(68.2, 71.5, time));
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
    renderer,
    pipeline,
    people,
    parts: { street, house, bar, night },
  };

  /** The frame lives on the table: its pose in the room, brought back there. */
  function placePhoto({ at, up: top, face }) {
    const back = new THREE.Vector3(...face).negate();
    const y = new THREE.Vector3(...top);
    const x = y.clone().cross(back).normalize();
    y.copy(back).cross(x);
    basis.makeBasis(x, y, back);
    house.photo.quaternion.setFromRotationMatrix(basis);
    house.table.updateWorldMatrix(true, false);
    house.photo.position.copy(house.table.worldToLocal(v.set(...at)));
  }
}
