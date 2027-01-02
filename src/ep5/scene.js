import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createAvenue } from "../environments/avenue.js";
import { ageShopFront, strewStreet } from "../environments/aftermath.js";
import { createBackExit } from "../environments/back-exit.js";
import { createIronBar, layBar } from "../environments/iron-bar.js";
import { createShatter } from "../environments/shatter.js";
import { createShop } from "../environments/shop.js";
import { RACK, SHOP } from "../environments/shop-plan.js";
import { createStaffCorner } from "../environments/staff-corner.js";
import { createStreet } from "../environments/street.js";
import {
  createBars,
  createBatteries,
  createDrawer,
  createFirstAid,
  createKnife,
  createLighter,
  createStool,
  createTorch,
} from "../environments/survival-kit.js";
import { createPipeline, createRenderer } from "../scenes/rendering.js";
import { createPlayer } from "../actors/cast.js";
import { createPanel } from "../pov/panel.js";
import { createViewer } from "../pov/viewer.js";
import { LAST as THIRD } from "../ep4/timeline.js";
import { CUES as BEFORE } from "../ep4/cues.js";
import { skidOf } from "../ep3/props.js";
import { clamp, mix, noise, pulse, smooth } from "../animations/curves.js";
import { DEAD } from "../ep4/people.js";
import {
  crackAt,
  DRAWER_AT,
  INNER,
  ORIGIN,
  PANES,
  shelfStops,
  STOOL,
} from "./props.js";
import { CUES, LAST, sampleEpisode } from "./timeline.js";

/** Only what he can see, or what lights what he sees, exists. */
export const zonesAt = (t) => ({
  street: t < CUES.latched + 0.1 || (t > CUES.burst - 0.1 && t < 68.3),
  passage: t > CUES.push - 0.2,
  yard: t > CUES.shoulder - 0.1,
});

/** cast: Adam, the one under the shelf, the woman, the man, the third, the trapped one. */
export function createEscapeShot(canvas, config, cast) {
  const [adam, worker, woman, man, third, trapped] = cast;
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
  // Seen against the window, every glossy top would answer with a white glare.
  const dull = new Set();
  parts.root.traverse((o) => {
    if (o.isMesh) for (const m of [o.material].flat()) dull.add(m);
  });
  for (const m of dull)
    if (m.roughness > 0.3 && !m.transparent)
      m.roughness = m.metalness > 0.3 ? Math.max(0.8, m.roughness) : 1;
  const corner = createStaffCorner(reserve);
  const back = createBackExit(parts.root);
  const pane = parts.root.getObjectByName("Vitrine");
  const star = parts.root.getObjectByName("Vitrine fissurée");
  const paneAt = pane.position.x;
  const shatter = createShatter(parts.root, {
    x: SHOP.front,
    panes: PANES,
    crack: crackAt,
    origin: ORIGIN,
    wall: shelfStops,
  });
  const bar = createIronBar(scene);
  const floor = parts.root.position.y;
  const local = ([x, y, z]) => [x, y - floor, z];

  const drawer = createDrawer(parts.root);
  createStool(parts.root, STOOL);
  const kit = createFirstAid(parts.root);
  const torch = createTorch(parts.root);
  const things = {
    torch: torch.root,
    batteries: createBatteries(parts.root).root,
    knife: createKnife(parts.root).root,
    lighter: createLighter(parts.root).root,
    bars: createBars(parts.root).root,
  };
  kit.root.rotation.order = "YXZ";

  // The room exactly as the last episode left it.
  parts.door.rotation.y = THIRD.shopDoor;
  parts.bolt.rotation.x = THIRD.bolt;
  parts.unstable.rotation.x = THIRD.lean;
  parts.unstable.position.z = RACK.z + skidOf(THIRD.lean);
  const settle = (object, { position: [x, y, z], rotation }) => {
    object.position.set(x, y - floor, z);
    object.rotation.set(...rotation, "YXZ");
  };
  THIRD.cartons.forEach((state, i) => settle(parts.load[i], state));
  settle(parts.loose, THIRD.loose);

  const people = {
    worker: createPlayer(scene, worker, { strands, soiled: true, pale: 2.6 }),
    woman: createPlayer(scene, woman, {
      strands,
      tint: "#4a3138",
      pale: 3.4,
      torn: false,
    }),
    man: createPlayer(scene, man, { strands, pale: 1.3 }),
    third: createPlayer(scene, third, { strands, pale: 2.1 }),
    trapped: createPlayer(scene, trapped, { strands, soiled: true, pale: 4.7 }),
  };
  const viewer = createViewer(scene, camera, adam, { carved: true });
  const { eyes } = viewer;
  const label = createPanel();
  scene.add(label.mesh);
  const pipeline = createPipeline(renderer, scene, camera, [eyes]);
  pipeline.setQuality(config.quality);

  const posters = loosePosters(parts.root);
  // Magazines along the left wall: her shoulder sends some of them down.
  const flying = magazines(parts.root);

  const { bulb, bounce } = parts.lights;
  const power = { bulb: bulb.intensity, bounce: bounce.intensity };
  const tube = parts.tubes.store.color.clone();

  return {
    render(time) {
      const s = sampleEpisode(time);
      viewer.stand(s, config, time);
      const on = zonesAt(time);
      outside.visible = on.street;
      back.root.visible = on.passage || time > 44;
      back.yard.visible = on.yard;
      back.lights.safe.visible = back.lights.fill.visible = on.passage;
      if (on.street) {
        street.update(BEFORE.end + LASTING + time, true);
        wind.update(BEFORE.end + LASTING + time);
      }
      const beat =
        THIRD.storeLight *
        (1 +
          0.035 * noise(time * 9, 17) -
          0.3 * (noise(Math.floor(time * 13), 29) > 0.93 ? 1 : 0));
      bulb.intensity = power.bulb * beat;
      bounce.intensity = power.bounce * mix(1, beat, 0.6);
      parts.tubes.store.color.copy(tube).multiplyScalar(beat);

      corner.update({
        small: { ...LAST.small, position: local(LAST.small.position) },
        drip: LAST.drip,
        draught: LAST.draught,
        bag: { ...s.bag, at: local(s.bag.at) },
        bottle: { ...s.bottle, at: local(s.bottle.at) },
      });
      parts.pass.rotation.y = s.doors.inner;
      back.pass.rotation.y = -s.doors.service;
      back.exit.rotation.y = -s.doors.exit;
      back.push.position.x = 0.1 - s.doors.panic;
      settle(parts.load[11], s.stray);

      // The old star stays until the new cracks have swallowed it.
      pane.visible = time < CUES.break;
      pane.position.x = paneAt - crackAt(time).bow;
      if (star) star.visible = time < CUES.break;
      shatter.update(time);
      flying(time);
      posters(time);

      drawer.position.set(
        DRAWER_AT[0] - s.drawer,
        DRAWER_AT[1] - floor,
        DRAWER_AT[2],
      );
      kit.root.visible = !s.kit.gone;
      kit.root.position.set(...local(s.kit.at));
      kit.root.rotation.set(s.kit.tilt, s.kit.yaw, 0);
      kit.set({ open: s.kit.open });
      for (const [id, object] of Object.entries(things)) {
        const { at, over, gone } = s.items[id];
        object.visible = !gone;
        object.position.set(...local(at));
        object.rotation.set(0, 0, -0.9 * clamp(over, 0, 1));
      }

      layBar(bar, s.bar);
      people.worker.apply(DEAD, config, BEFORE.end);
      for (const id of ["woman", "man", "third", "trapped"])
        people[id].apply(s[id], config, time);
      scene.updateMatrixWorld(true);

      viewer.look(s);
      if (s.panel) hang(s.panel, s.camera.path);
      renderer.toneMappingExposure = config.exposure * 1.45 * s.adapt;
      scene.environmentIntensity = mix(
        0.13 - 0.04 * smooth(45, 47, time),
        0.34,
        s.outdoors,
      );
      scene.fog.density = mix(0.022, 0.012, s.outdoors);
      pipeline.render(time);

      /** What Identification says hangs over the one it names. */
      function hang({ at, size }, eye) {
        const { mesh } = viewer.panel;
        mesh.position.set(...at);
        mesh.scale.setScalar(size * mesh.scale.x);
        mesh.lookAt(...eye);
        mesh.updateMatrixWorld(true);
      }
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
    parts,
    INNER,
  };
}
/** The clock of the street goes on from episode to episode. */
const LASTING = 80;

/** What was taped to the panes comes down with them. */
function loosePosters(parent) {
  const sheets = parent.children.filter(({ name }) => name === "Affiche");
  const lands = {
    "-2.2": [0.62, 0.06],
    "-3.5": [0.34, 0.2],
    "-4.25": [0.4, -0.1],
  };
  const pieces = sheets.map((sheet, i) => {
    const { y, z } = sheet.position;
    const back = parent.children[parent.children.indexOf(sheet) + 1];
    const piece = new THREE.Group();
    piece.name = "Affiche arrachée";
    piece.rotation.order = "YXZ";
    parent.add(piece);
    piece.add(sheet, back);
    sheet.position.set(0.012, 0, 0);
    back.position.set(-0.012, 0, 0);
    const pane = PANES.find(({ from, to }) => z < from && z > to);
    return {
      piece,
      y,
      z,
      leaves: pane.breaks + 0.05,
      land: lands[z] ?? [0.4, 0],
      i,
    };
  });
  return (t) => {
    for (const { piece, y, z, leaves, land, i } of pieces) {
      const u = clamp((t - leaves) / (0.75 + 0.3 * y), 0, 1);
      const drop = u * u * (1.6 - 0.6 * u);
      const sway = Math.sin(u * 9 + i) * u * (1 - u);
      piece.position.set(
        SHOP.front - 0.02 * Math.min(1, u * 9) - land[0] * u,
        mix(y, 0.016 + 0.003 * i, drop),
        z + land[1] * u + 0.25 * sway,
      );
      // Flat on the floor at the end, printed side up or down.
      piece.rotation.set(
        0.7 * sway,
        (0.4 + 0.5 * i) * u,
        (Math.PI / 2) * smooth(0, 1, u) * (i % 2 ? -1 : 1),
      );
    }
  };
}

/** Eleven covers that leave the rack when she runs into it. */
function magazines(parent) {
  const sheets = [];
  const ink = [
    "#8a3b34",
    "#35597a",
    "#b99a4a",
    "#4f6a52",
    "#6e5577",
    "#c3bfb2",
  ];
  for (let i = 0; i < 11; i++) {
    const own = noise(i * 3.7, 5);
    const other = noise(i * 2.3, 8);
    const geometry = new THREE.PlaneGeometry(0.21, 0.285, 5, 7).rotateX(
      -Math.PI / 2,
    );
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: ink[i % 6],
        roughness: 0.45,
        side: THREE.DoubleSide,
      }),
    );
    mesh.name = "Magazine tombé";
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    const leaves = CUES.rack + 0.02 + 0.045 * i * (0.6 + 0.4 * other);
    const from = [
      -16.95 - 0.06 * i * 1.0 + 0.1 * own,
      1.45 - 0.4 * (i % 3),
      -0.26,
    ];
    const to = [
      from[0] - 0.25 + 0.5 * own,
      0.006 + 0.004 * (i % 4),
      -0.55 - 0.5 * (0.5 + 0.5 * other),
    ];
    const fall = Math.sqrt((2 * from[1]) / 9.8) * 1.15;
    sheets.push({
      mesh,
      leaves,
      from,
      to,
      fall,
      turn: 2.4 * own,
      flat: geometry.attributes.position.clone(),
      bend: 0.4 + other,
    });
  }
  return (t) => {
    for (const { mesh, leaves, from, to, fall, turn, flat, bend } of sheets) {
      mesh.visible = t > leaves;
      if (!mesh.visible) continue;
      const u = clamp((t - leaves) / fall, 0, 1);
      const slide = smooth(0.9, 1.5, (t - leaves) / fall);
      mesh.position.set(
        mix(from[0], to[0], 0.85 * u + 0.15 * slide),
        Math.max(to[1], from[1] * (1 - u * u)),
        mix(from[2], to[2], 0.8 * u + 0.2 * slide),
      );
      const open = 1 - u;
      mesh.rotation.set(
        -1.2 * open + 3 * u * open,
        turn * u,
        1.7 * u * open * bend,
      );
      const p = mesh.geometry.attributes.position;
      const flutter =
        0.05 * open + 0.012 + 0.03 * pulse(t, leaves + fall, 0.05, 0.3);
      for (let i = 0; i < p.count; i++) {
        const x = flat.getX(i) / 0.105;
        p.setY(i, flutter * x * x * bend);
      }
      p.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    }
  };
}
