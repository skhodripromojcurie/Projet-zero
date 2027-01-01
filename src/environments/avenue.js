import * as THREE from "three";
import { box, group, material, canvasTexture } from "./objects.js";
import { seeded } from "../characters/adam-parts.js";
import { STREET } from "./stairs-plan.js";
import { SHOP } from "./shop-plan.js";

// The street of the first episode, met from the pavement: same places, with
// the fronts, the depth and the small traces that a window did not show.
const OPPOSITE = -14.92;
const OWN = STREET.door - 0.12;

function frontTexture(seed, lit, tone = "#737a7b", flaps = null) {
  const random = seeded(seed);
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    // Stone, render or brick: no two owners cleaned theirs the same year.
    ctx.fillStyle = tone;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      ctx.fillStyle = "rgba(0,0,0,0.10)";
      ctx.fillRect(0, y, w, 2);
      for (let x = (y / 32) % 2 ? 0 : 42; x < w; x += 84)
        ctx.fillRect(x, y, 2, 32);
    }
    for (let i = 0; i < 26; i++) {
      const x = random() * w;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "rgba(30,34,36,0.22)");
      g.addColorStop(1, "rgba(30,34,36,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 6 + random() * 26, h * random());
    }
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 5; c++) {
        const x = 58 + c * 200;
        const y = 48 + r * 256;
        ctx.fillStyle = "#8d9391";
        ctx.fillRect(x - 10, y - 10, 124, 186);
        const on = lit && random() < 0.16;
        ctx.fillStyle = on ? "#d79a58" : random() < 0.5 ? "#1a2126" : "#26313a";
        ctx.fillRect(x, y, 104, 166);
        if (on) {
          ctx.fillStyle = "rgba(255,222,170,0.55)";
          ctx.fillRect(x + 8, y + 6, 88, 70);
        } else if (random() < 0.34) {
          // Curtains, drawn or not, and a room behind them.
          const shut = random() < 0.4;
          ctx.fillStyle = ["#8f9391", "#7f7668", "#6c7880"][
            Math.floor(3 * random())
          ];
          const part = shut ? 50 : 16 + 16 * random();
          ctx.fillRect(x, y, part, 166);
          ctx.fillRect(x + 104 - part, y, part, 166);
          ctx.fillStyle = "rgba(20,24,28,0.25)";
          for (let i = 0; i < part; i += 9) {
            ctx.fillRect(x + i, y, 3, 166);
            ctx.fillRect(x + 101 - i, y, 3, 166);
          }
        } else if (random() < 0.4) {
          // Shutters, half down.
          ctx.fillStyle = "#6d7473";
          ctx.fillRect(x, y, 104, 40 + random() * 100);
        } else {
          ctx.fillStyle = "rgba(170,190,205,0.16)";
          ctx.fillRect(x + 6, y + 6, 40, 150);
        }
        ctx.fillStyle = "#7c8382";
        ctx.fillRect(x + 49, y, 6, 166);
        if (flaps && random() < 0.7) {
          // Wooden shutters folded back against the wall.
          for (const sx of [x - 44, x + 110]) {
            ctx.fillStyle = flaps;
            ctx.fillRect(sx, y - 4, 38, 172);
            ctx.fillStyle = "rgba(0,0,0,0.28)";
            for (let i = 0; i < 20; i++) ctx.fillRect(sx + 4, y + 8 * i, 30, 2);
          }
        }
        ctx.fillStyle = "#23292b";
        for (let i = 0; i < 12; i++)
          ctx.fillRect(x - 6 + i * 10, y + 112, 3, 54);
        ctx.fillRect(x - 10, y + 108, 124, 5);
      }
  });
}

function shutterTexture(name, colour) {
  return canvasTexture(512, 384, (ctx, w, h) => {
    ctx.fillStyle = "#50585a";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = colour;
    ctx.fillRect(8, 8, w - 16, 62);
    ctx.fillStyle = "#d8d2c0";
    ctx.font = "700 42px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(name, w / 2, 54, w - 40);
    for (let y = 84; y < h; y += 11) {
      ctx.fillStyle = "#737b7d";
      ctx.fillRect(18, y, w - 36, 8);
      ctx.fillStyle = "#41484a";
      ctx.fillRect(18, y + 8, w - 36, 3);
    }
  });
}

/** Cornices, sills and balconies: what the morning light catches on a front. */
function frontRelief(root, fronts) {
  const parts = { stone: [], iron: [] };
  const add = (list, size, at) => list.push([size, at]);
  for (const { x, out, z0, z1, top, turn } of fronts) {
    // The picture of a front: 1024 px for 9 m, windows every 200 px and 256 px.
    const span = z1 - z0;
    const metre = 10.8 / 1024;
    const mid = (z0 + z1) / 2;
    for (let r = 0; r < 4; r++) {
      const sill = top - (48 + r * 256 + 166) * metre;
      add(parts.stone, [0.16, 0.13, span], [x + out * 0.08, sill - 0.36, mid]);
      for (let c = 0; c < 5; c++) {
        const across = ((58 + c * 200 + 52) / 1024 - 0.5) * span;
        const z = mid + turn * across;
        add(parts.stone, [0.3, 0.07, 1.16], [x + out * 0.15, sill - 0.03, z]);
        add(parts.stone, [0.1, 0.1, 1.2], [x + out * 0.05, sill + 1.86, z]);
        const rail = x + out * 0.27;
        add(parts.iron, [0.03, 0.035, 1.1], [rail, sill + 0.6, z]);
        add(parts.iron, [0.02, 0.02, 1.1], [rail, sill + 0.1, z]);
        for (let i = 0; i < 9; i++)
          add(
            parts.iron,
            [0.014, 0.58, 0.014],
            [rail, sill + 0.31, z - 0.52 + i * 0.13],
          );
      }
    }
    add(parts.stone, [0.42, 0.2, span], [x + out * 0.2, top + 0.02, mid]);
  }
  const place = new THREE.Matrix4();
  for (const [name, list, look] of [
    ["Pierre des façades", parts.stone, material("#868c8a", 0.95)],
    ["Garde-corps", parts.iron, material("#1f2527", 0.6)],
  ]) {
    const mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      look,
      list.length,
    );
    list.forEach(([size, at], i) => {
      place.makeScale(...size).setPosition(...at);
      mesh.setMatrixAt(i, place);
    });
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    root.add(mesh);
  }
}

/** `street`: the group made by createStreet; its flat shop fronts give way. */
export function createAvenue(scene) {
  const y = STREET.road;
  const root = group(scene, "Rue, au niveau du sol", [0, y, 0]);
  const random = seeded(301);
  const flat = scene.getObjectByName("Commerces fermés");
  if (flat) flat.visible = false;
  const wallAt = (name, x, z0, z1, y0, y1, turn, map) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.abs(z1 - z0), y1 - y0),
      material("#ffffff", 0.95, { map }),
    );
    mesh.name = name;
    mesh.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2);
    mesh.rotation.y = turn;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  const fronts = [
    frontTexture(17, true),
    frontTexture(29, true),
    frontTexture(53, false),
    frontTexture(71, true, "#857d70", "#4c5d58"),
    frontTexture(88, true, "#6b6462", "#5b4a44"),
  ];
  const built = [];
  for (let i = 0; i < 7; i++) {
    const z = -31.5 + 9 * i;
    built.push(
      { x: OPPOSITE + 0.02, out: 1, z0: z, z1: z + 9, top: 14.4, turn: -1 },
      { x: OWN, out: -1, z0: z + 4.05, z1: z + 13.05, top: 13.75, turn: 1 },
    );
    wallAt(
      "Façade",
      OPPOSITE + 0.02,
      z,
      z + 9,
      3.6,
      14.4,
      Math.PI / 2,
      fronts[[0, 3, 1, 4, 0, 3, 1][i]],
    );
    wallAt(
      "Façade côté Adam",
      OWN,
      z + 4.05,
      z + 13.05,
      2.95,
      13.75,
      -Math.PI / 2,
      fronts[[3, 1, 4, 0, 4, 1, 3][i]],
    );
  }
  frontRelief(root, built);
  // Shops, all shut but one.
  const names = [
    ["LAVERIE", "#2d4a57"],
    ["BOULANGERIE", "#5a3030"],
    ["COIFFURE", "#3b4a35"],
    ["OPTIQUE", "#2c3438"],
    ["PRIMEURS", "#355238"],
    ["CORDONNERIE", "#4b3a2a"],
  ].map(([name, colour]) => shutterTexture(name, colour));
  const { left, right } = SHOP;
  for (let i = 0; i < 6; i++) {
    const w = 4.7;
    wallAt(
      "Commerce fermé",
      OPPOSITE + 0.03,
      left + i * w,
      left + (i + 1) * w,
      0.1,
      3.6,
      Math.PI / 2,
      names[i],
    );
    wallAt(
      "Commerce fermé",
      OPPOSITE + 0.03,
      right - (i + 1) * w,
      right - i * w,
      0.1,
      3.6,
      Math.PI / 2,
      names[(i + 3) % 6],
    );
  }
  // His own building at street level, around the door.
  const render = material("#8c8d88", 0.95);
  for (const [z0, z1, y0, y1] of [
    [-30, 8.05, 0.1, 3.0],
    [9.05, 34, 0.1, 3.0],
    [8.05, 9.05, 2.75, 3.0],
  ]) {
    const slab = box(
      root,
      "Rez-de-chaussée",
      [0.05, y1 - y0, z1 - z0],
      [OWN + 0.02, (y0 + y1) / 2, (z0 + z1) / 2],
      render,
    );
    slab.castShadow = false;
  }
  for (let z = -27; z < 30; z += 3.4) {
    if (Math.abs(z - 8.5) < 1.9) continue;
    box(
      root,
      "Volet clos",
      [0.05, 1.3, 1.1],
      [OWN - 0.03, 1.75, z],
      material("#6b7577", 0.7),
    );
  }
  box(root, "Bandeau", [0.16, 0.12, 64], [OWN - 0.06, 3.0, 2], render);
  box(
    root,
    "Numéro de l’immeuble",
    [0.02, 0.16, 0.22],
    [OWN - 0.03, 2.2, 7.7],
    material("#27476b", 0.5),
  );

  // The street goes on, and closes in the mist.
  const ends = material("#5f6a70", 1);
  for (const [z, turn] of [
    [-31, 0],
    [31, Math.PI],
  ]) {
    const block = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 14),
      material("#ffffff", 1, { map: fronts[2] }),
    );
    block.name = "Fond de rue";
    block.position.set(-9.2, 7, z);
    block.rotation.y = turn;
    root.add(block);
  }
  for (const [x, z, s] of [
    [-7.5, -25, 1],
    [-11, 24, 1.1],
  ])
    box(root, "Camionnette", [2, 2.3 * s, 4.6], [x, 1.25 * s, z], ends);

  /* Traces of the last ten minutes. */
  const bag = group(root, "Sac de courses renversé", [-4.75, 0.14, 5.6]);
  box(
    bag,
    "Sac",
    [0.3, 0.16, 0.36],
    [0, 0.08, 0],
    material("#c8bfa6", 0.9),
  ).rotation.y = 0.4;
  const fruit = material("#c46a28", 0.6);
  for (let i = 0; i < 6; i++) {
    const orange = new THREE.Mesh(
      new THREE.SphereGeometry(0.037, 16, 12),
      fruit,
    );
    orange.position.set(-0.25 - 0.5 * random(), 0.037, -0.4 + 0.8 * random());
    orange.castShadow = true;
    bag.add(orange);
  }
  const press = canvasTexture(256, 340, (ctx, w, h) => {
    ctx.fillStyle = "#cbc7ba";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#25282a";
    ctx.font = "800 26px Georgia, serif";
    ctx.fillText("L’ÉCHO DU QUARTIER", 12, 36, w - 24);
    ctx.fillRect(12, 48, w - 24, 3);
    ctx.fillStyle = "rgba(40,40,40,0.55)";
    ctx.fillRect(12, 62, 140, 96);
    for (let i = 0; i < 26; i++)
      ctx.fillRect(
        i < 9 ? 160 : 12 + 120 * (i % 2),
        i < 9 ? 64 + i * 11 : 170 + Math.floor((i - 9) / 2) * 17,
        84 + 14 * random(),
        5,
      );
  });
  const sheet = material("#ffffff", 0.95, {
    map: press,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 15; i++) {
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.41), sheet);
    page.name = "Journal";
    const x = -13.9 + 6.5 * random() ** 1.5;
    page.position.set(
      x,
      (x < -12.8 ? 0.145 : 0.012) + 0.001 * i,
      -2.2 + 6 * (random() - 0.4),
    );
    page.rotation.set(-Math.PI / 2 + 0.06 * (random() - 0.5), 0, 6 * random());
    page.receiveShadow = true;
    root.add(page);
  }
  const bike = group(root, "Vélo couché", [-13.35, 0.16, 1.9]);
  const tyre = material("#1a1b1c", 0.8);
  const tube = material("#7c2f28", 0.4, { metalness: 0.5 });
  for (const s of [-1, 1]) {
    const wheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.31, 0.018, 8, 36).rotateX(Math.PI / 2),
      tyre,
    );
    wheel.position.set(0, 0.03, s * 0.5);
    bike.add(wheel);
  }
  for (const [size, at, turn] of [
    [[0.03, 0.03, 0.62], [-0.12, 0.05, 0.08], 0.5],
    [[0.03, 0.03, 0.58], [-0.32, 0.05, 0.02], 0],
    [[0.03, 0.03, 0.5], [-0.17, 0.05, -0.28], -0.6],
    [[0.44, 0.025, 0.025], [-0.44, 0.09, 0.36], 0.1],
    [[0.12, 0.05, 0.24], [-0.5, 0.07, -0.2], 0],
  ])
    box(bike, "Cadre", size, at, tube).rotation.y = turn;

  // A grey morning: sky above the roofs, light from the top of the street.
  const sky = canvasTexture(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#33475a");
    g.addColorStop(0.55, "#6d8596");
    g.addColorStop(0.8, "#a79a8c");
    g.addColorStop(1, "#8d7f72");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Low cloud in long torn banks, lit from below by the first light.
    ctx.filter = "blur(7px)";
    for (let i = 0; i < 150; i++) {
      const y = h * (0.12 + 0.62 * random());
      const long = 40 + 150 * random();
      const x = w * random();
      const warm = y / h > 0.5;
      ctx.fillStyle = `rgba(${warm ? "214,186,160" : random() < 0.5 ? "150,170,186" : "44,60,76"},${0.05 + 0.13 * random()})`;
      for (const shift of [-w, 0, w]) {
        ctx.beginPath();
        ctx.ellipse(x + shift, y, long, 5 + 13 * random(), 0.05, 0, 7);
        ctx.fill();
      }
    }
    ctx.filter = "none";
  });
  const dome = new THREE.Mesh(
    new THREE.CylinderGeometry(38, 38, 44, 32, 1, true),
    new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false }),
  );
  dome.name = "Ciel du matin";
  dome.position.set(-9, 14, 0);
  root.add(dome);
  const dawn = new THREE.DirectionalLight("#9fbbd6", 1.5);
  dawn.name = "Matin";
  dawn.position.set(-6, 15, -12);
  dawn.target.position.set(-9.6, 0, 3);
  dawn.castShadow = true;
  dawn.shadow.mapSize.set(2048, 2048);
  Object.assign(dawn.shadow.camera, {
    left: -12,
    right: 12,
    top: 14,
    bottom: -14,
    near: 1,
    far: 40,
  });
  dawn.shadow.bias = -0.0009;
  const air = new THREE.HemisphereLight("#8fa9c2", "#4a4640", 0.75);
  root.add(dawn, dawn.target, air);
  return { root, lights: [dawn, air] };
}
