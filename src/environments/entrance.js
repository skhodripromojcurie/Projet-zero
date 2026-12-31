import * as THREE from "three";
import { box, group, material, canvasTexture } from "./objects.js";
import { seeded } from "../characters/adam-parts.js";
import { FLOOR, LANDING, STREET, WELL } from "./stairs-plan.js";

// The ground-floor hall: from the foot of the stairs to the street door. It
// takes over where createLanding({ from: -2, street: true }) leaves its walls.
const { left, right, front, back } = LANDING;
const HIGH = 2.5;
const DOOR = { z: 8.55, half: 0.5, height: 2.12 };

function boxesTexture() {
  const random = seeded(61);
  const names = ["MOREL", "2C", "BENALI", "ROCHE", "3A", "DIAS", "NGUYEN", ""];
  return canvasTexture(1024, 768, (ctx, w, h) => {
    ctx.fillStyle = "#8d8f8c";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const x = 12 + i * 253;
        const y = 12 + j * 188;
        const v = 122 + random() * 14;
        ctx.fillStyle = `rgb(${v},${v + 2},${v - 2})`;
        ctx.fillRect(x, y, 241, 176);
        ctx.fillStyle = "#1c1e1e";
        ctx.fillRect(x + 30, y + 26, 181, 13);
        ctx.fillStyle = "#e3dfd1";
        ctx.fillRect(x + 50, y + 74, 141, 36);
        ctx.fillStyle = "#2a2a28";
        ctx.font = "600 26px Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(names[(i * 3 + j) % 8], x + 120, y + 101, 130);
        ctx.beginPath();
        ctx.arc(x + 210, y + 145, 9, 0, 7);
        ctx.fillStyle = "#3c3c39";
        ctx.fill();
        if (random() > 0.55) {
          ctx.fillStyle = ["#d9d3c0", "#b9483a", "#d8dcdf"][(i + j) % 3];
          ctx.fillRect(x + 60, y + 8, 100, 30);
        }
      }
  });
}

/** `walls`: the materials of the stairwell, so that nothing changes on the way. */
export function createEntrance(scene, walls) {
  const root = group(scene, "Hall d’entrée", [0, STREET.hall, 0]);
  const { wall, floor, ceiling, trim, brass } = walls;
  const out = STREET.door;
  const wide = right - out;
  const midX = (right + out) / 2;
  const deep = back - front;
  const midZ = (front + back) / 2;
  box(root, "Sol", [wide, 0.2, deep], [midX, -0.1, midZ], floor(wide, deep));
  box(root, "Plafond", [wide, 0.1, deep], [midX, HIGH + 0.05, midZ], ceiling);
  for (const [z, side] of [
    [front + 0.004, -1],
    [back + 0.06, 1],
  ])
    box(
      root,
      "Mur",
      [wide, HIGH, side < 0 ? 0.012 : 0.12],
      [midX, HIGH / 2, z],
      wall(wide, HIGH),
    );
  // The way down to the cellars, shut.
  box(
    root,
    "Cloison des caves",
    [0.08, HIGH, WELL - front],
    [left + 0.02, HIGH / 2, (WELL + front) / 2],
    wall(WELL - front, HIGH),
  );
  box(
    root,
    "Porte des caves",
    [0.05, 2.02, 0.82],
    [left - 0.03, 1.01, 8.03],
    material("#56605e", 0.6),
  );
  box(root, "Poignée", [0.05, 0.03, 0.12], [left - 0.08, 1.05, 7.76], brass);

  const letters = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.94, 0.22),
    material("#8d8f8c", 0.45, { metalness: 0.4 }),
  );
  letters.material = [0, 1, 2, 3, 4, 5].map((i) =>
    i === 5
      ? material("#ffffff", 0.45, { map: boxesTexture(), metalness: 0.25 })
      : letters.material,
  );
  letters.name = "Boîtes aux lettres";
  letters.position.set(-2.1, 1.35, back - 0.11);
  letters.castShadow = letters.receiveShadow = true;
  root.add(letters);
  box(
    root,
    "Panneau d’affichage",
    [0.6, 0.8, 0.02],
    [-0.4, 1.5, back - 0.01],
    material("#7a6244", 0.95),
  );
  const random = seeded(19);
  for (let i = 0; i < 5; i++)
    box(
      root,
      "Avis",
      [0.15, 0.21, 0.003],
      [-0.6 + 0.2 * (i % 3), 1.68 - 0.3 * Math.floor(i / 3), back - 0.023],
      material(["#dcd8cb", "#e4dfa8", "#cfdbe0"][i % 3], 0.9),
    ).rotation.z = 0.12 * (random() - 0.5);
  // A pushchair left in a hurry, folded against the wall: just its outline.
  const cloth = material("#2b3350", 0.9);
  const tube = material("#9b9ea0", 0.4, { metalness: 0.7 });
  const pram = group(root, "Poussette", [-0.75, 0, 7.8]);
  pram.rotation.y = 0.5;
  box(pram, "Assise", [0.34, 0.08, 0.36], [0, 0.42, 0], cloth);
  box(pram, "Dossier", [0.34, 0.5, 0.05], [0, 0.68, -0.2], cloth).rotation.x =
    -0.3;
  for (const s of [-1, 1]) {
    box(
      pram,
      "Montant",
      [0.02, 0.95, 0.02],
      [s * 0.19, 0.55, -0.1],
      tube,
    ).rotation.x = -0.45;
    for (const z of [-0.25, 0.26]) {
      const wheel = new THREE.Mesh(
        new THREE.TorusGeometry(0.085, 0.018, 8, 20).rotateY(Math.PI / 2),
        material("#1b1b1b", 0.8),
      );
      wheel.position.set(s * 0.2, 0.1, z);
      pram.add(wheel);
    }
  }

  /* The street door: iron and wired glass, opens outwards. */
  const iron = material("#26312f", 0.5, { metalness: 0.45 });
  for (const s of [-1, 1]) {
    const from = DOOR.z + s * DOOR.half;
    const to = s < 0 ? front : back + 0.06;
    box(
      root,
      "Mur de façade",
      [0.24, HIGH, Math.abs(to - from)],
      [out + 0.02, HIGH / 2, (from + to) / 2],
      wall(Math.abs(to - from), HIGH),
    );
    box(
      root,
      "Montant",
      [0.27, DOOR.height, 0.05],
      [out + 0.02, DOOR.height / 2, from],
      iron,
    );
  }
  box(
    root,
    "Imposte",
    [0.24, HIGH - DOOR.height, 2 * DOOR.half],
    [out + 0.02, (HIGH + DOOR.height) / 2, DOOR.z],
    wall(1, 0.4),
  );
  // Hinged on his left as he goes out, handle on his right.
  const door = group(root, "Porte de l’immeuble", [
    out + 0.02,
    0,
    DOOR.z + DOOR.half - 0.03,
  ]);
  const w = 2 * DOOR.half - 0.06;
  const h = DOOR.height - 0.03;
  for (const [size, at] of [
    [
      [0.05, h, 0.11],
      [0, h / 2, -0.055],
    ],
    [
      [0.05, h, 0.11],
      [0, h / 2, -w + 0.055],
    ],
    [
      [0.05, 0.42, w],
      [0, 0.21, -w / 2],
    ],
    [
      [0.05, 0.12, w],
      [0, h - 0.06, -w / 2],
    ],
    [
      [0.05, 0.06, w],
      [0, 1.02, -w / 2],
    ],
  ])
    box(door, "Cadre", size, at, iron);
  const glass = new THREE.MeshStandardMaterial({
    color: "#a9c0c8",
    roughness: 0.35,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const pane = box(
    door,
    "Vitre",
    [0.012, h - 0.5, w - 0.2],
    [0, 1.24, -w / 2],
    glass,
  );
  pane.castShadow = false;
  for (let i = 1; i < 5; i++)
    box(
      door,
      "Barreau",
      [0.016, h - 0.5, 0.016],
      [0, 1.24, -0.11 - ((w - 0.22) * i) / 5],
      iron,
    );
  const handle = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.014, 0.34, 6, 14),
    brass,
  );
  handle.name = "Poignée de tirage";
  handle.position.set(0.075, 1.12, -w + 0.06);
  door.add(handle);
  for (const y of [0.97, 1.27])
    box(door, "Fixation", [0.06, 0.02, 0.02], [0.05, y, -w + 0.06], brass);
  // Steps down to the pavement, already in the street.
  const stone = material("#8b8a83", 0.95);
  const { steps, pavement, hall } = STREET;
  const rise = (hall - pavement) / steps.count;
  for (let i = 0; i < steps.count; i++) {
    const deepest = steps.from - i * steps.tread;
    const run = out - 0.1 - deepest;
    box(
      root,
      "Perron",
      [run, rise, 2.3 + 0.5 * i],
      [out - 0.1 - run / 2, -rise * (i + 0.5) - 0.002, DOOR.z],
      stone,
    );
  }
  box(root, "Paillasson", [0.6, 0.02, 0.9], [out + 0.55, 0.01, DOOR.z], cloth);

  // The day outside comes in by the door; an emergency block over it.
  const day = new THREE.SpotLight("#9dbfe6", 16, 9, 0.75, 0.9, 1.2);
  day.position.set(out - 0.9, 2.3, DOOR.z);
  day.target.position.set(right + 1.4, 0, DOOR.z + 0.1);
  day.castShadow = true;
  day.shadow.camera.near = 0.3;
  day.shadow.bias = -0.001;
  const block = new THREE.PointLight("#bfe6cf", 0.8, 5, 1.3);
  block.position.set(out + 0.45, 2.25, DOOR.z);
  root.add(day, day.target, block);
  const sign = box(
    root,
    "Bloc de secours",
    [0.05, 0.13, 0.3],
    [out + 0.17, 2.3, DOOR.z],
    new THREE.MeshBasicMaterial({ color: "#7fd8a4", fog: false }),
  );
  sign.castShadow = false;
  return { root, door, handle, lights: [day, block], width: w };
}
