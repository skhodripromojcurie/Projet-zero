import * as THREE from "three";
import { box, group, material, canvasTexture } from "./objects.js";
import { seeded } from "../characters/adam-parts.js";

// What a computer technician who plays too much leaves around. Only for the
// first-person episode: the studio shots A01–A04 keep their own set.

function posterTexture(draw) {
  return canvasTexture(256, 360, (ctx, w, h) => {
    ctx.fillStyle = "#16222b";
    ctx.fillRect(0, 0, w, h);
    draw(ctx, w, h);
    ctx.strokeStyle = "rgba(220,225,225,0.7)";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  });
}

const POSTERS = [
  // A dungeon door under a moon.
  (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#1c3350");
    sky.addColorStop(1, "#b8632f");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#e8dcc0";
    ctx.beginPath();
    ctx.arc(w * 0.62, h * 0.27, 34, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#0b1016";
    ctx.fillRect(0, h * 0.72, w, h);
    for (const [x, y, l] of [
      [30, 0.42, 46],
      [92, 0.3, 66],
      [174, 0.48, 50],
    ]) {
      ctx.fillRect(x, h * y, l, h);
      for (let i = 0; i < l; i += 14) ctx.fillRect(x + i, h * y - 9, 8, 10);
    }
  },
  // A map with a dotted route.
  (ctx, w, h) => {
    ctx.fillStyle = "#b9ab88";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#5b4b33";
    ctx.lineWidth = 2;
    for (let k = 0; k < 7; k++) {
      ctx.beginPath();
      for (let a = 0; a <= 6.4; a += 0.2) {
        const r = 20 + k * 17 + 9 * Math.sin(a * 3 + k * 0.7);
        ctx.lineTo(w / 2 + r * Math.cos(a), h / 2 + 1.25 * r * Math.sin(a));
      }
      ctx.stroke();
    }
    ctx.strokeStyle = "#8a2f22";
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.moveTo(40, h - 50);
    ctx.quadraticCurveTo(70, 130, w - 56, 70);
    ctx.stroke();
  },
];

export function createBelongings(scene) {
  const room = group(scene, "Affaires d’Adam");
  const random = seeded(23);
  const wood = material("#6a5038", 0.7);
  const black = material("#15181b", 0.55);
  const screen = material("#05080b", 0.12, { metalness: 0.2 });
  const paper = material("#c9c5b6", 0.95);

  // Desk in the corner between the window and the door wall.
  const desk = group(room, "Bureau", [-2.62, 0, 2.12]);
  desk.rotation.y = Math.PI / 2;
  box(desk, "Plateau", [1.5, 0.04, 0.68], [0, 0.74, 0], wood);
  for (const x of [-0.7, 0.7])
    for (const z of [-0.28, 0.28])
      box(desk, "Pied", [0.05, 0.72, 0.05], [x, 0.36, z], black);
  for (const [x, turn, w] of [
    [-0.33, 0.16, 0.6],
    [0.33, -0.2, 0.52],
  ]) {
    const monitor = group(desk, "Écran", [x, 0.76, -0.14]);
    monitor.rotation.y = turn;
    box(monitor, "Socle", [0.22, 0.015, 0.16], [0, 0.01, 0], black);
    box(monitor, "Bras", [0.04, 0.2, 0.03], [0, 0.1, -0.03], black);
    box(monitor, "Coque", [w, 0.35, 0.03], [0, 0.34, 0], black);
    box(monitor, "Dalle", [w - 0.025, 0.32, 0.005], [0, 0.345, 0.017], screen);
  }
  box(desk, "Clavier", [0.42, 0.022, 0.14], [-0.18, 0.772, 0.17], black);
  box(desk, "Souris", [0.06, 0.03, 0.1], [0.16, 0.775, 0.18], black);
  const tower = box(
    desk,
    "Unité centrale",
    [0.2, 0.44, 0.44],
    [0.5, 0.22, 0.02],
    black,
  );
  tower.rotation.y = 0.05;
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.036, 0.095, 20),
    material("#a8472f", 0.4),
  );
  mug.name = "Tasse";
  mug.position.set(0.52, 0.81, 0.2);
  mug.castShadow = true;
  desk.add(mug);

  // The chair, pushed back in a hurry some other evening, a jacket on it.
  const chair = group(room, "Fauteuil de bureau", [-1.75, 0, 2.1]);
  chair.rotation.y = -1.1;
  const fabric = material("#22282c", 0.95);
  box(chair, "Assise", [0.48, 0.08, 0.46], [0, 0.47, 0], fabric);
  const back = box(
    chair,
    "Dossier",
    [0.46, 0.62, 0.06],
    [0, 0.86, -0.23],
    fabric,
  );
  back.rotation.x = -0.12;
  const jacket = box(
    chair,
    "Veste",
    [0.52, 0.5, 0.11],
    [0.02, 0.9, -0.24],
    material("#4a4632", 1),
  );
  jacket.rotation.x = -0.12;
  box(chair, "Colonne", [0.05, 0.38, 0.05], [0, 0.25, 0], black);
  for (let i = 0; i < 5; i++) {
    const foot = box(chair, "Branche", [0.04, 0.035, 0.3], [0, 0.06, 0], black);
    foot.rotation.y = (i / 5) * Math.PI * 2;
    foot.translateZ(0.15);
  }

  // Shelves between the door and the far wall: games, books, a helmet.
  const shelf = group(room, "Étagère", [2.42, 0, 2.86]);
  for (const x of [-0.42, 0.42])
    box(shelf, "Côté", [0.03, 1.9, 0.28], [x, 0.95, 0], wood);
  const tones = [
    "#5e4038",
    "#3b4a55",
    "#7d786b",
    "#424c43",
    "#514b57",
    "#857656",
  ];
  for (let level = 0; level < 5; level++) {
    const y = 0.08 + level * 0.44;
    box(shelf, "Tablette", [0.84, 0.025, 0.28], [0, y, 0], wood);
    if (level === 4) break;
    let x = -0.38;
    while (x < 0.16 + 0.2 * random()) {
      const width = 0.018 + random() * 0.03;
      const height = 0.19 + random() * 0.12;
      const book = box(
        shelf,
        "Livre",
        [width, height, 0.17],
        [x + width / 2, y + 0.013 + height / 2, -0.02 - random() * 0.03],
        material(tones[Math.floor(random() * tones.length)], 0.85),
      );
      if (random() < 0.12) book.rotation.z = -0.13;
      x += width + 0.003;
    }
  }
  box(
    shelf,
    "Boîte de jeu",
    [0.32, 0.09, 0.24],
    [0.2, 1.9, 0],
    material(tones[1]),
  );
  box(
    shelf,
    "Boîte de jeu",
    [0.3, 0.07, 0.22],
    [0.19, 1.98, 0],
    material(tones[0]),
  );

  // On the walls.
  POSTERS.forEach((draw, i) => {
    const poster = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.7),
      material("#ffffff", 0.8, { map: posterTexture(draw) }),
    );
    poster.name = "Affiche";
    poster.position.set(-0.35 - i * 0.66, 1.72 + i * 0.04, 3.012);
    poster.rotation.set(0, Math.PI, i ? 0.012 : -0.008);
    poster.receiveShadow = true;
    room.add(poster);
  });

  // On the floor: clothes, cables.
  const heap = new THREE.SphereGeometry(
    0.3,
    28,
    14,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  );
  const p = heap.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const fold =
      1 + 0.16 * Math.sin(x * 23 + z * 9) + 0.13 * Math.sin(z * 31 - x * 14);
    p.setXYZ(i, x * fold * 1.25, y * 0.34 * fold, z * fold);
  }
  heap.computeVertexNormals();
  const clothes = new THREE.Mesh(heap, material("#5a6066", 1));
  clothes.name = "Linge";
  clothes.position.set(-2.35, 0.0, 0.98);
  clothes.castShadow = clothes.receiveShadow = true;
  room.add(clothes);
  for (let i = 0; i < 3; i++) {
    const points = [];
    for (let k = 0; k <= 7; k++)
      points.push(
        new THREE.Vector3(
          -2.9 + 0.12 * i + 0.09 * k * (i - 1) * random(),
          0.008,
          2.6 - k * 0.24 + 0.06 * random(),
        ),
      );
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 40, 0.006, 6),
      black,
    );
    cable.name = "Câble";
    room.add(cable);
  }
  const letters = group(room, "Papiers", [-2.62, 0.765, 1.55]);
  for (let i = 0; i < 4; i++)
    box(
      letters,
      "Feuille",
      [0.21, 0.002, 0.29],
      [0.02 * i, 0.003 * i, 0],
      paper,
    ).rotation.y = random() - 0.5;
  return room;
}
