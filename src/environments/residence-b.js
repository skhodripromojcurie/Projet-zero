import * as THREE from "three";
import { box, canvasTexture, group, material, sphere } from "./objects.js";
import { seeded } from "../characters/adam-parts.js";
import {
  FLAT,
  HOUSE,
  KERB,
  LANDING_END,
  TOP,
  UPPER,
} from "./residence-plan.js";

const { front, door, hall, stairs } = HOUSE;
const HEIGHT = 11.2;
/** Windows of the front that are only painted: [z, height of the sill, width]. */
const PAINTED = [];
for (const level of [0, 1, 2, 3])
  for (const z of [-24.9, -28.1, -30.7, -34.2, -36.9]) {
    if (level === 0 && (z === -28.1 || z === -24.9)) continue;
    if (level === 1 && z === -30.7) continue;
    if (level > 0 && z === -28.1) continue;
    PAINTED.push([
      z,
      0.35 + level * 2.74 + (level ? 0.1 : 0.55),
      z === -30.7 ? 2.2 : 1.3,
    ]);
  }

function frontTexture() {
  const random = seeded(204);
  const wide = HOUSE.from - HOUSE.to;
  return canvasTexture(1536, 1140, (ctx, w, h) => {
    const k = w / wide;
    ctx.fillStyle = "#c0b7a3";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const v = random() > 0.5 ? 245 : 50;
      ctx.fillStyle = `rgba(${v},${v - 5},${v - 14},${0.01 + 0.03 * random()})`;
      const r = 1 + 9 * random();
      ctx.fillRect(w * random(), h * random(), r, r);
    }
    ctx.fillStyle = "#857565";
    ctx.fillRect(0, h - 1.0 * k, w, k);
    for (let y = 0; y < 4; y++) {
      ctx.fillStyle = "rgba(70,60,50,0.3)";
      ctx.fillRect(0, h - (2.72 + 2.74 * y) * k, w, 4);
    }
    for (const [z, sill, ww] of PAINTED) {
      const x = (HOUSE.from - z - ww / 2) * k;
      const tall = 1.45 * k;
      const y = h - sill * k - tall;
      ctx.fillStyle = "#d9d2c2";
      ctx.fillRect(x - 8, y - 8, ww * k + 16, tall + 16);
      const g = ctx.createLinearGradient(0, y, 0, y + tall);
      g.addColorStop(0, "#44525c");
      g.addColorStop(1, "#1a2126");
      ctx.fillStyle = g;
      ctx.fillRect(x, y, ww * k, tall);
      const kind = random();
      ctx.fillStyle = "#b3b0a4";
      if (kind < 0.35)
        for (let s = 0; s < tall * (0.5 + 0.5 * random()); s += 9)
          ctx.fillRect(x, y + s, ww * k, 7);
      else ctx.fillRect(x, y, ww * k * 0.22, tall);
      ctx.fillStyle = "#e0dacb";
      ctx.fillRect(x + (ww * k) / 2 - 4, y, 8, tall);
      ctx.fillStyle = "rgba(60,52,44,0.2)";
      ctx.fillRect(x - 5, y + tall + 10, 7, 60 * random());
    }
  });
}

/** The front wall, pierced by the real door and the real window. */
function createFront(root) {
  const wide = HOUSE.from - HOUSE.to;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(wide, 0);
  shape.lineTo(wide, HEIGHT);
  shape.lineTo(0, HEIGHT);
  const hole = (z0, z1, y0, y1) => {
    const path = new THREE.Path();
    const [a, b] = [HOUSE.from - z0, HOUSE.from - z1];
    path.moveTo(a, y0);
    path.lineTo(a, y1);
    path.lineTo(b, y1);
    path.lineTo(b, y0);
    shape.holes.push(path);
  };
  hole(door.z + door.half, door.z - door.half, 0.02, hall.level + door.height);
  const { window: w, level } = FLAT;
  hole(w.from, w.to, level + w.low, level + w.high);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: false,
  });
  const uv = geometry.attributes.uv;
  const p = geometry.attributes.position;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, p.getX(i) / wide, p.getY(i) / HEIGHT);
  const mesh = new THREE.Mesh(geometry, [
    material("#ffffff", 0.94, { map: frontTexture() }),
    material("#a79f8d", 0.94),
  ]);
  mesh.name = "Façade du bâtiment B";
  // Shape x runs towards -z, its depth towards the street.
  mesh.rotation.y = Math.PI / 2;
  mesh.position.set(front - 0.16, 0, HOUSE.from);
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
  const edge = material("#8c8577", 0.9);
  box(
    root,
    "Flanc du bâtiment B",
    [9, HEIGHT, 0.1],
    [front - 4.6, HEIGHT / 2, HOUSE.from - 0.06],
    edge,
  );
  box(
    root,
    "Toit",
    [9.4, 0.2, wide + 0.3],
    [front - 4.5, HEIGHT + 0.1, (HOUSE.from + HOUSE.to) / 2],
    edge,
  );
  const stone = material("#aaa291", 0.9);
  box(
    root,
    "Marche",
    [0.5, 0.06, 1.7],
    [front + 0.24, KERB + 0.03, door.z],
    stone,
  );
  box(
    root,
    "Auvent",
    [0.9, 0.1, 2.0],
    [front + 0.44, hall.level + door.height + 0.22, door.z],
    stone,
  );
  box(
    root,
    "Garde-corps bas",
    [0.05, 0.04, w.from - w.to + 0.2],
    [front + 0.06, level + 0.16, (w.from + w.to) / 2],
    material("#373c40", 0.5),
  );
  for (const y of [0.42, 0.68, 0.94])
    box(
      root,
      "Garde-corps",
      [0.025, 0.025, w.from - w.to + 0.16],
      [front + 0.07, level + y, (w.from + w.to) / 2],
      material("#373c40", 0.5),
    );
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.62),
    material("#ffffff", 0.5, {
      map: canvasTexture(768, 500, (ctx, cw, ch) => {
        ctx.fillStyle = "#20455a";
        ctx.fillRect(0, 0, cw, ch);
        ctx.strokeStyle = "#dfe5df";
        ctx.lineWidth = 10;
        ctx.strokeRect(22, 22, cw - 44, ch - 44);
        ctx.fillStyle = "#eef1ea";
        ctx.textAlign = "center";
        ctx.font = "600 52px Arial, sans-serif";
        ctx.fillText("RÉSIDENCE LES TILLEULS", cw / 2, 118, cw - 90);
        ctx.font = "800 118px Arial, sans-serif";
        ctx.fillText("BÂTIMENT B", cw / 2, 285, cw - 90);
        ctx.font = "500 50px Arial, sans-serif";
        ctx.fillText("Appartements 21 à 28", cw / 2, 405, cw - 90);
      }),
    }),
  );
  sign.name = "Panneau du bâtiment B";
  sign.rotation.y = Math.PI / 2;
  sign.position.set(front + 0.03, 1.85, door.z + 1.28);
  root.add(sign);
  box(
    root,
    "Interphone",
    [0.03, 0.3, 0.16],
    [front + 0.02, 1.42, door.z - 0.78],
    material("#9ea3a4", 0.35, { metalness: 0.6 }),
  );
}

function parquet() {
  const random = seeded(88);
  const map = canvasTexture(1024, 1024, (ctx, w, h) => {
    for (let y = 0; y < 12; y++)
      for (let x = -1; x < 4; x++) {
        const v = 0.82 + 0.3 * random();
        ctx.fillStyle = `rgb(${128 * v},${92 * v},${60 * v})`;
        const at = (x + (y % 3) / 3) * (w / 3);
        ctx.fillRect(at, (y * h) / 12, w / 3, h / 12);
        for (let g = 0; g < 16; g++) {
          ctx.fillStyle = `rgba(60,38,20,${0.05 + 0.09 * random()})`;
          ctx.fillRect(
            at + random() * 120,
            (y * h) / 12 + random() * 84,
            60 + 200 * random(),
            1.5,
          );
        }
        ctx.strokeStyle = "rgba(25,15,8,0.55)";
        ctx.lineWidth = 2;
        ctx.strokeRect(at, (y * h) / 12, w / 3, h / 12);
      }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

function tiles(a, b) {
  const random = seeded(15);
  const map = canvasTexture(512, 512, (ctx, w) => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 ? a : b;
        ctx.fillRect(x * 128, y * 128, 128, 128);
        ctx.fillStyle = `rgba(0,0,0,${0.12 * random()})`;
        ctx.fillRect(x * 128, y * 128, 128, 128);
      }
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = `rgba(${random() > 0.5 ? 255 : 0},${random() > 0.5 ? 240 : 0},220,0.06)`;
      ctx.fillRect(w * random(), w * random(), 3, 3);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

/** A lever handle on a plate; `out`: +1 when it stands towards +z. */
function createLever(parent, at, out, side, steel) {
  const root = group(parent, "Poignée", at);
  box(root, "Plaque", [0.045, 0.22, 0.008], [0, -0.04, 0], steel);
  const lever = group(root, "Béquille", [0, 0.03, 0]);
  box(lever, "Tige", [0.018, 0.018, 0.05], [0, 0, out * 0.025], steel);
  const bar = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0105, 0.1, 6, 14).rotateZ(Math.PI / 2),
    steel,
  );
  bar.position.set(side * 0.05, 0, out * 0.05);
  bar.castShadow = true;
  lever.add(bar);
  return { root, lever };
}

/** Entrance, hall, letterboxes and the flight up to the landing. */
function createHall(root) {
  const paint = material("#a9a48f", 0.92);
  const low = material("#5d6b66", 0.8);
  const steel = material("#9da2a3", 0.35, { metalness: 0.75 });
  const dark = material("#23282a", 0.6);
  const floor = tiles("#8f8a7c", "#a49d8d");
  floor.repeat.set(4, 1.2);
  const end = LANDING_END;
  const roof = UPPER + 2.55;
  const mid = (hall.left + hall.right) / 2;
  box(
    root,
    "Sol du hall",
    [
      stairs.foot - front + 0.16 < 0 ? front - 0.02 - stairs.foot + 0.1 : 1,
      0.1,
      2.2,
    ],
    [(front + stairs.foot) / 2 - 0.02, hall.level - 0.05, mid],
    material("#ffffff", 0.6, { map: floor }),
  );
  // Side walls, the whole length; the landing one is pierced by door 24.
  const wallTo = (z, x0, x1, y0, y1, out) => {
    const split = y0 + 1.15;
    const at = (a, b, mat) =>
      box(
        root,
        "Mur du hall",
        [x0 - x1, b - a, 0.14],
        [(x0 + x1) / 2, (a + b) / 2, z + out * 0.07],
        mat,
      );
    if (y1 - y0 < 1.3) return at(y0, y1, paint);
    at(y0, split, low);
    at(split, y1, paint);
  };
  wallTo(hall.right, front - 0.16, end, hall.level, roof, 1);
  const { x, half, height } = FLAT.door;
  wallTo(hall.left, front - 0.16, x + half, hall.level, roof, -1);
  wallTo(hall.left, x - half, end, hall.level, roof, -1);
  box(
    root,
    "Linteau 24",
    [2 * half, roof - UPPER - height, 0.14],
    [x, (roof + UPPER + height) / 2, hall.left - 0.07],
    paint,
  );
  box(
    root,
    "Mur du palier",
    [0.14, 2.6, 2.3],
    [end - 0.07, UPPER + 1.25, mid],
    paint,
  );
  box(
    root,
    "Plafond du hall",
    [front - end, 0.1, 2.3],
    [(front + end) / 2, roof + 0.05, mid],
    material("#c3bfb2", 0.95),
  );
  // The flight.
  const step = material("#99917f", 0.8);
  const nose = material("#3d4143", 0.6);
  for (let i = 0; i < stairs.count; i++) {
    const top = hall.level + (i + 1) * stairs.rise;
    const sx = stairs.foot - (i + 0.5) * stairs.tread;
    box(
      root,
      "Marche d’escalier",
      [stairs.tread + 0.02, top - hall.level + 0.1, 2],
      [sx, (top + hall.level - 0.1) / 2, mid],
      step,
    );
    box(
      root,
      "Nez de marche",
      [0.03, 0.012, 2],
      [sx + stairs.tread / 2 - 0.01, top + 0.003, mid],
      nose,
    );
  }
  box(
    root,
    "Palier",
    [TOP - end, 0.16, 2],
    [(TOP + end) / 2, UPPER - 0.08, mid],
    material("#ffffff", 0.6, { map: floor }),
  );
  const rail = new THREE.Mesh(
    new THREE.CapsuleGeometry(
      0.022,
      Math.hypot(stairs.count * stairs.tread, stairs.count * stairs.rise),
      6,
      14,
    ),
    steel,
  );
  const slope = Math.atan2(stairs.rise, stairs.tread);
  rail.name = "Main courante";
  rail.rotation.z = Math.PI / 2 - slope;
  rail.position.set(
    (stairs.foot + TOP) / 2,
    (hall.level + UPPER) / 2 + 0.98,
    hall.right - 0.07,
  );
  root.add(rail);
  // Letterboxes, one hanging open, mail nobody will collect.
  const boxes = group(root, "Boîtes aux lettres", [
    -11.35,
    1.4,
    hall.left + 0.1,
  ]);
  const metal = material("#77706a", 0.5, { metalness: 0.5 });
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 4; c++) {
      const cx = -0.48 + c * 0.32;
      const cy = 0.17 - r * 0.34;
      box(boxes, "Coffre", [0.31, 0.33, 0.2], [cx, cy, 0], metal);
      const ajar = r === 1 && c === 2;
      if (!ajar) {
        box(boxes, "Fente", [0.2, 0.02, 0.004], [cx, cy + 0.1, 0.101], dark);
        box(
          boxes,
          "Étiquette",
          [0.12, 0.04, 0.004],
          [cx, cy, 0.102],
          material("#dcd8c8", 0.9),
        );
      } else {
        box(boxes, "Intérieur", [0.27, 0.29, 0.004], [cx, cy, 0.101], dark);
        const flap = group(boxes, "Porte ouverte", [cx - 0.15, cy, 0.1]);
        flap.rotation.y = -1.9;
        box(flap, "Tôle", [0.3, 0.31, 0.008], [0.15, 0, 0], metal);
      }
    }
  const paper = material("#d5d1c2", 0.95);
  const random = seeded(33);
  for (let i = 0; i < 11; i++) {
    const s = box(
      root,
      "Courrier",
      [0.22, 0.004, 0.12],
      [
        -10.9 - 1.3 * random(),
        hall.level + 0.003 + i * 0.0012,
        hall.left + 0.25 + 0.7 * random(),
      ],
      paper,
    );
    s.rotation.y = 6 * random();
  }
  // Someone left in a hurry.
  const pram = group(root, "Poussette renversée", [
    -11.9,
    hall.level,
    hall.right - 0.42,
  ]);
  pram.rotation.set(0, 0.5, 0);
  for (const [px, pz] of [
    [-0.25, -0.2],
    [0.25, -0.2],
    [-0.25, 0.2],
    [0.25, 0.2],
  ]) {
    const wheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.016, 8, 22),
      dark,
    );
    wheel.position.set(px, 0.1, pz);
    pram.add(wheel);
  }
  box(pram, "Châssis", [0.56, 0.03, 0.03], [0, 0.18, -0.18], steel);
  box(pram, "Châssis", [0.56, 0.03, 0.03], [0, 0.18, 0.18], steel);
  box(
    pram,
    "Assise",
    [0.44, 0.06, 0.36],
    [0, 0.4, 0],
    material("#3e4e5c", 0.95),
  ).rotation.z = 0.12;
  box(
    pram,
    "Dossier",
    [0.06, 0.46, 0.36],
    [0.22, 0.62, 0],
    material("#3e4e5c", 0.95),
  ).rotation.z = -0.3;
  box(
    pram,
    "Montant",
    [0.025, 0.72, 0.025],
    [0.1, 0.5, 0.19],
    steel,
  ).rotation.z = -0.55;
  box(
    pram,
    "Montant",
    [0.025, 0.72, 0.025],
    [0.1, 0.5, -0.19],
    steel,
  ).rotation.z = -0.55;
  const bag = group(root, "Cabas tombé", [
    -13.6,
    hall.level + 5 * stairs.rise,
    hall.right - 0.5,
  ]);
  box(bag, "Toile", [0.16, 0.26, 0.34], [0, 0.13, 0], material("#8b7f63", 1));
  for (const [dx, dz, c] of [
    [0.2, 0.1, "#b0743a"],
    [0.18, -0.12, "#a9b070"],
  ])
    sphere(
      bag,
      "Fruit",
      [0.038, 0.036, 0.038],
      [dx, -stairs.rise + 0.036, dz],
      material(c, 0.7),
    );

  // Emergency lighting: still on, on its battery.
  const exit = (x, y, z, turn) => {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.15, 0.05),
      new THREE.MeshStandardMaterial({
        color: "#17301f",
        emissive: "#4cff9a",
        emissiveIntensity: 0.9,
        emissiveMap: canvasTexture(340, 150, (ctx, w, h) => {
          ctx.fillStyle = "#1c5a36";
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = "#ffffff";
          ctx.font = "800 74px Arial, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("SORTIE", w / 2, 102);
        }),
      }),
    );
    sign.name = "Bloc de secours";
    sign.position.set(x, y, z);
    sign.rotation.y = turn;
    root.add(sign);
    return sign;
  };
  exit(front - 0.2, hall.level + 2.5, door.z, -Math.PI / 2);
  exit(end + 0.03, UPPER + 2.2, mid, Math.PI / 2);
  const lights = [
    new THREE.PointLight("#a8ffcf", 1.5, 6, 1.7),
    new THREE.PointLight("#b4ffd6", 1.7, 6, 1.7),
  ];
  lights[0].position.set(front - 1.2, hall.level + 2.3, mid);
  lights[1].position.set(end + 0.5, UPPER + 2.05, mid);
  root.add(...lights);

  // Entrance door, glazed, hinged on his left (+z), opening inwards.
  const hinge = group(root, "Porte du bâtiment", [
    front - 0.08,
    hall.level,
    door.z + door.half - 0.01,
  ]);
  const w = 2 * door.half - 0.02;
  const frame = material("#3c4548", 0.45, { metalness: 0.5 });
  for (const z of [-0.05, -w + 0.05])
    box(
      hinge,
      "Montant",
      [0.05, door.height - 0.02, 0.1],
      [0, door.height / 2, z],
      frame,
    );
  for (const [y, h] of [
    [0.15, 0.28],
    [1.02, 0.08],
    [door.height - 0.07, 0.12],
  ])
    box(hinge, "Traverse", [0.05, h, w - 0.1], [0, y, -w / 2], frame);
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.16, door.height - 0.4).rotateY(Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: "#9fb2b6",
      transparent: true,
      opacity: 0.2,
      roughness: 0.08,
      side: THREE.DoubleSide,
    }),
  );
  pane.name = "Vitre";
  pane.position.set(0, door.height / 2 + 0.1, -w / 2);
  hinge.add(pane);
  const pull = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.016, 0.42, 6, 14),
    steel,
  );
  pull.name = "Poignée de tirage";
  pull.position.set(0.075, 1.02, -w + 0.1);
  pull.castShadow = true;
  hinge.add(pull);
  for (const y of [0.84, 1.2])
    box(hinge, "Patte", [0.06, 0.02, 0.02], [0.045, y, -w + 0.1], steel);

  // Door 24 on the landing: hinged on his left, opening into the flat.
  const wood = material("#6a4a35", 0.55);
  const leaf = group(root, "Porte 24", [
    x - half + 0.01,
    UPPER,
    hall.left - 0.1,
  ]);
  const lw = 2 * half - 0.02;
  box(
    leaf,
    "Battant",
    [lw, height - 0.02, 0.05],
    [lw / 2, height / 2, 0],
    wood,
  );
  for (const y of [0.55, 1.45])
    for (const s of [1, -1])
      box(
        leaf,
        "Panneau",
        [lw - 0.26, 0.7, 0.008],
        [lw / 2, y, s * 0.028],
        material("#5d402d", 0.55),
      );
  const number = new THREE.Mesh(
    new THREE.PlaneGeometry(0.15, 0.1),
    material("#ffffff", 0.35, {
      metalness: 0.3,
      map: canvasTexture(300, 200, (ctx, cw, ch) => {
        ctx.fillStyle = "#b9a25e";
        ctx.fillRect(0, 0, cw, ch);
        ctx.fillStyle = "#1e1b14";
        ctx.font = "800 150px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText("24", cw / 2, 152);
      }),
    }),
  );
  number.name = "Numéro 24";
  number.position.set(lw / 2, 1.64, 0.034);
  leaf.add(number);
  const outside = createLever(leaf, [lw - 0.07, 1.04, 0.029], 1, -1, steel);
  const inside = createLever(leaf, [lw - 0.07, 1.04, -0.029], -1, -1, steel);
  const lock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.075, 18).rotateX(Math.PI / 2),
    material("#b99f5b", 0.3, { metalness: 0.8 }),
  );
  lock.name = "Cylindre";
  lock.position.set(lw - 0.07, 0.94, 0);
  leaf.add(lock);
  // A bolt inside, above the lock.
  const bolt = group(leaf, "Verrou", [lw - 0.07, 1.26, -0.035]);
  box(bolt, "Boîtier", [0.11, 0.07, 0.02], [0, 0, 0], steel);
  const thumb = box(
    bolt,
    "Bouton du verrou",
    [0.018, 0.045, 0.022],
    [0, 0, -0.018],
    steel,
  );
  for (const s of [-1, 1])
    box(
      root,
      "Chambranle 24",
      [0.06, height + 0.04, 0.18],
      [x + s * (half + 0.02), UPPER + height / 2, hall.left - 0.07],
      material("#8c8573", 0.7),
    );
  box(
    root,
    "Chambranle haut",
    [2 * half + 0.1, 0.06, 0.18],
    [x, UPPER + height + 0.02, hall.left - 0.07],
    material("#8c8573", 0.7),
  );
  box(
    root,
    "Paillasson",
    [0.62, 0.014, 0.38],
    [x, UPPER + 0.007, hall.left + 0.28],
    material("#55483a", 1),
  );
  return {
    entrance: hinge,
    leaf,
    lever: { outside: outside.lever, inside: inside.lever },
    lock,
    thumb,
    lights,
  };
}

/** A family in a frame: a beach, four shapes, nobody one could name. */
export const PHOTO = { width: 0.135, height: 0.175, at: [0.22, 0.408, -0.17] };
function createPhoto(parent) {
  const { width, height, at } = PHOTO;
  const root = group(parent, "Photo de famille", at);
  const wood = material("#6b4a30", 0.5);
  const edge = 0.013;
  for (const s of [-1, 1]) {
    box(
      root,
      "Montant",
      [edge, height, 0.012],
      [s * (width / 2 - edge / 2), height / 2, 0],
      wood,
    );
    box(
      root,
      "Traverse",
      [width - 2 * edge, edge, 0.012],
      [0, height / 2 + s * (height / 2 - edge / 2), 0],
      wood,
    );
  }
  box(
    root,
    "Dos",
    [width - 0.004, height - 0.004, 0.003],
    [0, height / 2, 0.006],
    material("#3b3128", 0.9),
  );
  const print = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 2 * edge, height - 2 * edge).rotateY(
      Math.PI,
    ),
    material("#ffffff", 0.32, {
      map: canvasTexture(440, 600, (ctx, w, h) => {
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, "#9fb9c6");
        sky.addColorStop(0.42, "#d9d3bd");
        sky.addColorStop(0.44, "#7d9ba1");
        sky.addColorStop(0.56, "#93a59d");
        sky.addColorStop(0.6, "#cbb488");
        sky.addColorStop(1, "#b0976d");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
        ctx.filter = "blur(4px)";
        const person = (x, foot, tall, shirt, legs, hair, skin = "#c39a7c") => {
          const u = tall / 7.4;
          const part = (colour, cx, cy, rx, ry) => {
            ctx.fillStyle = colour;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, 0, 0, 7);
            ctx.fill();
          };
          for (const s of [-1, 1]) {
            part(legs, x + s * u * 0.5, foot - u * 2.1, u * 0.5, u * 2.1);
            part(shirt, x + s * u * 1.05, foot - u * 4.6, u * 0.34, u * 1.5);
          }
          part(shirt, x, foot - u * 4.8, u * 1.02, u * 1.65);
          part(skin, x, foot - u * 6.72, u * 0.52, u * 0.68);
          part(hair, x, foot - u * 7.0, u * 0.58, u * 0.5);
        };
        person(138, 560, 375, "#47606f", "#39424b", "#3a2c22");
        person(286, 556, 345, "#b0594b", "#d8cdb8", "#5d4130");
        person(212, 572, 215, "#d8b65a", "#4b6478", "#4a3324");
        person(352, 574, 250, "#8fa98c", "#4d4a48", "#3c2b20");
        ctx.filter = "none";
        // Years in the sun.
        ctx.fillStyle = "rgba(226,196,150,0.2)";
        ctx.fillRect(0, 0, w, h);
      }),
    }),
  );
  print.name = "Tirage";
  print.position.set(0, height / 2, 0.003);
  root.add(print);
  // Its foot, behind.
  const foot = box(
    root,
    "Chevalet",
    [0.03, 0.12, 0.004],
    [0, 0.062, 0.032],
    material("#3b3128", 0.9),
  );
  foot.rotation.x = -0.42;
  root.rotation.x = 0.2;
  return root;
}

/** A curtain: folds, and a hem that follows; `set(k)`: 0 closed, 1 drawn. */
function createCurtain(parent, x, z0, z1, top, drop, seed, colour) {
  const wide = Math.abs(z1 - z0);
  const way = Math.sign(z1 - z0);
  const geometry = new THREE.PlaneGeometry(1, drop, 120, 14);
  const rest = geometry.attributes.position.array.slice();
  const mesh = new THREE.Mesh(
    geometry,
    material(colour, 0.95, { side: THREE.DoubleSide }),
  );
  mesh.name = "Rideau";
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  const set = (open = 0, stir = 0) => {
    const p = geometry.attributes.position;
    const k = 1 - 0.72 * open;
    for (let i = 0; i < p.count; i++) {
      const u = rest[i * 3] + 0.5;
      const v = 0.5 - rest[i * 3 + 1] / drop; // 0 at the rail
      const fold = Math.sin(u * 47 + seed + 0.8 * Math.sin(u * 9 + seed));
      const deep = (0.028 + 0.03 * open) * (0.75 + 0.4 * v);
      p.setXYZ(
        i,
        x + deep * fold + stir * v * v * Math.sin(3 * u + seed),
        top - v * drop,
        z0 + way * (u * wide * k + 0.008 * Math.cos(u * 47 + seed)),
      );
    }
    p.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  set();
  return { mesh, set };
}

/** Flat 24: small, tidy, still waiting for somebody. */
function createFlat(root) {
  const { level, height, near, far, back, front: face, window: w } = FLAT;
  const cx = (back + face) / 2;
  const cz = (near + far) / 2;
  const [wide, deep] = [face - back, near - far];
  const wall = material("#b7ae99", 0.94);
  const trim = material("#d0c9ba", 0.7);
  const wood = material("#7a5a40", 0.6);
  const dark = material("#2a2d2f", 0.6);
  const steel = material("#9da2a3", 0.35, { metalness: 0.75 });
  const floor = parquet();
  floor.repeat.set(3.2, 2.2);
  const room = group(root, "Appartement 24", [0, level, 0]);
  box(
    room,
    "Parquet",
    [wide + 0.2, 0.1, deep + 0.1],
    [cx, -0.05, cz - 0.05],
    material("#ffffff", 0.5, { map: floor }),
  );
  box(
    room,
    "Plafond",
    [wide + 0.2, 0.1, deep],
    [cx, height + 0.05, cz],
    material("#cfcabd", 0.95),
  );
  box(
    room,
    "Mur du fond",
    [wide, height, 0.1],
    [cx, height / 2, far - 0.05],
    wall,
  );
  box(
    room,
    "Mur de gauche",
    [0.1, height, deep],
    [back - 0.05, height / 2, cz],
    wall,
  );
  const d = FLAT.door;
  box(
    room,
    "Mur de l’entrée",
    [face - d.x - d.half, height, 0.03],
    [(face + d.x + d.half) / 2, height / 2, near + 0.015],
    wall,
  );
  box(
    room,
    "Mur de l’entrée",
    [d.x - d.half - back, height, 0.03],
    [(back + d.x - d.half) / 2, height / 2, near + 0.015],
    wall,
  );
  box(
    room,
    "Dessus de porte",
    [2 * d.half, height - d.height, 0.03],
    [d.x, (height + d.height) / 2, near + 0.015],
    wall,
  );
  // The window wall, doubled inside.
  const inner = (z0, z1, y0, y1) =>
    box(
      room,
      "Mur fenêtre",
      [0.04, y1 - y0, z0 - z1],
      [face - 0.02, (y0 + y1) / 2, (z0 + z1) / 2],
      wall,
    );
  inner(near, w.from, 0, height);
  inner(w.to, far, 0, height);
  inner(w.from, w.to, w.high, height);
  inner(w.from, w.to, 0, w.low);
  const middle = (w.from + w.to) / 2;
  for (const z of [w.from - 0.03, middle, w.to + 0.03])
    box(
      room,
      "Dormant",
      [0.07, w.high - w.low, 0.07],
      [face + 0.08, (w.high + w.low) / 2, z],
      trim,
    );
  for (const y of [w.low + 0.03, w.high - 0.03])
    box(
      room,
      "Traverse",
      [0.07, 0.07, w.from - w.to],
      [face + 0.08, y, middle],
      trim,
    );
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(w.from - w.to, w.high - w.low).rotateY(Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: "#9db0b6",
      transparent: true,
      opacity: 0.1,
      roughness: 0.05,
      side: THREE.DoubleSide,
    }),
  );
  glass.name = "Baie vitrée";
  glass.position.set(face + 0.08, (w.high + w.low) / 2, middle);
  room.add(glass);
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, w.from - w.to + 0.7, 14).rotateX(
      Math.PI / 2,
    ),
    dark,
  );
  rod.name = "Tringle";
  rod.position.set(face - 0.14, 2.3, middle);
  room.add(rod);
  const curtains = [
    createCurtain(
      room,
      face - 0.14,
      w.from + 0.3,
      middle - 0.02,
      2.29,
      2.2,
      1,
      "#6d7469",
    ),
    createCurtain(
      room,
      face - 0.14,
      w.to - 0.3,
      middle + 0.02,
      2.29,
      2.2,
      4,
      "#6d7469",
    ),
  ];
  for (const [x, z, sx, sz] of [
    [cx, far + 0.01, wide, 0.02],
    [back + 0.01, cz, 0.02, deep],
    [(face + d.x + d.half) / 2, near - 0.01, face - d.x - d.half, 0.02],
  ])
    box(room, "Plinthe", [sx, 0.08, sz], [x, 0.04, z], trim);

  /* Kitchen along the far wall, left corner. */
  const kitchen = group(room, "Cuisine ouverte", [-16.5, 0, far + 0.31]);
  const unit = material("#8f978f", 0.6);
  box(kitchen, "Meubles bas", [2.5, 0.84, 0.58], [0, 0.44, 0], unit);
  box(
    kitchen,
    "Plan de travail",
    [2.56, 0.04, 0.62],
    [0, 0.88, 0.01],
    material("#57483a", 0.45),
  );
  box(kitchen, "Meubles hauts", [2.1, 0.62, 0.34], [-0.2, 1.82, -0.12], unit);
  for (let i = 0; i < 4; i++) {
    const x = -0.94 + i * 0.625;
    box(kitchen, "Joint", [0.006, 0.8, 0.004], [x + 0.31, 0.44, 0.291], dark);
    box(kitchen, "Bouton", [0.1, 0.012, 0.02], [x, 0.76, 0.3], steel);
  }
  box(kitchen, "Évier", [0.5, 0.01, 0.38], [0.45, 0.905, 0.02], steel);
  box(kitchen, "Cuve", [0.42, 0.012, 0.3], [0.45, 0.906, 0.02], dark);
  const tap = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.011, 10, 20, Math.PI),
    steel,
  );
  tap.position.set(0.45, 1.06, -0.15);
  tap.rotation.y = Math.PI / 2;
  kitchen.add(tap);
  box(kitchen, "Mitigeur", [0.03, 0.18, 0.03], [0.45, 0.98, -0.22], steel);
  box(kitchen, "Plaques", [0.52, 0.008, 0.44], [-0.55, 0.905, 0.02], dark);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.095, 0.11, 28),
    material("#6b2f28", 0.4),
  );
  pot.name = "Casserole";
  pot.position.set(-0.66, 0.965, 0);
  pot.castShadow = true;
  kitchen.add(pot);
  box(kitchen, "Manche", [0.16, 0.02, 0.025], [-0.48, 1.0, 0.03], dark);
  const fridge = group(room, "Réfrigérateur", [-14.85, 0, far + 0.33]);
  box(
    fridge,
    "Coffre",
    [0.6, 1.72, 0.62],
    [0, 0.87, 0],
    material("#b9bcb8", 0.4),
  );
  box(fridge, "Joint", [0.6, 0.008, 0.004], [0, 1.2, 0.311], dark);
  box(fridge, "Poignée", [0.02, 0.4, 0.03], [-0.24, 1.0, 0.33], steel);
  for (const [x, y, c] of [
    [0.08, 1.45, "#c9c3ae"],
    [-0.1, 1.38, "#a9b3b8"],
  ])
    box(
      fridge,
      "Mot aimanté",
      [0.1, 0.13, 0.004],
      [x, y, 0.312],
      material(c, 0.9),
    );

  /* Living side: rug, sofa, low table, a screen that will not wake up. */
  box(
    room,
    "Tapis",
    [2.3, 0.012, 1.7],
    [-12.5, 0.006, -31.5],
    material("#6a5a52", 1),
  );
  const sofa = group(room, "Canapé", [-12.5, 0, far + 0.52]);
  const cloth = material("#566062", 0.98);
  const soft = (name, size, at, r = 0.06) => {
    const [a, b, c] = size;
    const shape = new THREE.Shape();
    shape.moveTo(-a / 2 + r, -b / 2);
    for (const [x, y, x1, y1, xx, yy] of [
      [a / 2 - r, -b / 2, a / 2, -b / 2, a / 2, -b / 2 + r],
      [a / 2, b / 2 - r, a / 2, b / 2, a / 2 - r, b / 2],
      [-a / 2 + r, b / 2, -a / 2, b / 2, -a / 2, b / 2 - r],
      [-a / 2, -b / 2 + r, -a / 2, -b / 2, -a / 2 + r, -b / 2],
    ]) {
      shape.lineTo(x, y);
      shape.quadraticCurveTo(x1, y1, xx, yy);
    }
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: c - 2 * r,
      bevelSize: r * 0.6,
      bevelThickness: r,
      bevelOffset: -r * 0.6,
      bevelSegments: 5,
    });
    g.translate(0, 0, -(c - 2 * r) / 2);
    const mesh = new THREE.Mesh(g, cloth);
    mesh.name = name;
    mesh.position.set(...at);
    mesh.castShadow = mesh.receiveShadow = true;
    sofa.add(mesh);
    return mesh;
  };
  soft("Base", [1.9, 0.28, 0.82], [0, 0.24, 0]);
  for (const s of [-1, 1]) {
    soft("Assise", [0.78, 0.17, 0.66], [s * 0.4, 0.43, 0.06]);
    soft("Dossier", [0.78, 0.46, 0.2], [s * 0.4, 0.68, -0.3]).rotation.x =
      -0.14;
    soft("Accoudoir", [0.17, 0.56, 0.84], [s * 0.94, 0.33, 0]);
  }
  const table = group(room, "Table basse", [-12.5, 0, -31.55]);
  box(table, "Plateau", [0.95, 0.035, 0.52], [0, 0.39, 0], wood);
  for (const x of [-0.42, 0.42])
    for (const z of [-0.21, 0.21])
      box(table, "Pied", [0.04, 0.375, 0.04], [x, 0.187, z], wood);
  const mug = group(table, "Tasse abandonnée", [0.24, 0.408, 0.06]);
  const china = material("#c7c1b0", 0.35, { side: THREE.DoubleSide });
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.034, 0.088, 28, 1, true),
    china,
  );
  cup.position.y = 0.045;
  cup.castShadow = true;
  const coffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.037, 24).rotateX(-Math.PI / 2),
    material("#2a170c", 0.15),
  );
  coffee.position.y = 0.056;
  const ear = new THREE.Mesh(
    new THREE.TorusGeometry(0.024, 0.006, 8, 20),
    china,
  );
  ear.position.set(0.05, 0.045, 0);
  mug.add(cup, coffee, ear);
  box(
    table,
    "Magazine",
    [0.21, 0.008, 0.29],
    [-0.24, 0.412, 0.03],
    material("#7f8c94", 0.5),
  ).rotation.y = 0.4;
  // Somebody else's family, kept indistinct on purpose.
  const photo = createPhoto(table);
  const media = group(room, "Meuble télé", [-12.5, 0, near - 0.24]);
  box(media, "Caisson", [1.5, 0.42, 0.38], [0, 0.25, 0], wood);
  box(
    media,
    "Écran",
    [1.15, 0.66, 0.045],
    [0, 0.84, 0.05],
    material("#08090a", 0.12),
  );
  box(media, "Pied", [0.36, 0.05, 0.2], [0, 0.485, 0.05], dark);
  // Frames turned face down; those on the wall too dim to be anybody.
  for (const [x, z] of [
    [-0.55, -0.02],
    [0.6, -0.03],
  ])
    box(
      media,
      "Photo retournée",
      [0.15, 0.014, 0.2],
      [x, 0.468, z],
      dark,
    ).rotation.y = x;
  for (const [x, y, sx, sy] of [
    [-14.0, 1.5, 0.34, 0.26],
    [-14.45, 1.58, 0.2, 0.28],
  ]) {
    box(room, "Cadre", [sx, sy, 0.02], [x, y, far + 0.012], dark);
    const print = new THREE.Mesh(
      new THREE.PlaneGeometry(sx - 0.05, sy - 0.05),
      material("#ffffff", 0.3, {
        map: canvasTexture(160, 130, (ctx, pw, ph) => {
          ctx.fillStyle = "#6b6f6a";
          ctx.fillRect(0, 0, pw, ph);
          ctx.filter = "blur(11px)";
          ctx.fillStyle = "#a08d78";
          ctx.fillRect(40, 40, 30, 80);
          ctx.fillRect(90, 52, 28, 70);
          ctx.filter = "none";
        }),
      }),
    );
    print.name = "Photo indistincte";
    print.position.set(x, y, far + 0.024);
    room.add(print);
  }
  // Books, and a closed door to the bedroom.
  const shelves = group(room, "Bibliothèque", [-14.6, 0, near - 0.16]);
  for (const s of [-0.38, 0.38])
    box(shelves, "Joue", [0.03, 1.8, 0.28], [s, 0.9, 0], wood);
  const random = seeded(64);
  for (let r = 0; r < 5; r++) {
    box(shelves, "Tablette", [0.74, 0.025, 0.27], [0, 0.1 + r * 0.41, 0], wood);
    if (r === 4) break;
    for (let x = -0.33; x < 0.1 + 0.25 * random();) {
      const t = 0.018 + 0.026 * random();
      const h = 0.19 + 0.12 * random();
      box(
        shelves,
        "Livre",
        [t, h, 0.17],
        [x, 0.115 + r * 0.41 + h / 2, 0.0],
        material(
          ["#5b3a34", "#2f4250", "#8a7d5c", "#3f4d3d", "#77706a"][
            Math.floor(5 * random())
          ],
          0.85,
        ),
      );
      x += t + 0.002;
    }
  }
  const bedroom = group(room, "Porte de la chambre", [back + 0.02, 0, -30.6]);
  box(bedroom, "Battant", [0.04, 2.02, 0.8], [0.0, 1.01, 0], trim);
  for (const s of [-1, 1])
    box(
      bedroom,
      "Montant",
      [0.07, 2.08, 0.07],
      [0.005, 1.04, s * 0.435],
      material("#b9b19d", 0.7),
    );
  box(
    bedroom,
    "Haut",
    [0.07, 0.07, 0.94],
    [0.005, 2.06, 0],
    material("#b9b19d", 0.7),
  );
  sphere(bedroom, "Bouton", [0.026, 0.026, 0.026], [0.05, 1.0, 0.32], steel);
  const coat = group(room, "Patère", [back + 0.02, 1.68, -29.15]);
  box(coat, "Planche", [0.025, 0.08, 0.5], [0, 0, 0], wood);
  // A jacket by its collar: shoulders, sleeves that hang, folds to the hem.
  const jacket = new THREE.PlaneGeometry(1, 1, 48, 40);
  const cut = jacket.attributes.position;
  for (let i = 0; i < cut.count; i++) {
    const u = cut.getX(i) * 2;
    const v = 0.5 - cut.getY(i);
    const wide = 0.07 + 0.15 * Math.min(1, v / 0.16) ** 0.6 + 0.035 * v;
    const fold = Math.sin(u * 9 + 2 * v) + 0.5 * Math.sin(u * 17 - 3 * v);
    cut.setXYZ(
      i,
      0.012 + 0.085 * (1 - u * u) ** 0.5 + 0.011 * fold * Math.min(1, v * 2),
      -0.02 - 0.84 * v - 0.03 * (1 - u * u) * (v > 0.9 ? 1 : 0),
      u * wide,
    );
  }
  jacket.computeVertexNormals();
  const hung = new THREE.Mesh(
    jacket,
    material("#454b40", 1, { side: THREE.DoubleSide }),
  );
  hung.name = "Veste pendue";
  hung.castShadow = hung.receiveShadow = true;
  coat.add(hung);
  for (const s of [-1, 1]) {
    const sleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.043, 0.5, 8, 16),
      hung.material,
    );
    sleeve.name = "Manche de veste";
    sleeve.position.set(0.06, -0.4, s * 0.235);
    sleeve.rotation.x = -s * 0.07;
    sleeve.castShadow = true;
    coat.add(sleeve);
  }
  for (const z of [-0.18, 0, 0.18])
    sphere(coat, "Crochet", [0.022, 0.012, 0.012], [0.03, 0, z], steel);

  /* The chest he pushes against the door: pushed along x, `set(x)`. */
  const chest = group(room, "Petite commode", [0, 0, near - 0.27]);
  box(chest, "Caisse", [0.82, 0.74, 0.4], [0, 0.43, 0], wood);
  box(
    chest,
    "Dessus",
    [0.88, 0.03, 0.44],
    [0, 0.815, 0],
    material("#654831", 0.5),
  );
  for (const y of [0.24, 0.47, 0.69]) {
    box(
      chest,
      "Tiroir",
      [0.76, 0.2, 0.012],
      [0, y - 0.01, -0.203],
      material("#846247", 0.55),
    );
    for (const s of [-0.2, 0.2])
      sphere(chest, "Bouton", [0.014, 0.014, 0.014], [s, y, -0.22], steel);
  }
  for (const x of [-0.36, 0.36])
    for (const z of [-0.16, 0.16])
      box(chest, "Pied", [0.045, 0.07, 0.045], [x, 0.035, z], wood);
  chest.position.x = -15.55;
  return { room, curtains, chest, mug, glass, table, photo };
}

/** Everything of Building B. */
export function createResidenceB(scene) {
  const root = group(scene, "Bâtiment B");
  createFront(root);
  const way = createHall(root);
  const flat = createFlat(root);
  return {
    root,
    ...way,
    ...flat,
    /** Angles and states given by the timeline. */
    update({
      entrance = 0,
      door = 0,
      lever = 0,
      lock = 0,
      bolt = 0,
      chest = -15.55,
      curtain = 0,
      stir = 0,
      parted = 0, // The half his left hand holds aside.
    }) {
      way.entrance.rotation.y = -entrance;
      way.leaf.rotation.y = door;
      way.lever.outside.rotation.z = lever;
      way.lever.inside.rotation.z = lever;
      way.lock.rotation.z = lock;
      way.thumb.rotation.z = bolt;
      flat.chest.position.x = chest;
      flat.curtains.forEach((c, i) => c.set(curtain + i * parted, stir));
    },
  };
}
