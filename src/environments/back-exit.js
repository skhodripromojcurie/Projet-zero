import * as THREE from "three";
import { box, canvasTexture, group, material } from "./objects.js";
import { STORE } from "./shop-plan.js";
import { EXIT, LOCKER, PASSAGE, SERVICE, YARD } from "./exit-plan.js";
import {
  asphaltTexture,
  createBike,
  createBin,
  createSack,
  createTrail,
  createVan,
  rearTexture,
} from "./back-yard.js";

const sign = (text, w, h, ground, ink, size) =>
  canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 ${size}px Arial, sans-serif`;
    text.forEach((line, i) =>
      ctx.fillText(
        line,
        w / 2,
        h / 2 + (i - (text.length - 1) / 2) * size * 1.2,
        w * 0.9,
      ),
    );
  });

/** `shop`: what createShop returned; its storeroom gets the door it lacked. */
export function createBackExit(shop) {
  const reserve = shop.getObjectByName("Réserve");
  const root = group(shop, "Dégagement");
  const s = SERVICE;
  const [zs, ze] = [s.z - s.half, s.z + s.half];

  // The plain stretch of the back wall is rebuilt around the service door.
  const wall = reserve.children.find(
    (o) =>
      o.name === "Mur" &&
      Math.abs(o.position.x - (STORE.back - 0.05)) < 0.001 &&
      Math.abs(o.position.y - STORE.height / 2) < 0.001 &&
      o.position.z > -2,
  );
  const bare = wall.material;
  const top = wall.position.z + wall.geometry.parameters.depth / 2;
  const low = wall.position.z - wall.geometry.parameters.depth / 2;
  reserve.remove(wall);
  const wallAt = (z0, z1, y0, y1) =>
    box(
      reserve,
      "Mur",
      [0.1, y1 - y0, z1 - z0],
      [STORE.back - 0.05, (y0 + y1) / 2, (z0 + z1) / 2],
      bare,
    );
  wallAt(low, zs, 0, STORE.height);
  wallAt(ze, top, 0, STORE.height);
  wallAt(zs, ze, s.height, STORE.height);

  const metal = material("#8d9294", 0.45, { metalness: 0.6 });
  const dark = material("#1e2224", 0.7);
  const frame = material("#6f6b60", 0.8);
  for (const z of [zs - 0.018, ze + 0.018])
    box(
      root,
      "Huisserie",
      [0.14, s.height, 0.035],
      [STORE.back - 0.05, s.height / 2, z],
      frame,
    );
  // Painted like the wall, hinged on his right, opens away from him.
  const pass = group(root, "Porte de service", [
    STORE.back - 0.075,
    0,
    zs + 0.005,
  ]);
  const pw = 2 * s.half - 0.01;
  box(
    pass,
    "Battant",
    [0.04, s.height - 0.015, pw],
    [0, s.height / 2, pw / 2],
    material("#98927f", 0.9),
  );
  const notice = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.1),
    material("#ffffff", 0.7, {
      map: sign(["SORTIE DE SECOURS"], 600, 200, "#4f7f62", "#dfe3d5", 58),
    }),
  );
  notice.name = "Indication";
  notice.position.set(0.0215, 1.56, pw / 2);
  notice.rotation.y = Math.PI / 2;
  pass.add(notice);
  const lever = (parent, x, y, z, out) => {
    box(parent, "Plaque", [0.006, 0.19, 0.04], [x, y, z], metal);
    const handle = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.009, 0.1, 5, 12).rotateX(Math.PI / 2),
      metal,
    );
    handle.name = "Béquille";
    handle.position.set(x + out * 0.045, y + 0.03, z - 0.05);
    handle.castShadow = true;
    parent.add(handle);
    box(
      parent,
      "Axe",
      [0.045, 0.014, 0.014],
      [x + out * 0.022, y + 0.03, z],
      metal,
    );
  };
  lever(pass, 0.022, 1.02, pw - 0.06, 1);

  /* ---- The passage ------------------------------------------------------- */
  const p = PASSAGE;
  const long = p.front - p.back;
  const wide = p.left - p.right;
  const [mx, mz] = [(p.front + p.back) / 2, (p.left + p.right) / 2];
  const grime = canvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = "#8b8a80";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#5f6a66";
    ctx.fillRect(0, h * 0.58, w, h * 0.42);
    ctx.fillStyle = "#454d4b";
    ctx.fillRect(0, h * 0.57, w, 6);
    for (let i = 0; i < 2600; i++) {
      const k = Math.sin(i * 91.7) * 43758.5;
      const a = k - Math.floor(k);
      const b = (a * 977) % 1;
      const c = (a * 389) % 1;
      ctx.fillStyle = `rgba(${c > 0.5 ? "210,208,196" : "26,24,20"},${0.03 + 0.07 * b})`;
      ctx.fillRect(a * w, b * h, 2 + 5 * c, 1 + 4 * a);
    }
    for (let i = 0; i < 14; i++) {
      ctx.strokeStyle = `rgba(28,26,22,${0.1 + 0.05 * (i % 3)})`;
      ctx.lineWidth = 1 + (i % 2);
      ctx.beginPath();
      const y = h * (0.62 + 0.025 * (i % 9));
      ctx.moveTo((i * 131) % w, y);
      ctx.lineTo(((i * 131) % w) + 60 + ((i * 47) % 130), y + (i % 5) - 2);
      ctx.stroke();
    }
  });
  const side = material("#ffffff", 0.9, { map: grime });
  box(
    root,
    "Sol du dégagement",
    [long + 0.12, 0.1, wide + 0.2],
    [mx - 0.0, -0.053, mz],
    material("#77766f", 0.9, { map: asphaltTexture(61) }),
  );
  box(
    root,
    "Plafond du dégagement",
    [long, 0.06, wide],
    [mx, p.height + 0.03, mz],
    material("#85857d", 0.95),
  );
  for (const z of [p.left + 0.05, p.right - 0.05])
    box(
      root,
      "Mur du dégagement",
      [long, p.height, 0.1],
      [mx, p.height / 2, z],
      side,
    );
  // The side of the storeroom's wall that faces the passage.
  const e = EXIT;
  const [za, zb] = [e.z - e.half, e.z + e.half];
  for (const [z0, z1, y0, y1] of [
    [p.right, za, 0, p.height],
    [zb, p.left, 0, p.height],
    [za, zb, e.height, p.height],
  ])
    box(
      root,
      "Mur de la sortie",
      [0.16, y1 - y0, z1 - z0],
      [p.back - 0.08, (y0 + y1) / 2, (z0 + z1) / 2],
      side,
    );

  /* The emergency door: steel, a bar across it, hinged on his right. */
  const exit = group(root, "Porte de secours", [p.back - 0.12, 0, za + 0.01]);
  const ew = 2 * e.half - 0.02;
  const steel = material("#5c6b70", 0.55, { metalness: 0.35 });
  box(
    exit,
    "Battant",
    [0.05, e.height - 0.02, ew],
    [0, e.height / 2, ew / 2],
    steel,
  );
  for (const y of [0.35, 1.7])
    for (const x of [-0.027, 0.027])
      box(exit, "Raidisseur", [0.004, 0.05, ew - 0.12], [x, y, ew / 2], steel);
  const push = group(exit, "Barre antipanique", [0.1, e.bar, ew / 2]);
  const rod = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.016, ew - 0.24, 6, 18).rotateX(Math.PI / 2),
    material("#a8342a", 0.4),
  );
  rod.name = "Barre";
  rod.castShadow = true;
  push.add(rod);
  for (const z of [-1, 1])
    box(
      exit,
      "Boîtier",
      [0.06, 0.13, 0.06],
      [0.05, e.bar, ew / 2 + z * (ew / 2 - 0.08)],
      dark,
    );
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.16),
    material("#ffffff", 0.75, {
      map: sign(
        ["SORTIE DE SECOURS", "POUSSER"],
        600,
        240,
        "#c9ccc2",
        "#2f5c44",
        56,
      ),
    }),
  );
  label.position.set(0.032, 1.42, ew / 2);
  label.rotation.y = Math.PI / 2;
  exit.add(label);
  // Outside: no handle at all, only a plate.
  box(
    exit,
    "Plaque extérieure",
    [0.006, 0.3, 0.1],
    [-0.029, 1.05, ew - 0.12],
    metal,
  );

  // A battery light: the only thing that still works here.
  const block = group(root, "Bloc de secours", [p.back + 0.035, 2.2, e.z]);
  box(
    block,
    "Boîtier",
    [0.06, 0.13, 0.34],
    [0, 0, 0],
    material("#c8ccc8", 0.6),
  );
  const lit = new THREE.Mesh(
    new THREE.PlaneGeometry(0.31, 0.1),
    new THREE.MeshBasicMaterial({
      map: sign(["SORTIE"], 480, 156, "#1f8a53", "#eafff0", 92),
      color: "#b4c9bc",
    }),
  );
  lit.position.x = 0.0315;
  lit.rotation.y = Math.PI / 2;
  block.add(lit);
  const safe = new THREE.PointLight("#9fe3bd", 2.1, 5, 1.3);
  safe.position.set(p.back + 0.35, 2.05, e.z);
  // What comes round the exit door, and back from the storeroom.
  const fill = new THREE.PointLight("#b9c8d2", 3.2, 6, 1.1);
  fill.position.set(p.front - 1.1, 2.05, -1.5);
  root.add(safe, fill);

  // A metal locker on his legs, and what was in it.
  const grey = material("#6b7577", 0.55, { metalness: 0.45 });
  const locker = group(root, "Vestiaire tombé", LOCKER.at);
  const [lw, lh, ld] = LOCKER.size;
  const fallen = group(locker, "Caisson");
  box(fallen, "Dos", [lw, lh, 0.012], [0, 0, 0], grey);
  for (const x of [-1, 1])
    box(fallen, "Côté", [0.012, lh, ld], [(x * lw) / 2, 0, ld / 2], grey);
  for (const y of [-1, 1])
    box(fallen, "Bout", [lw, 0.012, ld], [0, (y * lh) / 2, ld / 2], grey);
  box(
    fallen,
    "Porte du vestiaire",
    [lw - 0.02, lh - 0.03, 0.012],
    [0, 0, ld],
    grey,
  );
  for (let i = 0; i < 5; i++)
    box(
      fallen,
      "Ouïe",
      [0.24, 0.008, 0.004],
      [0, lh / 2 - 0.16 - 0.03 * i, ld + 0.008],
      dark,
    );
  // Flat on its back, across his shins, one corner up on his knees.
  fallen.rotation.set(-Math.PI / 2 + 0.1, 0, 0);
  locker.rotation.y = 0.07;

  /* ---- The yard ------------------------------------------------------------ */
  const yard = group(shop, "Cour");
  const y = YARD;
  const ground = asphaltTexture(17);
  ground.repeat.set(3, 9);
  box(
    yard,
    "Sol de la cour",
    [y.front - y.back + 3.2, 0.1, y.left - y.lane.end + 2],
    [(y.front + y.back) / 2 - 1.5, -0.07, (y.left + y.lane.end) / 2],
    material("#ffffff", 0.78, { map: ground }),
  );
  const facade = (name, x0, z0, x1, z1, height, seed, tone, columns) => {
    const length = Math.hypot(x1 - x0, z1 - z0);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(length, height),
      material("#ffffff", 0.95, {
        map: rearTexture(seed, tone, Math.round(height / 3), columns),
      }),
    );
    mesh.name = name;
    mesh.position.set((x0 + x1) / 2, height / 2 - 0.02, (z0 + z1) / 2);
    mesh.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    mesh.receiveShadow = true;
    yard.add(mesh);
    return mesh;
  };
  const l = y.lane;
  // The shop's own back wall, in three parts around the door.
  const own = material("#ffffff", 0.95, {
    map: rearTexture(41, "#7f7c73", 3, 3),
  });
  for (const [z0, z1, y0, y1] of [
    [y.right, za, 0, 9],
    [zb, y.left, 0, 9],
    [za, zb, e.height, 9],
  ])
    box(
      yard,
      "Mur arrière",
      [0.04, y1 - y0, z1 - z0],
      [y.front - 0.02, (y0 + y1) / 2, (z0 + z1) / 2],
      y0 ? material("#7f7c73", 0.95) : own,
    );
  facade(
    "Mur de cour",
    y.front,
    y.left,
    y.back,
    y.left,
    9,
    43,
    "#8a867a",
    3,
  ).rotation.y = Math.PI;
  facade(
    "Mur de cour",
    y.back,
    y.left,
    y.back,
    l.end,
    12,
    47,
    "#77777a",
    8,
  ).rotation.y = Math.PI / 2;
  facade(
    "Mur de cour",
    y.front,
    y.right,
    l.to,
    y.right,
    9,
    53,
    "#8d8677",
    2,
  ).rotation.y = 0;
  facade(
    "Mur de ruelle",
    l.to,
    y.right,
    l.to,
    l.end,
    9,
    59,
    "#7c776c",
    6,
  ).rotation.y = -Math.PI / 2;
  facade(
    "Fond de ruelle",
    l.from,
    l.end,
    l.to,
    l.end,
    9,
    67,
    "#6d7378",
    1,
  ).rotation.y = 0;
  const pipe = (x, z) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 8.5, 14),
      material("#8f928e", 0.6),
    );
    mesh.name = "Descente d’eau";
    mesh.position.set(x, 4.25, z);
    mesh.castShadow = true;
    yard.add(mesh);
  };
  pipe(y.back + 0.07, -2.9);
  pipe(y.front - 0.1, 1.2);
  pipe(l.to - 0.07, -7.4);
  box(
    yard,
    "Regard d’égout",
    [0.5, 0.012, 0.5],
    [-30.2, -0.016, -1.6],
    material("#3c3f41", 0.5, { metalness: 0.5 }),
  );
  createBin(yard, [-32.75, -0.02, -0.5], Math.PI / 2, "#b08f2b");
  createBin(yard, [-32.72, -0.02, 0.3], Math.PI / 2 + 0.1, "#3f5f48", {
    lid: 0.5,
  });
  createBin(yard, [-31.3, 0.27, 1.45], 2.5, "#3f5f48", {
    tip: Math.PI / 2 - 0.02,
    lid: 1.5,
  });
  for (const [at, size, seed] of [
    [[-32.55, -0.02, 1.15], 0.34, 3],
    [[-32.0, -0.02, 1.7], 0.28, 4],
    [[-30.55, -0.02, 1.9], 0.25, 9],
  ])
    createSack(yard, at, size, seed);
  createBike(yard, [-31.1, -0.02, -2.75], 0.7, "#2f5d78");
  createVan(yard, [-31.95, -0.02, -10.6], 0.1);
  createTrail(
    yard,
    [
      [-29.6, -1.2],
      [-30.3, -2.6],
      [-31.0, -4.2],
      [-31.2, -7.0],
    ],
    0.34,
    -0.012,
    77,
  );
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(44, 32, 16),
    new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      fog: false,
      map: canvasTexture(64, 512, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#8498a8");
        g.addColorStop(0.45, "#a3b0b8");
        g.addColorStop(1, "#aeb2b0");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }),
    }),
  );
  sky.name = "Ciel de la cour";
  sky.position.set(-31, 0, -5);
  yard.add(sky);
  const day = new THREE.DirectionalLight("#cfdbe6", 1.9);
  day.position.set(-26, 16, -14);
  day.target.position.set(-31, 0, -3);
  day.castShadow = true;
  day.shadow.mapSize.set(2048, 2048);
  Object.assign(day.shadow.camera, {
    left: -11,
    right: 11,
    top: 12,
    bottom: -12,
    near: 1,
    far: 40,
  });
  day.shadow.bias = -0.0008;
  day.shadow.normalBias = 0.02;
  const air = new THREE.HemisphereLight("#b3c6d6", "#56544e", 1.25);
  yard.add(day, day.target, air);

  return { root, yard, pass, exit, push, lights: { safe, fill, day, air } };
}
