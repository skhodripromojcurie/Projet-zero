import * as THREE from "three";
import { box, group, material, canvasTexture } from "./objects.js";
import { seeded } from "../characters/adam-parts.js";
import { LOAD, RACK, SHOP, STORE } from "./shop-plan.js";

// A small French newsagent's and its storeroom. Everything that moves is
// returned; the rest never changes, so that the next episode finds it as it was.
const COVERS = [
  ["L’ÉCHO DU QUARTIER", "#d8d4c6", "#1f2326"],
  ["JARDIN", "#4f7a45", "#f2ecd2"],
  ["PIXEL", "#2a2f55", "#f0c33a"],
  ["CUISINE", "#a8442f", "#fff2dc"],
  ["VOILE", "#2f6f94", "#f3f6f7"],
  ["MÉCANO", "#33373a", "#e0702d"],
  ["ROMANS", "#6d3f63", "#f0dfe8"],
  ["MAISONS", "#c0a878", "#2d2618"],
  ["VERTICALE", "#7d8f9c", "#14202a"],
  ["CHATS & Cie", "#c98f74", "#3a1d14"],
  ["GRILLES N° 212", "#d9d2b0", "#20242a"],
  ["RÉTRO AUTO", "#7e2026", "#f1e3c0"],
];

function coversTexture(seed, columns = 8) {
  const random = seeded(seed);
  return canvasTexture(1024, 192, (ctx, w, h) => {
    ctx.fillStyle = "#1d1f20";
    ctx.fillRect(0, 0, w, h);
    const s = w / columns;
    for (let i = 0; i < columns; i++) {
      if (random() < 0.12) continue; // Sold, or fallen.
      const [title, back, ink] = COVERS[Math.floor(random() * COVERS.length)];
      const x = i * s + 5 + random() * 6;
      ctx.save();
      ctx.translate(x + s / 2 - 6, h / 2 + 8);
      ctx.rotate((random() - 0.5) * 0.06);
      ctx.translate(-s / 2 + 6, -h / 2);
      ctx.fillStyle = back;
      ctx.fillRect(0, 0, s - 14, h - 8);
      ctx.fillStyle = ink;
      ctx.font = "700 21px Arial, sans-serif";
      ctx.fillText(title, 7, 28, s - 28);
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      const shape = Math.floor(4 * random());
      if (shape === 0)
        ctx.ellipse(s * 0.42, h * 0.55, s * 0.26, h * 0.24, random(), 0, 7);
      else if (shape === 1) {
        // A portrait: head and shoulders.
        ctx.ellipse(s * 0.45, h * 0.44, s * 0.13, h * 0.13, 0, 0, 7);
        ctx.ellipse(s * 0.45, h * 0.76, s * 0.27, h * 0.17, 0, Math.PI, 0);
      } else if (shape === 2) {
        // A landscape.
        ctx.moveTo(4, h * 0.72);
        ctx.lineTo(s * 0.3, h * 0.36);
        ctx.lineTo(s * 0.5, h * 0.56);
        ctx.lineTo(s * 0.66, h * 0.42);
        ctx.lineTo(s * 0.84, h * 0.72);
      } else
        for (let g = 0; g < 9; g++)
          if (g !== 4)
            ctx.rect(
              s * (0.14 + 0.22 * (g % 3)),
              h * (0.32 + 0.14 * Math.floor(g / 3)),
              s * 0.18,
              h * 0.11,
            );
      ctx.fill();
      ctx.globalAlpha = 0.8;
      for (let k = 0; k < 3; k++)
        ctx.fillRect(8, h - 38 + k * 9, (s - 30) * (0.4 + 0.6 * random()), 4);
      ctx.restore();
    }
  });
}

/** `behind`: the same sheet seen from the back, its print showing through. */
function poster(title, line, back, ink, behind = false) {
  return canvasTexture(384, 512, (ctx, w, h) => {
    if (behind) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.font = "800 62px Arial, sans-serif";
    ctx.fillText(title, w / 2, 130, w - 40);
    ctx.fillRect(40, 165, w - 80, 7);
    ctx.font = "600 34px Arial, sans-serif";
    line.forEach((text, i) => ctx.fillText(text, w / 2, 250 + i * 52, w - 40));
    if (!behind) return;
    ctx.fillStyle = "rgba(196,190,176,0.72)";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(230,226,205,0.8)";
    for (const [x, y] of [
      [0, 0],
      [w - 70, 0],
      [0, h - 26],
      [w - 70, h - 26],
    ])
      ctx.fillRect(x, y, 70, 26);
  });
}

/** Cardboard, tape and a printed line. */
function cartonTexture(seed) {
  const random = seeded(seed);
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#8c7152";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 3) {
      ctx.fillStyle = `rgba(60,38,18,${0.03 + 0.07 * random()})`;
      ctx.fillRect(x, 0, 2, h);
    }
    ctx.fillStyle = "rgba(166,146,110,0.7)";
    ctx.fillRect(0, h / 2 - 17, w, 34);
    ctx.fillStyle = "rgba(48,32,20,0.75)";
    ctx.font = "700 24px Arial, sans-serif";
    ctx.fillText(["FRAGILE", "PAPETERIE", "BOISSONS"][seed % 3], 20, 60);
    for (let i = 0; i < 4; i++)
      ctx.fillRect(20, 205 + i * 9, 40 + random() * 100, 4);
  });
}

/** Many small packets for the price of one. [size, at, colour, turn] */
function packets(parent, name, list, map) {
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ map, roughness: 0.55 }),
    list.length,
  );
  mesh.name = name;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Euler();
  const tint = new THREE.Color();
  list.forEach(([size, at, colour, turn = 0, tip = 0], i) => {
    m.compose(
      new THREE.Vector3(...at),
      q.setFromEuler(up.set(tip, turn, 0)),
      new THREE.Vector3(...size),
    );
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, tint.set(colour));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}

const labelTexture = () =>
  canvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#dcdcdc";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(12, 34, 104, 46);
    ctx.fillStyle = "#6f6f6f";
    ctx.fillRect(22, 46, 84, 10);
    ctx.fillRect(30, 62, 60, 6);
    ctx.fillStyle = "#a8a8a8";
    ctx.fillRect(0, 104, w, 10);
  });

/** Water, by the dozen. */
export function bottles(parent, places) {
  const shape = [
    [0, 0],
    [0.041, 0],
    [0.043, 0.02],
    [0.04, 0.09],
    [0.043, 0.15],
    [0.042, 0.21],
    [0.018, 0.275],
    [0.015, 0.3],
    [0, 0.3],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const water = new THREE.MeshStandardMaterial({
    color: "#a8c9d8",
    roughness: 0.15,
    transparent: true,
    opacity: 0.55,
  });
  const cap = material("#2f6aa8", 0.5);
  const parts = [
    [new THREE.LatheGeometry(shape, 14), water],
    [
      new THREE.CylinderGeometry(0.0435, 0.0435, 0.07, 14, 1, true).translate(
        0,
        0.13,
        0,
      ),
      material("#4d86b8", 0.6),
    ],
    [
      new THREE.CylinderGeometry(0.017, 0.017, 0.018, 12).translate(
        0,
        0.305,
        0,
      ),
      cap,
    ],
  ];
  const m = new THREE.Matrix4();
  for (const [geometry, look] of parts) {
    const mesh = new THREE.InstancedMesh(geometry, look, places.length);
    mesh.name = "Bouteilles d’eau";
    places.forEach(([x, y, z, tip = 0, turn = 0], i) => {
      m.compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(
          new THREE.Euler(tip, turn, 0, "YXZ"),
        ),
        new THREE.Vector3(1, 1, 1),
      );
      mesh.setMatrixAt(i, m);
    });
    mesh.castShadow = look !== water;
    mesh.frustumCulled = false;
    parent.add(mesh);
  }
}

/** Metal shelving, along x, back edge at z = 0 or centred. */
function shelving(parent, name, { length, depth, height, tiers }, look) {
  const root = group(parent, name);
  for (const sx of [-1, 1])
    for (const z of [-0.012, -depth + 0.012])
      box(
        root,
        "Montant",
        [0.03, height, 0.03],
        [(sx * length) / 2, height / 2, z],
        look,
      );
  for (const y of tiers) {
    box(
      root,
      "Tablette",
      [length, 0.018, depth],
      [0, y - 0.009, -depth / 2],
      look,
    );
    for (const z of [-0.004, -depth + 0.004])
      box(root, "Rebord", [length, 0.04, 0.008], [0, y - 0.024, z], look);
  }
  // Cross-braces at the back: they are what is loose.
  const run = Math.hypot(length, height);
  for (const s of [-1, 1]) {
    const brace = box(
      root,
      "Croisillon",
      [run * 0.94, 0.018, 0.004],
      [0, height / 2, -depth + 0.002],
      look,
    );
    brace.rotation.z = s * Math.atan2(height, length);
  }
  return root;
}

const PACKET = [
  "#7d3f35",
  "#a08748",
  "#4d6580",
  "#55705a",
  "#6a4f68",
  "#a8a393",
  "#8f5e3e",
  "#54443a",
];

export function createShop(scene) {
  const root = group(scene, "Commerce de presse", [0, SHOP.floor, 0]);
  const random = seeded(733);
  const {
    front,
    back,
    left,
    right,
    height,
    door,
    window: pane,
    counter,
    inner,
  } = SHOP;
  const paint = material("#b9b3a2", 0.92);
  const cream = material("#a49d8b", 0.95);
  const metal = material("#8d9294", 0.45, { metalness: 0.6 });
  const dark = material("#2b3033", 0.6);
  const wood = material("#6b4f36", 0.7);
  const label = labelTexture();
  const wide = left - right;
  const deep = front - back;
  const midX = (front + back) / 2;
  const midZ = (left + right) / 2;

  const tiles = canvasTexture(512, 512, (ctx, w) => {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const v = ((i + j) % 2 ? 128 : 146) + random() * 10;
        ctx.fillStyle = `rgb(${v},${v - 3},${v - 12})`;
        ctx.fillRect(i * 128, j * 128, 127, 127);
      }
    ctx.strokeStyle = "rgba(30,28,24,0.35)";
    for (let i = 0; i < 40; i++) {
      ctx.lineWidth = 0.6 + random() * 1.5;
      ctx.beginPath();
      const x = random() * w;
      const y = random() * w;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (random() - 0.5) * 120, y + (random() - 0.5) * 60);
      ctx.stroke();
    }
  });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  tiles.repeat.set(deep / 1.6, wide / 1.6);
  box(
    root,
    "Sol du magasin",
    [deep, 0.1, wide],
    [midX, -0.05, midZ],
    material("#ffffff", 0.55, { map: tiles }),
  );
  box(
    root,
    "Faux plafond",
    [deep, 0.06, wide],
    [midX, height + 0.03, midZ],
    material("#8f8d85", 0.98),
  );
  for (const z of [left + 0.05, right - 0.05])
    box(root, "Mur", [deep, height, 0.1], [midX, height / 2, z], paint);

  /* ---- Front, seen from both sides --------------------------------------- */
  const frame = material("#39413f", 0.5, { metalness: 0.4 });
  const x = front;
  const wallAt = (z0, z1, y0, y1, look = frame, name = "Devanture") =>
    box(
      root,
      name,
      [0.14, y1 - y0, Math.abs(z1 - z0)],
      [x, (y0 + y1) / 2, (z0 + z1) / 2],
      look,
    );
  wallAt(left + 0.1, door.z + door.half, 0, height + 0.8);
  wallAt(door.z - door.half, pane.from, 0, height + 0.8);
  wallAt(pane.from, pane.to, 0, pane.low);
  wallAt(pane.from, pane.to, pane.high, height + 0.8);
  wallAt(pane.to, right - 0.1, 0, height + 0.8);
  wallAt(door.z - door.half, door.z + door.half, door.height, height + 0.8);
  wallAt(
    (pane.from + pane.to) / 2 - 0.025,
    (pane.from + pane.to) / 2 + 0.025,
    pane.low,
    pane.high,
  );
  const glass = new THREE.MeshStandardMaterial({
    color: "#9fb6bf",
    roughness: 0.18,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const shopGlass = wallAt(
    pane.from,
    pane.to,
    pane.low,
    pane.high,
    glass,
    "Vitrine",
  );
  shopGlass.scale.x = 0.08;
  shopGlass.castShadow = false;
  const sign = canvasTexture(1024, 128, (ctx, w, h) => {
    ctx.fillStyle = "#2d4a57";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#e6e0cc";
    ctx.font = "700 78px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PRESSE  ·  PAPETERIE", w / 2, 92);
  });
  const board = box(
    root,
    "Enseigne",
    [0.12, 0.52, wide - 0.1],
    [x + 0.13, 2.98, midZ],
    material("#2d4a57", 0.7),
  );
  board.material = [
    material("#ffffff", 0.7, { map: sign }),
    ...Array(5).fill(board.material),
  ];
  // The roller shutter had only started to go up over the window.
  const slats = material("#6d7376", 0.55, { metalness: 0.5 });
  for (let i = 0; i < 6; i++)
    box(
      root,
      "Rideau métallique",
      [0.03, 0.085, pane.from - pane.to + 0.06],
      [x + 0.1, pane.high - 0.04 - i * 0.09, (pane.from + pane.to) / 2],
      slats,
    );
  box(
    root,
    "Coffre du rideau",
    [0.24, 0.24, wide],
    [x + 0.14, 2.58, midZ],
    frame,
  );
  const posters = [
    ["PAPETERIE", ["Rentrée", "−20 %"], "#c9a43a", "#2a2114", -2.2, 1.55],
    ["PHOTOCOPIES", ["0,10 € la page"], "#c8d4d6", "#27414e", -4.25, 1.7],
    [
      "LOTO DU QUARTIER",
      ["Samedi 20 h", "Salle des fêtes"],
      "#a5402f",
      "#f6e7cf",
      -3.5,
      0.92,
    ],
  ];
  for (const [title, text, ground, ink, z, y] of posters) {
    const map = poster(title, text, ground, ink);
    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.56),
      material("#ffffff", 0.9, { map }),
    );
    sheet.name = "Affiche";
    sheet.position.set(x + 0.012, y, z);
    sheet.rotation.y = Math.PI / 2;
    const reverse = new THREE.Mesh(
      sheet.geometry,
      material("#ffffff", 1, { map: poster(title, text, ground, ink, true) }),
    );
    reverse.position.set(x - 0.012, y, z);
    reverse.rotation.y = -Math.PI / 2;
    sheet.castShadow = true;
    root.add(sheet, reverse);
  }

  // Glass door, hinged towards the left wall, opens inwards; its bell above.
  const leaf = group(root, "Porte vitrée", [x, 0, door.z + door.half - 0.02]);
  const w = 2 * door.half - 0.04;
  for (const [size, at] of [
    [
      [0.045, door.height - 0.02, 0.08],
      [0, door.height / 2, -0.04],
    ],
    [
      [0.045, door.height - 0.02, 0.08],
      [0, door.height / 2, -w + 0.04],
    ],
    [
      [0.045, 0.26, w],
      [0, 0.13, -w / 2],
    ],
    [
      [0.045, 0.1, w],
      [0, door.height - 0.07, -w / 2],
    ],
  ])
    box(leaf, "Cadre", size, at, frame);
  box(
    leaf,
    "Vitre",
    [0.01, door.height - 0.34, w - 0.14],
    [0, 1.17, -w / 2],
    glass,
  ).castShadow = false;
  const chrome = material("#b9bcbd", 0.3, { metalness: 0.85 });
  for (const s of [-1, 1]) {
    const bar = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.013, 0.26, 6, 14),
      chrome,
    );
    bar.name = "Poignée";
    bar.position.set(s * 0.06, 1.08, -w + 0.05);
    leaf.add(bar);
    for (const y of [0.97, 1.19])
      box(
        leaf,
        "Fixation",
        [0.05, 0.016, 0.016],
        [s * 0.035, y, -w + 0.05],
        chrome,
      );
  }
  box(
    leaf,
    "Boîtier du verrou",
    [0.03, 0.1, 0.06],
    [-0.035, 1.42, -w + 0.05],
    chrome,
  );
  const bolt = group(leaf, "Verrou", [-0.06, 1.42, -w + 0.05]);
  const knob = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.008, 0.038, 5, 12),
    chrome,
  );
  bolt.add(knob);
  const card = canvasTexture(256, 128, (ctx, cw, ch) => {
    ctx.fillStyle = "#e8e2d0";
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = "#8f2a1f";
    ctx.textAlign = "center";
    ctx.font = "800 54px Arial, sans-serif";
    ctx.fillText("OUVERT", cw / 2, 82);
  });
  const hung = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.12),
    material("#ffffff", 0.9, { map: card }),
  );
  hung.position.set(0.01, 1.55, -w / 2);
  hung.rotation.y = Math.PI / 2;
  leaf.add(hung);
  const bell = group(root, "Clochette", [
    x - 0.17,
    door.height + 0.03,
    door.z - 0.1,
  ]);
  const brass = material("#b08d47", 0.3, { metalness: 0.85 });
  const cup = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0.006, 0],
        [0.016, -0.006],
        [0.024, -0.03],
        [0.036, -0.052],
        [0.034, -0.054],
        [0.02, -0.03],
      ].map(([a, b]) => new THREE.Vector2(a, b)),
      24,
    ),
    brass,
  );
  cup.material.side = THREE.DoubleSide;
  cup.castShadow = true;
  bell.add(cup);
  const clapper = new THREE.Mesh(
    new THREE.SphereGeometry(0.008, 12, 10),
    brass,
  );
  clapper.position.y = -0.052;
  bell.add(clapper);
  box(
    root,
    "Patte de la clochette",
    [0.15, 0.006, 0.014],
    [x - 0.1, door.height + 0.034, door.z - 0.1],
    brass,
  );

  /* ---- Counter ------------------------------------------------------------ */
  const long = counter.from - counter.to;
  const cz = (counter.from + counter.to) / 2;
  box(
    root,
    "Comptoir",
    [counter.depth, counter.height - 0.04, long],
    [counter.x, (counter.height - 0.04) / 2, cz],
    wood,
  );
  box(
    root,
    "Plateau du comptoir",
    [counter.depth + 0.08, 0.04, long + 0.08],
    [counter.x, counter.height - 0.02, cz],
    material("#4a3a2c", 0.45),
  );
  const till = group(root, "Caisse enregistreuse", [
    counter.x - 0.02,
    counter.height,
    counter.from - 0.22,
  ]);
  till.rotation.y = 0.12;
  box(till, "Tiroir", [0.4, 0.1, 0.42], [0, 0.05, 0], dark);
  box(
    till,
    "Clavier",
    [0.2, 0.05, 0.3],
    [-0.08, 0.13, 0.02],
    material("#3d4447", 0.6),
  ).rotation.z = 0.25;
  box(till, "Écran", [0.03, 0.13, 0.24], [0.1, 0.21, 0], dark).rotation.z =
    0.25;
  packets(
    root,
    "Présentoir du comptoir",
    Array.from({ length: 30 }, (_, i) => [
      [0.05, 0.1, 0.03],
      [
        counter.x + 0.1,
        counter.height + 0.05 + 0.05 * (i % 2),
        counter.to + 0.2 + 0.034 * i,
      ],
      PACKET[Math.floor(random() * 8)],
      Math.PI / 2 + 0.2 * (random() - 0.5),
    ]),
    label,
  );
  box(
    root,
    "Journaux",
    [0.3, 0.12, 0.42],
    [counter.x + 0.02, counter.height + 0.06, counter.to + 0.3],
    material("#ffffff", 0.95, {
      map: poster("L’ÉCHO", ["Édition", "du matin"], "#a9a598", "#25282a"),
    }),
  );

  /* ---- Magazines and newspapers ------------------------------------------- */
  const rack = (at, turn, length, tiers, seed) => {
    const unit = group(root, "Présentoir à journaux", at);
    unit.rotation.y = turn; // Built facing +z.
    box(
      unit,
      "Dos",
      [length, tiers * 0.34 + 0.5, 0.03],
      [0, (tiers * 0.34 + 0.5) / 2, 0.015],
      dark,
    );
    for (let i = 0; i < tiers; i++) {
      const row = new THREE.Mesh(
        new THREE.PlaneGeometry(length - 0.04, 0.3),
        material("#ffffff", 0.5, {
          map: coversTexture(seed + i, Math.round(length / 0.21)),
        }),
      );
      row.name = "Magazines";
      row.position.set(0, 0.55 + i * 0.34, 0.17 - i * 0.02);
      row.rotation.x = -0.3;
      row.receiveShadow = true;
      unit.add(row);
      box(
        unit,
        "Tasseau",
        [length, 0.03, 0.05],
        [0, 0.39 + i * 0.34, 0.22 - i * 0.02],
        metal,
      );
    }
    box(unit, "Socle", [length, 0.34, 0.26], [0, 0.17, 0.13], dark);
    return unit;
  };
  rack([-17.35, 0, left - 0.01], Math.PI, 2.9, 4, 31);
  rack([back + 0.02, 0, -3.75], Math.PI / 2, 2.1, 4, 47);

  /* ---- Sweets and groceries, in the middle --------------------------------- */
  const gondola = group(root, "Rayon de confiseries", [-16.05, 0, -2.75]);
  box(gondola, "Socle", [1.25, 0.12, 0.5], [0, 0.06, 0], dark);
  box(gondola, "Dos", [1.25, 1.25, 0.03], [0, 0.68, 0], metal);
  // Dull paint: facing the window, bare metal would blind whoever looks out.
  const shelf = material("#39424a", 1, { envMapIntensity: 0.3 });
  const goods = [];
  for (const y of [0.14, 0.52, 0.9])
    for (const s of [-1, 1]) {
      box(
        gondola,
        "Tablette",
        [1.25, 0.02, 0.23],
        [0, y - 0.01, s * 0.125],
        shelf,
      );
      for (let i = 0; i < 13; i++)
        for (let k = 0; k < 2; k++) {
          if (random() < 0.16) continue;
          const tall = 0.13 + 0.1 * random();
          goods.push([
            [0.075, tall, 0.05],
            [-0.56 + i * 0.093, y + tall / 2, s * (0.075 + k * 0.08)],
            PACKET[(i + Math.round(y * 9)) % 8],
            0.25 * (random() - 0.5),
          ]);
        }
    }
  packets(gondola, "Confiseries", goods, label);

  const fridge = group(root, "Petit réfrigérateur", [-18.7, 0, right + 0.36]);
  box(
    fridge,
    "Caisson",
    [0.62, 1.75, 0.04],
    [0, 0.875, -0.3],
    material("#d7d9d6", 0.5),
  );
  for (const s of [-1, 1])
    box(
      fridge,
      "Côté",
      [0.03, 1.75, 0.6],
      [s * 0.3, 0.875, 0],
      material("#d7d9d6", 0.5),
    );
  for (const y of [0.04, 1.73])
    box(fridge, "Fond", [0.62, 0.08, 0.6], [0, y, 0], material("#c4c8c6", 0.5));
  for (const y of [0.45, 0.85, 1.25])
    box(fridge, "Clayette", [0.56, 0.012, 0.5], [0, y, -0.02], metal);
  box(fridge, "Vitre", [0.58, 1.6, 0.012], [0, 0.88, 0.3], glass).castShadow =
    false;
  const water = [];
  for (const y of [0.09, 0.46, 0.86, 1.26])
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 2; k++)
        if (random() > 0.2)
          water.push([-18.7 - 0.21 + i * 0.105, y, right + 0.42 - k * 0.12]);
  for (let i = 0; i < 6; i++)
    water.push([-15.55 + 0.1 * (i % 3), 0, -4.35 + 0.1 * Math.floor(i / 3)]);
  water.push(
    [-16.7, 0.043, -1.5, Math.PI / 2, 0.7],
    [-17.9, 0.043, -1.75, Math.PI / 2, 2.4],
  );
  bottles(root, water);

  /* ---- Left in a hurry ----------------------------------------------------- */
  packets(
    root,
    "Produits tombés",
    Array.from({ length: 26 }, (_, i) => {
      const flat = random() > 0.4;
      return [
        flat ? [0.075, 0.03, 0.15] : [0.075, 0.13, 0.05],
        [
          -15.6 - 3 * random(),
          flat ? 0.016 : 0.066,
          -1.35 - 1.1 * random() ** 0.7,
        ],
        PACKET[i % 8],
        random() * 6,
      ];
    }),
    label,
  );
  const sheets = [0, 1, 2].map((i) =>
    material("#ffffff", 0.9, {
      map: coversTexture(90 + i, 1),
      side: THREE.DoubleSide,
    }),
  );
  for (let i = 0; i < 9; i++) {
    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(0.21, 0.29),
      sheets[i % 3],
    );
    sheet.name = "Magazine tombé";
    sheet.position.set(
      -15.7 - 3 * random(),
      0.008 + 0.002 * i,
      -0.45 - 0.6 * random(),
    );
    sheet.rotation.set(-Math.PI / 2, 0, random() * 6);
    sheet.receiveShadow = true;
    root.add(sheet);
  }
  const cartons = [1, 2, 3].map((seed) =>
    material("#ffffff", 0.95, { map: cartonTexture(seed) }),
  );
  for (const [size, at, turn, k] of [
    [[0.42, 0.32, 0.34], [-17.3, 0.16, -0.62], 0.3, 1],
    [[0.36, 0.26, 0.3], [-17.26, 0.45, -0.58], 0.7, 0],
    [[0.4, 0.3, 0.32], [-15.5, 0.15, -3.75], 0.2, 2],
  ])
    box(root, "Carton", size, at, cartons[k]).rotation.y = turn;
  const bag = group(root, "Sac à dos abandonné", [-18.35, 0, -4.05]);
  bag.rotation.set(-0.35, 0.8, 0);
  const canvas = material("#4b5a3c", 0.95);
  const sack = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.15, 0.2, 8, 18),
    canvas,
  );
  sack.position.y = 0.24;
  sack.scale.z = 0.72;
  const pocket = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.1, 0.06, 6, 14),
    material("#3d4a31", 0.95),
  );
  pocket.position.set(0, 0.18, 0.09);
  pocket.scale.z = 0.5;
  for (const part of [sack, pocket]) {
    part.castShadow = part.receiveShadow = true;
    bag.add(part);
  }

  /* ---- The broken unit, where the bar is ----------------------------------- */
  const old = material("#5d6365", 0.5, { metalness: 0.55 });
  const broken = group(root, "Rayonnage endommagé", [back + 0.24, 0, -2.2]);
  broken.rotation.y = Math.PI / 2; // Along the back wall.
  for (const [ux, uz] of [
    [-0.42, -0.18],
    [0.42, -0.18],
    [-0.42, 0.16],
  ])
    box(broken, "Montant", [0.03, 1.5, 0.022], [ux, 0.75, uz], old);
  for (const [y, tilt, drop] of [
    [1.32, 0.06, 0.0],
    [0.72, 0.0, 0],
    [0.12, 0, 0],
  ]) {
    const board = box(
      broken,
      "Tablette",
      [0.86, 0.018, 0.36],
      [0, y - drop, 0],
      old,
    );
    board.rotation.set(0, 0, 0);
    board.rotation.x = tilt;
  }
  packets(
    broken,
    "Fournitures",
    Array.from({ length: 16 }, (_, i) => [
      // Not two of the same height, a few tipped over, a gap where one went.
      [5, 11, 12].includes(i)
        ? [0.11, 0.06 + 0.02 * random(), 0.16]
        : [0.06 + 0.03 * random(), 0.09 + 0.13 * random(), 0.12],
      [
        -0.36 + 0.1 * (i % 8) + (i === 7 ? 0.05 : 0) + 0.02 * random(),
        (i < 8 ? 0.73 : 0.13) + ([5, 11, 12].includes(i) ? 0.04 : 0.08),
        -0.1 + 0.09 * random(),
      ],
      ["#a3a8a8", "#54697d", "#9a8449", "#70423c"][i % 4],
      0.3 * (random() - 0.5),
    ]),
    label,
  );

  /* ---- Back wall and storeroom ---------------------------------------------- */
  const pierce = (px, z0, z1, h, look, thick) => {
    const [a, b] = [inner.z - inner.half, inner.z + inner.half];
    for (const [za, zb, y0, y1] of [
      [z0, a, 0, h],
      [b, z1, 0, h],
      [a, b, inner.height, h],
    ])
      box(
        root,
        "Mur du fond",
        [thick, y1 - y0, zb - za],
        [px, (y0 + y1) / 2, (za + zb) / 2],
        look,
      );
  };
  pierce(back - 0.02, right, left, height, paint, 0.04);
  const rough = canvasTexture(512, 512, (ctx, cw, ch) => {
    ctx.fillStyle = "#8e897c";
    ctx.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 6000; i++) {
      const v = random() > 0.5 ? 210 : 50;
      ctx.fillStyle = `rgba(${v},${v},${v - 10},${0.03 + random() * 0.07})`;
      const r = 1 + random() * 5;
      ctx.fillRect(random() * cw, random() * ch, r, r);
    }
    for (let i = 0; i < 14; i++) {
      const gx = random() * cw;
      const gy = random() * ch;
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 60 + random() * 90);
      g.addColorStop(0, "rgba(58,48,34,0.28)");
      g.addColorStop(1, "rgba(58,48,34,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cw, ch);
    }
  });
  rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(2, 1);
  const bare = material("#b8b2a4", 0.95, { map: rough });
  pierce(STORE.front - 0.03, STORE.right, STORE.left, STORE.height, bare, 0.06);
  const store = group(root, "Réserve");
  const sx = STORE.front - STORE.back;
  const sz = STORE.left - STORE.right;
  const mx = (STORE.front + STORE.back) / 2;
  const mz = (STORE.left + STORE.right) / 2;
  box(
    store,
    "Sol brut",
    [sx + 0.12, 0.1, sz],
    [mx + 0.06, -0.052, mz],
    material("#7d7a72", 0.95, { map: rough }),
  );
  box(store, "Plafond", [sx, 0.06, sz], [mx, STORE.height + 0.03, mz], cream);
  for (const z of [STORE.left + 0.05, STORE.right - 0.05])
    box(store, "Mur", [sx, STORE.height, 0.1], [mx, STORE.height / 2, z], bare);
  const slot = { z: -2.6, half: 0.5, low: 1.95, high: 2.3 };
  for (const [z0, z1, y0, y1] of [
    [STORE.right, slot.z - slot.half, 0, STORE.height],
    [slot.z + slot.half, STORE.left, 0, STORE.height],
    [slot.z - slot.half, slot.z + slot.half, 0, slot.low],
    [slot.z - slot.half, slot.z + slot.half, slot.high, STORE.height],
  ])
    box(
      store,
      "Mur",
      [0.1, y1 - y0, z1 - z0],
      [STORE.back - 0.05, (y0 + y1) / 2, (z0 + z1) / 2],
      bare,
    );
  const sky = new THREE.MeshBasicMaterial({ color: "#7f9cb8", fog: false });
  box(
    store,
    "Lucarne",
    [0.01, 0.35, 1.0],
    [STORE.back - 0.08, 2.125, slot.z],
    sky,
  ).castShadow = false;
  box(
    store,
    "Grille",
    [0.02, 0.35, 0.02],
    [STORE.back - 0.04, 2.125, slot.z],
    dark,
  );

  // Door between them, half open, hinged on the left, opens into the storeroom.
  const pass = group(root, "Porte de la réserve", [
    back - 0.06,
    0,
    inner.z + inner.half - 0.01,
  ]);
  const pw = 2 * inner.half - 0.02;
  box(
    pass,
    "Battant",
    [0.04, inner.height - 0.02, pw],
    [0, inner.height / 2, -pw / 2],
    material("#77705f", 0.75),
  );
  box(pass, "Plaque", [0.045, 0.2, 0.05], [0, 1.03, -pw + 0.07], metal);
  for (const s of [-1, 1]) {
    const lever = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.009, 0.09, 5, 12).rotateX(Math.PI / 2),
      metal,
    );
    lever.position.set(s * 0.05, 1.06, -pw + 0.12);
    pass.add(lever);
  }
  const notice = canvasTexture(256, 96, (ctx, cw, ch) => {
    ctx.fillStyle = "#e3decd";
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = "#3a3a36";
    ctx.textAlign = "center";
    ctx.font = "700 40px Arial, sans-serif";
    ctx.fillText("PRIVÉ", cw / 2, 62);
  });
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.075),
    material("#ffffff", 0.8, { map: notice }),
  );
  plate.position.set(0.022, 1.6, -pw / 2);
  plate.rotation.y = Math.PI / 2;
  pass.add(plate);
  for (const s of [-1, 1])
    box(
      root,
      "Huisserie",
      [0.2, inner.height, 0.05],
      [back - 0.05, inner.height / 2, inner.z + s * (inner.half + 0.02)],
      cream,
    );

  /* Shelving in the storeroom: two that hold, one that does not. */
  const grey = material("#666d6f", 0.72, { metalness: 0.4 });
  const holds = (name, at, turn, length, seed) => {
    const plan = { length, depth: 0.42, height: 2.0, tiers: RACK.tiers };
    const unit = shelving(store, name, plan, grey);
    unit.position.set(...at);
    unit.rotation.y = turn;
    const pick = seeded(seed);
    for (const y of plan.tiers)
      for (let u = -length / 2 + 0.24; u < length / 2 - 0.15;) {
        const cw = 0.26 + 0.24 * pick();
        const ch = 0.2 + 0.24 * pick();
        if (pick() > 0.18)
          box(
            unit,
            "Carton",
            [cw, ch, 0.32],
            [u + cw / 2 - 0.12, y + ch / 2, -0.21],
            cartons[Math.floor(pick() * 3)],
          ).rotation.y = 0.1 * (pick() - 0.5);
        u += cw + 0.05;
      }
    return unit;
  };
  holds(
    "Étagère du mur gauche",
    [-21.6, 0, STORE.left - 0.44],
    Math.PI,
    2.6,
    5,
  );
  holds("Étagère du fond", [STORE.back + 0.02, 0, -3.3], -Math.PI / 2, 1.9, 9);
  holds("Étagère du mur droit", [-21.9, 0, STORE.right + 0.44], 0, 2.6, 13);

  const unstable = shelving(store, "Étagère métallique", RACK, grey);
  unstable.position.set(RACK.x, 0, RACK.z);
  const load = LOAD.map(([, , , size, kind]) =>
    box(store, "Carton de marchandises", size, [0, 0, 0], cartons[kind]),
  );
  const crates = [];
  for (let i = 0; i < 3; i++)
    crates.push([
      [0.42, 0.27, 0.3],
      [-20.15, 0.135 + 0.28 * i, -3.6],
      ["#8d2f2a", "#2f5b8a", "#8d2f2a"][i],
      0.06 * i,
    ]);
  packets(store, "Caisses de boissons", crates, label);
  // Cleaning products, a bucket, a broom.
  packets(
    store,
    "Produits d’entretien",
    Array.from({ length: 7 }, (_, i) => [
      [0.09, 0.26, 0.07],
      [-20.0 - 0.12 * i, 0.13, -4.12 + 0.05 * (i % 2)],
      ["#d9d6c6", "#3f8a8d", "#d8a72c"][i % 3],
      0.3 * i,
    ]),
    label,
  );
  const bucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.11, 0.26, 20, 1, true),
    material("#3a6ea0", 0.6, { side: THREE.DoubleSide }),
  );
  bucket.position.set(-20.0, 0.13, 0.25);
  bucket.castShadow = true;
  store.add(bucket);
  const broom = box(
    store,
    "Balai",
    [0.025, 1.4, 0.025],
    [-19.86, 0.72, 0.38],
    wood,
  );
  broom.rotation.set(-0.12, 0, 0.05);
  // The pile he was behind.
  const pile = [
    [[0.5, 0.42, 0.44], [-23.05, 0.21, -0.35], 0.1, 0],
    [[0.46, 0.38, 0.42], [-23.0, 0.61, -0.38], -0.12, 1],
    [[0.5, 0.4, 0.42], [-23.1, 0.2, -0.85], 0.25, 2],
    [[0.4, 0.3, 0.36], [-22.95, 0.95, -0.36], 0.3, 2],
    [[0.44, 0.36, 0.38], [-23.12, 0.58, -0.84], -0.1, 1],
  ].map(([size, at, turn, k]) => {
    const carton = box(store, "Carton", size, at, cartons[k]);
    carton.rotation.y = turn;
    return carton;
  });
  const loose = box(
    store,
    "Carton qui tombe",
    [0.34, 0.24, 0.28],
    [0, 0, 0],
    cartons[1],
  );
  const shoe = group(store, "Chaussure", [-22.55, 0, -0.62]);
  shoe.rotation.y = 1.9;
  const leather = material("#23201e", 0.55);
  const sole = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.046, 0.17, 6, 14).rotateX(Math.PI / 2),
    leather,
  );
  sole.scale.y = 0.55;
  sole.position.y = 0.028;
  const upper = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 16, 12),
    leather,
  );
  upper.scale.set(0.85, 1, 1.35);
  upper.position.set(0, 0.06, -0.05);
  for (const part of [sole, upper]) {
    part.castShadow = true;
    shoe.add(part);
  }

  /* ---- Light: morning by the window, a tube that will not start -------------- */
  const tubeOn = new THREE.MeshBasicMaterial({ color: "#eaf6ff" });
  const tubeOff = material("#8c9497", 0.5);
  const tube = (parent, at, look) => {
    box(
      parent,
      "Réglette",
      [1.24, 0.05, 0.1],
      [at[0], at[1] + 0.035, at[2]],
      material("#c9cbc7", 0.6),
    ).castShadow = false;
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 1.18, 10).rotateZ(Math.PI / 2),
      look,
    );
    mesh.position.set(...at);
    parent.add(mesh);
    return mesh;
  };
  tube(root, [-16.6, height - 0.08, -1.4], tubeOn);
  tube(root, [-16.6, height - 0.08, -3.6], tubeOff);
  const weak = new THREE.MeshBasicMaterial({ color: "#cfd6cf" });
  tube(store, [-21.85, STORE.height - 0.08, -0.9], weak);
  const neon = new THREE.PointLight("#dcebf2", 5.5, 9, 1.5);
  neon.position.set(-16.7, height - 0.22, -1.5);
  const day = new THREE.SpotLight("#9dc0ea", 40, 12, 0.72, 0.85, 1.2);
  day.position.set(front + 2.6, 2.9, -3.0);
  day.target.position.set(-17.6, 0.6, -2.9);
  day.castShadow = true;
  day.shadow.mapSize.set(1024, 1024);
  day.shadow.camera.near = 0.4;
  day.shadow.bias = -0.0008;
  const bulb = new THREE.SpotLight("#d6e0d6", 13, 8, 1.35, 0.8, 1.25);
  bulb.position.set(-21.85, STORE.height - 0.14, -0.8);
  bulb.target.position.set(-22.0, 0, -1.0);
  bulb.castShadow = true;
  bulb.shadow.mapSize.set(1024, 1024);
  bulb.shadow.camera.near = 0.15;
  bulb.shadow.bias = -0.0008;
  const bounce = new THREE.PointLight("#a3aca8", 1.5, 6, 1.2);
  bounce.position.set(-20.7, 1.95, -0.2);
  const high = new THREE.PointLight("#86a8cf", 1.6, 5, 1.3);
  high.position.set(STORE.back + 0.35, 2.0, slot.z);
  root.add(neon, day, day.target);
  store.add(bulb, bulb.target, bounce, high);
  return {
    root,
    door: leaf,
    bolt,
    bell,
    clapper,
    pass,
    unstable,
    load,
    pile,
    loose,
    tubes: { shop: tubeOn, store: weak },
    lights: { neon, day, bulb, bounce, high },
    width: { door: w, pass: pw },
  };
}
