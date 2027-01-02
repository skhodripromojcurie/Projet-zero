import * as THREE from "three";
import { box, canvasTexture, group, material } from "./objects.js";
import { createCar } from "./car.js";
import {
  asphaltTexture,
  createBike,
  createBin,
  createSack,
  createTrail,
  createVan,
} from "./back-yard.js";
import { seeded } from "../characters/adam-parts.js";
import {
  END,
  HOUSE,
  KERB,
  PARKED,
  PAVEMENT,
  ROAD,
  SIDE_STREET,
} from "./residence-plan.js";

/** A lived-in front: render, balconies, shutters, curtains left as they were. */
export function frontTexture(seed, tone, rows, columns, ground = "#6f6b62") {
  const random = seeded(seed);
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = tone;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const v = random() > 0.5 ? 240 : 40;
      ctx.fillStyle = `rgba(${v},${v - 4},${v - 12},${0.012 + 0.03 * random()})`;
      const r = 1 + 8 * random();
      ctx.fillRect(w * random(), h * random(), r, r);
    }
    const [cw, rh] = [w / columns, h / rows];
    ctx.fillStyle = ground;
    ctx.fillRect(0, h - rh * 0.96, w, rh);
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = "rgba(60,52,44,0.25)";
      ctx.fillRect(0, r * rh, w, 5);
      for (let c = 0; c < columns; c++) {
        const ww = cw * 0.4;
        const wh = rh * 0.6;
        const x = c * cw + (cw - ww) / 2;
        const y = r * rh + rh * 0.2;
        ctx.fillStyle = "#c4bdae";
        ctx.fillRect(x - 10, y - 10, ww + 20, wh + 20);
        const g = ctx.createLinearGradient(0, y, 0, y + wh);
        g.addColorStop(0, "#3a4650");
        g.addColorStop(1, "#171d22");
        ctx.fillStyle = g;
        ctx.fillRect(x, y, ww, wh);
        const kind = random();
        if (kind < 0.28) {
          const drop = wh * (0.4 + 0.6 * random());
          ctx.fillStyle = "#a8a69b";
          for (let k = 0; k < drop; k += 8) ctx.fillRect(x, y + k, ww, 6);
        } else if (kind < 0.6) {
          ctx.fillStyle = `rgba(${200 + 30 * random()},196,176,0.8)`;
          ctx.fillRect(x, y, ww * (0.18 + 0.2 * random()), wh);
          ctx.fillRect(x + ww * 0.76, y, ww * 0.24, wh);
        } else if (kind < 0.72) {
          // Open: the room behind is black, the sash catches the sky.
          ctx.fillStyle = "#07090a";
          ctx.fillRect(x, y, ww, wh);
          ctx.fillStyle = "rgba(190,200,205,0.75)";
          ctx.fillRect(x - 12, y, 20, wh);
          ctx.fillRect(x + ww - 8, y, 20, wh);
        } else {
          ctx.fillStyle = "rgba(214,190,160,0.22)";
          ctx.fillRect(x + 4, y + 4, ww * 0.42, wh - 8);
        }
        ctx.fillStyle = "#d4cebf";
        ctx.fillRect(x + ww / 2 - 3, y, 6, wh);
        if (r < rows - 1 && (c + seed) % 2 === 0) {
          // A balcony: slab, thin bars.
          ctx.fillStyle = "#8b857a";
          ctx.fillRect(x - 26, y + wh + 4, ww + 52, 9);
          ctx.fillStyle = "#3b3f42";
          ctx.fillRect(x - 24, y + wh - 62, ww + 48, 5);
          for (let k = x - 24; k < x + ww + 24; k += 11)
            ctx.fillRect(k, y + wh - 60, 2.5, 64);
        }
        ctx.fillStyle = "rgba(50,46,40,0.18)";
        ctx.fillRect(x - 6, y + wh + 14, 6, 70 * random());
        ctx.fillRect(x + ww, y + wh + 14, 6, 90 * random());
      }
    }
  });
}

function slabs(seed) {
  const random = seeded(seed);
  const map = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#8c8a84";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = 90 + 110 * random();
      ctx.fillStyle = `rgba(${v},${v - 2},${v - 8},0.3)`;
      ctx.fillRect(w * random(), h * random(), 2, 2);
    }
    ctx.strokeStyle = "rgba(40,38,34,0.55)";
    ctx.lineWidth = 3;
    for (let k = 0; k <= 4; k++) {
      ctx.strokeRect(0, (k * h) / 4, w, h / 4);
      ctx.strokeRect((k * w) / 4 + (k % 2) * 30, 0, w / 4, h);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

/** Pruned plane trees: a mottled trunk, knotted arms, the last dry leaves. */
function tree(parent, x, z, seed) {
  const random = seeded(seed);
  const root = group(parent, "Arbre", [x, KERB, z]);
  const bark = material("#6d6252", 0.95);
  const limb = (from, to, r0, r1) => {
    const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), 9),
      bark,
    );
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      b.sub(a).normalize(),
    );
    mesh.castShadow = true;
    root.add(mesh);
  };
  limb([0, 0, 0], [0.06, 2.7, 0.04], 0.16, 0.12);
  const tips = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.28 + random();
    const mid = [0.55 * Math.cos(a), 3.3 + 0.4 * random(), 0.55 * Math.sin(a)];
    const r = 1.1 + 0.5 * random();
    const tip = [
      r * Math.cos(a + 0.2),
      4.2 + 0.7 * random(),
      r * Math.sin(a + 0.2),
    ];
    limb([0.06, 2.66, 0.04], mid, 0.085, 0.055);
    limb(mid, tip, 0.055, 0.02);
    tips.push(mid, tip);
    for (let k = 0; k < 3; k++) {
      const b = a + (random() - 0.5) * 2;
      const twig = [
        tip[0] + 0.5 * Math.cos(b),
        tip[1] + 0.2 + 0.4 * random(),
        tip[2] + 0.5 * Math.sin(b),
      ];
      limb(tip, twig, 0.018, 0.006);
      tips.push(twig);
    }
  }
  const leaf = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.12, 0.1),
    new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }),
    420,
  );
  leaf.name = "Feuilles";
  leaf.castShadow = true;
  const place = new THREE.Object3D();
  const colour = new THREE.Color();
  for (let i = 0; i < 420; i++) {
    const tip = tips[Math.floor(random() * tips.length)];
    place.position.set(
      tip[0] + (random() - 0.5) * 0.75,
      tip[1] + (random() - 0.6) * 0.6,
      tip[2] + (random() - 0.5) * 0.75,
    );
    place.rotation.set(6 * random(), 6 * random(), 6 * random());
    place.scale.setScalar(0.7 + 0.7 * random());
    place.updateMatrix();
    leaf.setMatrixAt(i, place.matrix);
    leaf.setColorAt(
      i,
      colour.setHSL(0.09 + 0.06 * random(), 0.35, 0.22 + 0.13 * random()),
    );
  }
  root.add(leaf);
}

function busStop(parent, x, z) {
  const root = group(parent, "Arrêt de bus", [x, KERB, z]);
  const metal = material("#4a5054", 0.45, { metalness: 0.6 });
  const pane = new THREE.MeshStandardMaterial({
    color: "#a9bcc0",
    transparent: true,
    opacity: 0.22,
    roughness: 0.1,
    side: THREE.DoubleSide,
  });
  for (const s of [-1.5, 1.5])
    for (const d of [0, 1.1])
      box(root, "Poteau", [0.06, 2.3, 0.06], [d, 1.15, s], metal);
  box(root, "Toit", [1.45, 0.08, 3.3], [0.5, 2.34, 0], metal);
  for (const s of [-0.76, 0.76]) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.9), pane);
    mesh.position.set(1.1, 1.2, s);
    mesh.rotation.y = Math.PI / 2;
    mesh.name = "Verre";
    root.add(mesh);
  }
  box(
    root,
    "Banc",
    [0.34, 0.05, 2.2],
    [0.85, 0.46, 0],
    material("#77523a", 0.7),
  );
  for (const s of [-0.9, 0.9])
    box(root, "Pied", [0.05, 0.44, 0.05], [0.85, 0.22, s], metal);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.36),
    material("#ffffff", 0.6, {
      side: THREE.DoubleSide,
      map: canvasTexture(512, 300, (ctx, w, h) => {
        ctx.fillStyle = "#2f5f7e";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#eef1ea";
        ctx.font = "800 90px Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("BUS", w / 2, 120);
        ctx.font = "600 44px Arial, sans-serif";
        ctx.fillText("Les Tilleuls", w / 2, 215);
      }),
    }),
  );
  sign.position.set(0, 2.62, 1.5);
  root.add(sign);
  box(root, "Mât", [0.05, 0.5, 0.05], [0, 2.55, 1.5], metal);
}

function lamp(parent, x, z, out) {
  const root = group(parent, "Lampadaire", [x, KERB, z]);
  const metal = material("#50565a", 0.5, { metalness: 0.5 });
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.08, 5.6, 14),
    metal,
  );
  pole.position.y = 2.8;
  pole.castShadow = true;
  root.add(pole);
  box(root, "Crosse", [1.1, 0.06, 0.06], [out * 0.5, 5.6, 0], metal);
  box(root, "Lanterne", [0.5, 0.1, 0.2], [out * 1.05, 5.56, 0], metal);
}

/** Everything outside. `update(t)`: hazard lights. */
export function createResidenceStreet(scene) {
  const root = group(scene, "Rue résidentielle");
  const long = 10 - END;
  const mid = (10 + END) / 2;
  const road = asphaltTexture(91);
  road.repeat.set(2, 20);
  const wide = ROAD.right - ROAD.left;
  const rx = (ROAD.left + ROAD.right) / 2;
  box(
    root,
    "Chaussée",
    [wide, 0.1, long],
    [rx, -0.05, mid],
    material("#ffffff", 0.82, { map: road }),
  );
  const kerb = material("#a29f97", 0.9);
  const walk = (x0, x1, z0, z1) => {
    const map = slabs(7);
    map.repeat.set(Math.abs(x1 - x0) / 1.6, Math.abs(z1 - z0) / 1.6);
    box(
      root,
      "Trottoir",
      [Math.abs(x1 - x0), KERB, Math.abs(z1 - z0)],
      [(x0 + x1) / 2, KERB / 2, (z0 + z1) / 2],
      material("#ffffff", 0.9, { map }),
    );
  };
  walk(PAVEMENT.left - 0.1, ROAD.left - 0.14, 10, END);
  box(
    root,
    "Bordure",
    [0.14, KERB + 0.01, long],
    [ROAD.left - 0.07, KERB / 2, mid],
    kerb,
  );
  for (const [z0, z1] of [
    [10, SIDE_STREET.from],
    [SIDE_STREET.to, END],
  ]) {
    walk(ROAD.right + 0.14, PAVEMENT.right + 0.1, z0, z1);
    box(
      root,
      "Bordure",
      [0.14, KERB + 0.01, Math.abs(z1 - z0)],
      [ROAD.right + 0.07, KERB / 2, (z0 + z1) / 2],
      kerb,
    );
  }
  const cross = asphaltTexture(92);
  cross.repeat.set(6, 1.5);
  box(
    root,
    "Rue transversale",
    [26, 0.1, SIDE_STREET.from - SIDE_STREET.to],
    [ROAD.right + 13, -0.052, (SIDE_STREET.from + SIDE_STREET.to) / 2],
    material("#ffffff", 0.82, { map: cross }),
  );
  // A zebra crossing, worn in the middle of the road.
  const paint = material("#b9b8b0", 0.85);
  for (let i = 0; i < 6; i++)
    box(
      root,
      "Passage piéton",
      [0.5, 0.004, 2.6],
      [ROAD.left + 0.9 + i * 1.05, 0.002, -33.6],
      paint,
    );

  /* Buildings. Left: two, then B has its own module. */
  const front = (name, x, z0, z1, height, seed, tone, side, rows) => {
    const length = Math.abs(z1 - z0);
    const mesh = box(
      root,
      name,
      [6, height, length],
      [x + side * 3, height / 2, (z0 + z1) / 2],
      material("#6c675e", 0.95),
    );
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(length, height),
      material("#ffffff", 0.92, {
        map: frontTexture(
          seed,
          tone,
          rows,
          Math.max(2, Math.round(length / 3.4)),
        ),
      }),
    );
    face.name = name;
    face.position.set(x - side * 0.01, height / 2, (z0 + z1) / 2);
    face.rotation.y = (-side * Math.PI) / 2;
    face.receiveShadow = true;
    root.add(face);
    return mesh;
  };
  const L = PAVEMENT.left;
  const R = PAVEMENT.right;
  front("Immeuble", L, 10, -9.5, 11.5, 12, "#b9ac95", -1, 4);
  front("Immeuble", L, -9.6, HOUSE.from + 0.02, 8.6, 15, "#a7a196", -1, 3);
  front("Immeuble", L, HOUSE.to - 0.02, END, 12.5, 18, "#b3a58f", -1, 4);
  front("Immeuble", R, 10, -6.5, 8.6, 21, "#aaa596", 1, 3);
  front(
    "Immeuble",
    R + 1.6,
    -15.5,
    SIDE_STREET.from,
    11.4,
    24,
    "#b0937c",
    1,
    4,
  );
  front("Immeuble", R, SIDE_STREET.to, -47, 9.2, 27, "#a9a59c", 1, 3);
  front("Immeuble", R, -47.1, END, 12, 33, "#a59179", 1, 4);
  // Sides and ends of the view.
  const wall = (x, y, z, w, h, turn, seed, tone, rows, columns) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      material("#ffffff", 0.95, {
        map: frontTexture(seed, tone, rows, columns),
      }),
    );
    mesh.name = "Immeuble au loin";
    mesh.position.set(x, y, z);
    mesh.rotation.y = turn;
    root.add(mesh);
  };
  wall(
    R + 4.6,
    4.6,
    SIDE_STREET.from - 0.01,
    6,
    9.2,
    Math.PI,
    36,
    "#8d8270",
    3,
    2,
  );
  wall(R + 3, 4.6, SIDE_STREET.to + 0.01, 6, 9.2, 0, 39, "#9a958b", 3, 2);
  wall(22, 5, -28, 14, 10, -Math.PI / 2, 42, "#a39c8f", 3, 4);
  wall(-9, 4.5, END - 9, 15, 9, 0, 45, "#9c968c", 3, 4);

  /* A front garden on the right: low wall, railings, a clipped hedge. */
  box(
    root,
    "Muret",
    [0.18, 0.7, 8.9],
    [R + 0.05, 0.45, -11],
    material("#9a9487", 0.95),
  );
  const iron = material("#31363a", 0.6, { metalness: 0.4 });
  for (let z = -6.8; z > -15.3; z -= 0.14)
    box(
      root,
      "Barreau",
      [0.018, 0.75, 0.018],
      [R + 0.05, 1.15, z],
      iron,
    ).castShadow = false;
  box(root, "Lisse", [0.03, 0.03, 8.7], [R + 0.05, 1.5, -11], iron);
  const hedge = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1.35, 8.4, 6, 10, 60),
    material("#333f26", 1),
  );
  const hp = hedge.geometry.attributes.position;
  const rough = seeded(51);
  for (let i = 0; i < hp.count; i++)
    hp.setXYZ(
      i,
      hp.getX(i) + 0.09 * (rough() - 0.5),
      hp.getY(i) + 0.09 * (rough() - 0.5),
      hp.getZ(i) + 0.09 * (rough() - 0.5),
    );
  hedge.geometry.computeVertexNormals();
  hedge.position.set(R + 0.75, 0.7, -11);
  hedge.castShadow = hedge.receiveShadow = true;
  hedge.name = "Haie";
  root.add(hedge);

  for (const [x, z, seed] of [
    [-0.02, -3.4, 61],
    [-0.02, -19.6, 62],
    [-7.85, -40.5, 63],
    [-0.02, -38.5, 64],
    [-7.85, -52, 65],
  ])
    tree(root, x, z, seed);
  lamp(root, ROAD.right + 0.35, -8.6, -1);
  lamp(root, ROAD.right + 0.35, -23.4, -1);
  lamp(root, ROAD.left - 0.35, -36.5, 1);
  busStop(root, ROAD.right + 0.3, -42.5);

  /* Cars: every one another colour, another way of having been left. */
  const { x, near, van } = PARKED;
  createCar(root, "Citadine bleue", x, -2.2, 0.02, "#41566b");
  createCar(root, "Citadine grise", x + 0.05, -7.7, -0.03, "#7d7f7c");
  createCar(root, "Citadine rouge", x, near, 0.015, "#6e2b26");
  const open = createCar(
    root,
    "Voiture au milieu de la rue",
    -3.1,
    -32.2,
    2.5,
    "#c3c1b8",
    true,
  );
  createCar(root, "Voiture sur le trottoir", 0.5, -14.5, 0.32, "#2f3a35");
  createCar(root, "Citadine bordeaux", -1.5, -49, 0.06, "#55343c");
  createCar(root, "Citadine blanche", x, -31.6, 0.03, "#b7b9b6");
  createVan(root, [x - 0.02, 0, van], Math.PI, "#8f9fa6");
  const blink = [];
  for (const s of [-1, 1])
    for (const z of [2.0, -2.0]) {
      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.07, 0.03),
        new THREE.MeshStandardMaterial({
          color: "#8a4a12",
          emissive: "#ff8a1e",
          emissiveIntensity: 0,
        }),
      );
      bulb.name = "Feu de détresse";
      bulb.position.set(s * 0.72, 0.68, z * 0.992);
      open.add(bulb);
      blink.push(bulb);
    }
  const glow = new THREE.PointLight("#ff8a2a", 0, 6, 1.6);
  glow.position.set(0, 0.7, 2.5);
  open.add(glow);

  /* What people dropped, and what was done to them. */
  createBin(root, [-8.55, 0.38, -18.5], 1.75, "#b08f2b", {
    tip: Math.PI / 2 - 0.02,
    lid: 1.5,
  });
  createBin(root, [-8.0, 0.38, -19.2], 0.6, "#3f5f48", {
    tip: Math.PI / 2 - 0.02,
    lid: 0.9,
  });
  for (const [at, size, seed] of [
    [[-8.9, KERB, -19.5], 0.28, 71],
    [[-8.05, KERB, -17.9], 0.22, 72],
    [[1.2, KERB, -20.8], 0.32, 73],
    [[0.7, KERB, -21.4], 0.26, 74],
  ])
    createSack(root, at, size, seed);
  createBin(root, [1.5, KERB, -22.2], -Math.PI / 2, "#3f5f48");
  createBike(root, [-3.6, 0, -9.6], 2.1, "#8a3b2c");
  createTrail(
    root,
    [
      [-3.9, -31],
      [-5.0, -29.2],
      [-5.4, -27.0],
    ],
    0.3,
    0.004,
    81,
  );
  createTrail(
    root,
    [
      [-2.6, -5.2],
      [-2.1, -6.8],
    ],
    0.4,
    0.004,
    82,
    0.5,
  );
  const suitcase = group(root, "Valise abandonnée", [-8.2, KERB, -5.4]);
  suitcase.rotation.set(0, 0.5, 0);
  box(
    suitcase,
    "Coque",
    [0.46, 0.24, 0.68],
    [0, 0.13, 0],
    material("#3c4b5c", 0.5),
  );
  box(
    suitcase,
    "Poignée",
    [0.16, 0.02, 0.12],
    [0, 0.13, 0.4],
    material("#1c1e20", 0.6),
  );
  const random = seeded(97);
  const paper = material("#cfcabb", 0.95, { side: THREE.DoubleSide });
  for (let i = 0; i < 26; i++) {
    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(0.15, 0.21).rotateX(-Math.PI / 2),
      paper,
    );
    const px = -9.6 + 11 * random();
    const on = px < ROAD.left - 0.2 || px > ROAD.right + 0.2;
    sheet.position.set(px, (on ? KERB : 0) + 0.006, 2 - 44 * random());
    sheet.rotation.y = 6 * random();
    sheet.receiveShadow = true;
    sheet.name = "Papier";
    root.add(sheet);
  }

  return {
    root,
    update(t) {
      const on = t % 0.9 < 0.45 ? 1 : 0;
      for (const bulb of blink) bulb.material.emissiveIntensity = 3.2 * on;
      glow.intensity = 1.6 * on;
    },
  };
}

/** End of an afternoon: a low sun ahead, long shadows, thin clouds. */
export function createEvening(scene) {
  const root = group(scene, "Ciel du soir");
  const random = seeded(19);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(90, 48, 24),
    new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      map: canvasTexture(2048, 1024, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h * 0.52);
        g.addColorStop(0, "#5d7690");
        g.addColorStop(0.55, "#93a0aa");
        g.addColorStop(0.82, "#d3b492");
        g.addColorStop(1, "#e7b377");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.filter = "blur(9px)";
        for (let i = 0; i < 90; i++) {
          const y = h * (0.16 + 0.33 * random());
          const low = y / (h * 0.5);
          ctx.fillStyle = `rgba(${210 + 40 * low},${196 + 10 * low},${190 - 40 * low},${0.1 + 0.16 * random()})`;
          ctx.beginPath();
          ctx.ellipse(
            w * random(),
            y,
            60 + 190 * random(),
            5 + 13 * random(),
            0,
            0,
            7,
          );
          ctx.fill();
        }
        ctx.filter = "none";
      }),
    }),
  );
  dome.name = "Ciel";
  dome.position.set(-4, 0, -28);
  root.add(dome);
  const sun = new THREE.DirectionalLight("#ffbf80", 3.4);
  sun.name = "Soleil bas";
  sun.position.set(14, 15, -74);
  sun.target.position.set(-5, 0, -18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, {
    left: -24,
    right: 24,
    top: 15,
    bottom: -15,
    near: 8,
    far: 100,
  });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  const air = new THREE.HemisphereLight("#a9bccd", "#6d5f50", 1.35);
  root.add(sun, sun.target, air);
  return { root, dome, sun, air };
}
