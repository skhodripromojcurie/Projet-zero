import * as THREE from "three";
import { box, group, material, canvasTexture } from "./objects.js";
import { seeded } from "../characters/adam-parts.js";
import {
  END,
  FLOOR,
  LANDING,
  RISE,
  RISERS,
  TREAD,
  TURN,
  WELL,
} from "./stairs-plan.js";

// The landing outside Adam's front door and the concrete stairwell, one module
// per storey. People were living here ten minutes ago: nothing is ruined.
const { left, right, front, back } = LANDING;
const CEILING = 2.5;

function plasterTexture() {
  const random = seeded(311);
  const texture = canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#b9ab92";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = random();
      ctx.fillStyle = `rgba(${v > 0.5 ? "235,225,205" : "70,58,42"},${0.03 + 0.05 * random()})`;
      ctx.fillRect(
        random() * w,
        random() * h,
        1 + random() * 3,
        1 + random() * 3,
      );
    }
    // Years of shoulders and shopping bags.
    for (let i = 0; i < 46; i++) {
      const x = random() * w;
      const y = h * (0.45 + 0.4 * random());
      const r = 30 + random() * 130;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(66,54,40,${0.05 + 0.1 * random()})`);
      g.addColorStop(1, "rgba(66,54,40,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 26; i++) {
      ctx.strokeStyle = `rgba(48,40,32,${0.12 + 0.2 * random()})`;
      ctx.lineWidth = 1 + random() * 2;
      const x = random() * w;
      const y = h * (0.55 + 0.35 * random());
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 20 + random() * 110, y + (random() - 0.5) * 16);
      ctx.stroke();
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function graniteTexture() {
  const random = seeded(97);
  const texture = canvasTexture(1024, 1024, (ctx, w, h) => {
    const n = 4;
    const s = w / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const v = 116 + random() * 14;
        ctx.fillStyle = `rgb(${v},${v - 5},${v - 14})`;
        ctx.fillRect(i * s, j * s, s, s);
      }
    const chips = ["#d8d0c0", "#3a3632", "#7b5d49", "#94908a", "#54504c"];
    for (let i = 0; i < 14000; i++) {
      ctx.globalAlpha = 0.35 + 0.5 * random();
      ctx.fillStyle = chips[Math.floor(random() * chips.length)];
      const r = 1 + random() * 3.4;
      ctx.fillRect(random() * w, random() * h, r, r * (0.6 + random()));
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#4e4a44";
    for (let i = 0; i <= n; i++) {
      ctx.fillRect(i * s - 2, 0, 4, h);
      ctx.fillRect(0, i * s - 2, w, 4);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function concreteTexture() {
  const random = seeded(41);
  const texture = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#8d8b85";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7000; i++) {
      const v = random() > 0.5 ? 200 : 40;
      ctx.fillStyle = `rgba(${v},${v},${v},${0.04 + random() * 0.09})`;
      const r = 1 + random() * 4;
      ctx.fillRect(random() * w, random() * h, r, r);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function plateTexture(text, { back: ground, ink, size = 90 }) {
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ink;
    ctx.font = `600 ${size}px Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, h / 2 + 4);
  });
}

/** Repeats a texture by the metre whatever the size of the box. */
function tiled(texture, x, y) {
  const copy = texture.clone();
  copy.repeat.set(x, y);
  copy.needsUpdate = true;
  return copy;
}

function flatDoor(parent, { number, at, turn, colour, brass, mat }) {
  const root = group(parent, `Porte ${number}`, at);
  root.rotation.y = turn; // Built facing -z, hinges on its left.
  const wood = material(colour, 0.5);
  const trim = material("#6d6152", 0.7);
  for (const sx of [-1, 1])
    box(root, "Huisserie", [0.07, 2.14, 0.08], [sx * 0.485, 1.07, -0.02], trim);
  box(root, "Huisserie haute", [1.04, 0.07, 0.08], [0, 2.115, -0.02], trim);
  const hinge = group(root, "Battant", [0.445, 0, 0]);
  box(hinge, "Porte", [0.89, 2.08, 0.05], [-0.445, 1.04, 0], wood);
  for (const [y, h] of [
    [0.55, 0.74],
    [1.52, 0.86],
  ]) {
    // A raised moulding around a plain panel: it catches the ceiling light.
    for (const s of [-1, 1]) {
      box(
        hinge,
        "Moulure",
        [0.032, h, 0.022],
        [-0.445 + s * 0.31, y, -0.034],
        wood,
      );
      box(
        hinge,
        "Moulure",
        [0.652, 0.032, 0.022],
        [-0.445, y + s * (h / 2), -0.034],
        wood,
      );
    }
    box(hinge, "Panneau", [0.52, h - 0.1, 0.01], [-0.445, y, -0.027], wood);
  }
  const plate = new THREE.MeshStandardMaterial({
    map: plateTexture(number, { back: "#a78c55", ink: "#231b10" }),
    roughness: 0.4,
    metalness: 0.35,
  });
  const sign = box(
    hinge,
    "Numéro",
    [0.09, 0.045, 0.006],
    [-0.445, 1.66, -0.038],
    brass,
  );
  sign.material = [brass, brass, brass, brass, brass, plate];
  const eye = new THREE.Mesh(
    new THREE.CylinderGeometry(0.013, 0.013, 0.02, 20).rotateX(Math.PI / 2),
    brass,
  );
  eye.position.set(-0.445, 1.52, -0.035);
  hinge.add(eye);
  box(hinge, "Plaque", [0.045, 0.2, 0.01], [-0.82, 1.03, -0.03], brass);
  const lever = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.011, 0.1, 6, 14).rotateZ(Math.PI / 2),
    brass,
  );
  lever.position.set(-0.77, 1.07, -0.075);
  hinge.add(lever);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.009, 0.05, 12).rotateX(Math.PI / 2),
    brass,
  );
  stem.position.set(-0.82, 1.07, -0.05);
  hinge.add(stem);
  const bell = box(
    root,
    "Sonnette",
    [0.05, 0.08, 0.018],
    [-0.62, 1.2, -0.015],
    material("#d8d4c8", 0.5),
  );
  bell.castShadow = false;
  if (mat) {
    const rug = box(
      root,
      "Paillasson",
      [0.66, 0.016, 0.4],
      [0.0, 0.01, -0.36],
      material(mat, 1),
    );
    rug.rotation.y = 0.05;
  }
  return hinge;
}

/** Wire shopping trolley, 0.55 × 0.9 × 0.98 m, rolling along +x. */
export function createCart(parent) {
  const cart = group(parent, "Chariot de courses");
  const wire = material("#a9adb0", 0.32, { metalness: 0.85 });
  const bars = [];
  const bar = (a, b, r = 0.0028) => bars.push([a, b, r]);
  // Basket: wider and higher at the handle, as they all are.
  const at = (u, v, side) => {
    const x = -0.36 + 0.8 * u;
    const wide = 0.27 - 0.06 * u - 0.03 * (1 - v);
    return [x, 0.46 + 0.05 * u + v * (0.5 - 0.12 * u), side * wide];
  };
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 12; i++) bar(at(i / 12, 0, side), at(i / 12, 1, side));
    for (let j = 0; j <= 5; j++)
      bar(at(0, j / 5, side), at(1, j / 5, side), j % 5 ? 0.0028 : 0.006);
  }
  for (const u of [0, 1]) {
    for (let j = 0; j <= 5; j++)
      bar(at(u, j / 5, -1), at(u, j / 5, 1), j % 5 ? 0.0028 : 0.006);
    for (let k = 1; k < 8; k++) {
      const s = -1 + k / 4;
      bar(
        [at(u, 0, 1)[0], at(u, 0, 1)[1], at(u, 0, 1)[2] * s],
        [at(u, 1, 1)[0], at(u, 1, 1)[1], at(u, 1, 1)[2] * s],
      );
    }
  }
  for (let i = 1; i < 12; i++) bar(at(i / 12, 0, -1), at(i / 12, 0, 1));
  for (const side of [-1, 1]) {
    bar([-0.4, 0.13, side * 0.24], [0.42, 0.13, side * 0.17], 0.011);
    bar([-0.4, 0.13, side * 0.24], [-0.36, 0.5, side * 0.24], 0.011);
    bar([-0.36, 0.5, side * 0.25], [-0.46, 1.0, side * 0.26], 0.009);
    bar([-0.1, 0.13, side * 0.21], [0.1, 0.48, side * 0.21], 0.009);
  }
  const tube = new THREE.CylinderGeometry(1, 1, 1, 6);
  const mesh = new THREE.InstancedMesh(tube, wire, bars.length);
  const m = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  bars.forEach(([a, b, r], i) => {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const line = to.clone().sub(from);
    m.compose(
      from.add(to).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(up, line.clone().normalize()),
      new THREE.Vector3(r, line.length(), r),
    );
    mesh.setMatrixAt(i, m);
  });
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  cart.add(mesh);
  const grip = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.014, 0.5, 6, 14).rotateX(Math.PI / 2),
    material("#8f2a1f", 0.55),
  );
  grip.name = "Barre du chariot";
  grip.position.set(-0.46, 1.0, 0);
  grip.castShadow = true;
  cart.add(grip);
  const rubber = material("#1c1c1c", 0.8);
  const wheels = [
    [-0.36, 0.22],
    [-0.36, -0.22],
    [0.36, 0.16],
    [0.36, -0.16],
  ].map(([x, z]) => {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.026, 20).rotateX(Math.PI / 2),
      rubber,
    );
    wheel.position.set(x, 0.06, z);
    wheel.castShadow = true;
    cart.add(wheel);
    box(cart, "Fourche", [0.02, 0.09, 0.036], [x, 0.1, z], wire);
    return wheel;
  });
  // A net of potatoes and a carton left in it.
  const parcel = group(cart, "Contenu");
  box(
    parcel,
    "Carton",
    [0.26, 0.2, 0.24],
    [-0.16, 0.6, 0.02],
    material("#8a6d4a", 0.95),
  );
  return { root: cart, wheels, parcel };
}

/** One storey: landing slab, the flight down from it, the flight up. */
function storey(parent, level, look) {
  const root = group(parent, `Étage ${level}`, [0, level * FLOOR, 0]);
  const wide = left - right;
  const deep = back - front;
  const midX = (left + right) / 2;
  const midZ = (front + back) / 2;
  box(
    root,
    "Dalle du palier",
    [wide, 0.2, deep],
    [midX, -0.1, midZ],
    look.floor(wide, deep),
  );
  box(
    root,
    "Plafond du palier",
    [wide, 0.1, deep],
    [midX, CEILING + 0.05, midZ],
    look.ceiling,
  );
  const lane = back - WELL;
  // Flights and half-landings, in one body so that no light leaks between.
  for (const [dir, z] of [
    [-1, WELL - lane / 2],
    [1, WELL + lane / 2],
  ]) {
    for (let i = 0; i < RISERS - 1; i++) {
      const top = dir * (i + 1) * RISE;
      box(
        root,
        "Marche",
        [TREAD + 0.03, 0.17, lane - 0.05],
        [
          left + (i + 0.5) * TREAD + (dir < 0 ? -0.015 : -0.015),
          top - 0.085,
          z,
        ],
        look.step,
      );
      box(
        root,
        "Nez de marche",
        [0.035, 0.012, lane - 0.05],
        [
          left + (dir < 0 ? i + 1 : i) * TREAD + (dir < 0 ? -0.02 : 0),
          top + 0.002,
          z,
        ],
        look.nosing,
      );
    }
    // Underside of the flight.
    const run = (RISERS - 1) * TREAD;
    const under = box(
      root,
      "Paillasse",
      [Math.hypot(run, FLOOR / 2) + 0.1, 0.1, lane - 0.05],
      [left + run / 2, dir * (FLOOR / 4) - 0.17 + (dir < 0 ? 0 : 0.05), z],
      look.under,
    );
    under.rotation.z = dir * Math.atan2(FLOOR / 2, run + TREAD);
  }
  box(
    root,
    "Demi-palier",
    [END - TURN, 0.18, deep],
    [(TURN + END) / 2, -FLOOR / 2 - 0.09, midZ],
    look.floor(END - TURN, deep),
  );

  // Handrail: one bar per flight, balusters between, on both sides of the well.
  const posts = [];
  const rail = (a, b, r) => posts.push([a, b, r]);
  const run = (RISERS - 1) * TREAD;
  for (const [dir, z] of [
    [-1, WELL - 0.045],
    [1, WELL + 0.045],
  ]) {
    const h = (x) => dir * (FLOOR / 2) * ((x - left + 0.05) / (run + 0.1));
    rail(
      [left - 0.05, h(left - 0.05) + 0.95, z],
      [TURN + 0.05, h(TURN + 0.05) + 0.95, z],
      0.021,
    );
    rail(
      [left - 0.05, h(left - 0.05) + 0.16, z],
      [TURN + 0.05, h(TURN + 0.05) + 0.16, z],
      0.009,
    );
    for (let i = 0; i <= 16; i++) {
      const x = left - 0.05 + ((run + 0.1) * i) / 16;
      rail([x, h(x) + 0.16, z], [x, h(x) + 0.95, z], i % 16 ? 0.0065 : 0.019);
    }
    rail([left - 0.05, -0.02, z], [left - 0.05, 0.95, z], 0.021);
  }
  rail(
    [left - 0.05, 0.95, WELL - 0.045],
    [left - 0.05, 0.95, WELL + 0.045],
    0.021,
  );
  rail(
    [TURN + 0.05, -FLOOR / 2 + 0.95, WELL - 0.045],
    [TURN + 0.05, -FLOOR / 2 + 0.95, WELL + 0.045],
    0.021,
  );
  const m = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  const mesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1, 1, 1, 10),
    look.rail,
    posts.length,
  );
  posts.forEach(([a, b, r], i) => {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const line = to.clone().sub(from);
    m.compose(
      from.add(to).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(up, line.clone().normalize()),
      new THREE.Vector3(r, line.length(), r),
    );
    mesh.setMatrixAt(i, m);
  });
  mesh.name = "Rambarde";
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  root.add(mesh);
  return root;
}

/** Somebody was dragged across the landing, and up. Nobody says who. */
function createTraces(parent) {
  const random = seeded(733);
  const dried = (map) =>
    new THREE.MeshStandardMaterial({
      map,
      transparent: true,
      depthWrite: false,
      roughness: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
  const drag = canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const y = h * (0.5 + 0.3 * (random() + random() - 1));
      const x = w * random() * 0.5;
      const long = w * (0.1 + 0.45 * random());
      const g = ctx.createLinearGradient(x, 0, x + long, 0);
      const a = 0.1 + 0.28 * random();
      g.addColorStop(0, "rgba(120,14,11,0)");
      g.addColorStop(0.2, `rgba(120,14,11,${a})`);
      g.addColorStop(1, "rgba(84,9,8,0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 2 + random() * 11;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + long / 2,
        y + 26 * (random() - 0.5),
        x + long,
        y + 20 * (random() - 0.5),
      );
      ctx.stroke();
    }
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.62), dried(drag));
  floor.name = "Traînée";
  floor.rotation.set(-Math.PI / 2, 0, -0.12);
  floor.position.set(1.55, 0.004, 9.12);
  // Four fingers and a palm, then the wall all the way to the stairs.
  const hand = canvasTexture(1024, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";
    for (let k = 0; k < 5; k++) {
      const y = h * (0.3 + 0.085 * k);
      for (let i = 0; i < 26; i++) {
        const x = 70 + 12 * Math.abs(k - 1.5) + random() * w * 0.4;
        const long = w * (0.08 + 0.4 * random());
        const g = ctx.createLinearGradient(x, 0, x + long, 0);
        g.addColorStop(0, `rgba(128,15,12,${0.12 + 0.3 * random()})`);
        g.addColorStop(1, "rgba(90,9,8,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 2 + random() * (k === 4 ? 26 : 13);
        ctx.beginPath();
        ctx.moveTo(x, y + 12 * (random() - 0.5));
        ctx.lineTo(x + long, y + 26 * (random() - 0.5) - long * 0.12);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 7; i++) {
      const x = 90 + random() * w * 0.35;
      ctx.strokeStyle = "rgba(96,10,9,0.55)";
      ctx.lineWidth = 2 + random() * 3;
      ctx.beginPath();
      ctx.moveTo(x, h * 0.55);
      ctx.lineTo(x + 2, h * (0.68 + 0.28 * random()));
      ctx.stroke();
    }
  });
  const smear = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.62), dried(hand));
  smear.name = "Main sur le mur";
  // On the far wall, from the door towards the stairs up.
  smear.rotation.y = Math.PI;
  smear.scale.x = -1;
  smear.material.side = THREE.DoubleSide;
  smear.position.set(2.45, 1.28, LANDING.back - 0.012);
  for (const mark of [floor, smear]) {
    mark.receiveShadow = true;
    parent.add(mark);
  }
}

/**
 * `street`: the stairwell goes on down to the ground-floor hall, whose end wall
 * is left open for the way out (see entrance.js).
 */
export function createLanding(scene, { from = -1, to = 1, street } = {}) {
  const root = group(scene, "Cage d’escalier");
  const plaster = plasterTexture();
  const granite = graniteTexture();
  const concrete = concreteTexture();
  const wall = (w, h) =>
    material("#cfc8bd", 0.92, { map: tiled(plaster, w / 2.6, h / 2.6) });
  const trim = material("#6b5c49", 0.7);
  const brass = material("#a58a55", 0.35, { metalness: 0.75 });
  const look = {
    floor: (w, d) =>
      material("#ffffff", 0.42, { map: tiled(granite, w / 1.6, d / 1.6) }),
    ceiling: material("#b5aea0", 0.95),
    step: material("#ffffff", 0.8, { map: tiled(concrete, 1, 1) }),
    under: material("#a29a8a", 0.95),
    nosing: material("#3a3733", 0.7),
    rail: material("#2f3c3e", 0.45, { metalness: 0.5 }),
  };
  for (let level = from; level <= to; level++) storey(root, level, look);

  const low = from * FLOOR - FLOOR / 2;
  const high = (to + 1) * FLOOR;
  const tall = high - low;
  const centreY = (high + low) / 2;
  const wide = END - right;
  // Long walls. Adam's side is pierced by his own front door, at level 0.
  const doorX = 0.98;
  const half = 0.46;
  box(
    root,
    "Mur des logements",
    [doorX - half - right, tall, 0.012],
    [(right + doorX - half) / 2, centreY, front + 0.004],
    wall(doorX - half - right, tall),
  );
  box(
    root,
    "Mur de l’escalier",
    [END - doorX - half, tall, 0.012],
    [(END + doorX + half) / 2, centreY, front + 0.004],
    wall(END - doorX - half, tall),
  );
  for (const [a, b] of [
    [low, 0],
    [2.1, high],
  ])
    box(
      root,
      "Mur au-dessus",
      [2 * half, b - a, 0.012],
      [doorX, (a + b) / 2, front + 0.004],
      wall(2 * half, b - a),
    );
  // Pierced by the neighbour's door, just opposite.
  for (const [x0, x1, y0, y1] of [
    [right, doorX - half, low, high],
    [doorX + half, END, low, high],
    [doorX - half, doorX + half, low, 0],
    [doorX - half, doorX + half, 2.1, high],
  ])
    box(
      root,
      "Mur d’en face",
      [x1 - x0, y1 - y0, 0.12],
      [(x0 + x1) / 2, (y0 + y1) / 2, back + 0.06],
      wall(x1 - x0, y1 - y0),
    );
  box(
    root,
    "Seuil",
    [2 * half, 0.03, 0.2],
    [doorX, -0.012, front - 0.05],
    trim,
  );
  const foot = street ? from * FLOOR + CEILING : low;
  box(
    root,
    "Mur du fond",
    [0.12, high - foot, back - front],
    [right - 0.06, (high + foot) / 2, (front + back) / 2],
    wall(back - front, high - foot),
  );

  // End wall: a window at each half-landing, the only daylight there is.
  const pane = { w: 0.94, h: 1.15, y: 0.95 };
  const midZ = (front + back) / 2;
  // Wired, frosted panes: the building behind is only a darker shape in them.
  const frosted = canvasTexture(256, 320, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#ffffff");
    sky.addColorStop(0.55, "#dfe6ea");
    sky.addColorStop(1, "#a9b4ba");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.filter = "blur(9px)";
    ctx.fillStyle = "rgba(70,86,98,0.55)";
    ctx.fillRect(-20, h * 0.5, w * 0.62, h);
    ctx.fillRect(w * 0.52, h * 0.66, w, h);
    ctx.fillStyle = "rgba(48,60,70,0.4)";
    for (const [x, y] of [
      [0.08, 0.58],
      [0.34, 0.58],
      [0.08, 0.8],
      [0.34, 0.8],
      [0.7, 0.78],
    ])
      ctx.fillRect(w * x, h * y, w * 0.13, h * 0.13);
    // Years of dust in the corners.
    ctx.strokeStyle = "rgba(60,62,56,0.6)";
    ctx.lineWidth = 26;
    ctx.strokeRect(0, 0, w / 2, h);
    ctx.strokeRect(w / 2, 0, w / 2, h);
    ctx.filter = "none";
    ctx.strokeStyle = "rgba(70,82,90,0.28)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 256; i += 11) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.moveTo(0, i * 1.25);
      ctx.lineTo(w, i * 1.25);
      ctx.stroke();
    }
  });
  const glow = new THREE.MeshBasicMaterial({
    color: "#7c9dbd",
    map: frosted,
    fog: false,
  });
  const deep = back - front;
  const sideW = (deep - pane.w) / 2;
  for (const s of [-1, 1])
    box(
      root,
      "Mur de la fenêtre",
      [0.16, tall, sideW],
      [END + 0.08, centreY, midZ + s * (pane.w + sideW) * 0.5],
      wall(sideW, tall),
    );
  for (let level = from; level <= to + 1; level++) {
    const base = level * FLOOR - FLOOR / 2;
    box(
      root,
      "Allège",
      [0.16, pane.y, pane.w],
      [END + 0.08, base + pane.y / 2, midZ],
      wall(pane.w, pane.y),
    );
    const top = base + pane.y + pane.h;
    box(
      root,
      "Imposte",
      [0.16, FLOOR - pane.y - pane.h, pane.w],
      [END + 0.08, (top + base + FLOOR) / 2, midZ],
      wall(pane.w, 0.7),
    );
    const sky = box(
      root,
      "Jour de la cage",
      [0.01, pane.h, pane.w],
      [END + 0.13, base + pane.y + pane.h / 2, midZ],
      glow,
    );
    sky.castShadow = false;
    box(
      root,
      "Appui",
      [0.24, 0.035, pane.w + 0.1],
      [END - 0.02, base + pane.y, midZ],
      trim,
    );
    for (const z of [-pane.w / 2, 0, pane.w / 2])
      box(
        root,
        "Montant",
        [0.05, pane.h, 0.045],
        [END + 0.1, base + pane.y + pane.h / 2, midZ + z],
        trim,
      );
    for (const y of [0.02, pane.h - 0.02])
      box(
        root,
        "Traverse",
        [0.05, 0.045, pane.w],
        [END + 0.1, base + pane.y + y, midZ],
        trim,
      );
  }
  // Skirting on the landing.
  for (const [x0, x1] of [
    [right, doorX - half - 0.06],
    [doorX + half + 0.06, left],
  ])
    box(
      root,
      "Plinthe",
      [x1 - x0, 0.09, 0.016],
      [(x0 + x1) / 2, 0.045, front + 0.016],
      trim,
    );
  box(root, "Plinthe", [0.016, 0.09, deep], [right + 0.008, 0.045, midZ], trim);
  box(
    root,
    "Plinthe",
    [doorX - 0.52 - right, 0.09, 0.016],
    [(right + doorX - 0.52) / 2, 0.045, back - 0.008],
    trim,
  );
  box(
    root,
    "Plinthe",
    [left - doorX - 0.52, 0.09, 0.016],
    [(left + doorX + 0.52) / 2, 0.045, back - 0.008],
    trim,
  );
  // Frame of Adam's own door, seen from outside.
  for (const sx of [-1, 1])
    box(
      root,
      "Huisserie",
      [0.07, 2.14, 0.03],
      [doorX + sx * (half + 0.03), 1.07, front + 0.018],
      trim,
    );
  box(
    root,
    "Huisserie",
    [2 * half + 0.13, 0.07, 0.03],
    [doorX, 2.12, front + 0.018],
    trim,
  );
  box(
    root,
    "Sonnette",
    [0.05, 0.08, 0.018],
    [doorX - half - 0.17, 1.2, front + 0.018],
    material("#d8d4c8", 0.5),
  );
  // Storey number, painted by the stairs.
  const figure = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.21),
    new THREE.MeshStandardMaterial({
      map: plateTexture("2ᵉ", { back: "#b9ab92", ink: "#5b4a38", size: 104 }),
      roughness: 0.95,
    }),
  );
  figure.position.set(right + 0.004, 1.75, 8.95);
  figure.rotation.y = Math.PI / 2;
  root.add(figure);

  const doors = {
    neighbour: flatDoor(root, {
      number: "23",
      at: [doorX, 0, back - 0.03],
      turn: 0,
      colour: "#5b3c2b",
      brass,
      mat: "#54503f",
    }),
    end: flatDoor(root, {
      number: "24",
      at: [right + 0.03, 0, 8.25],
      turn: -Math.PI / 2,
      colour: "#5b3c2b",
      brass,
      mat: "#3d3a4a",
    }),
  };
  if (street)
    for (const [number, at, turn] of [
      ["13", [doorX, -FLOOR, back - 0.03], 0],
      ["11", [doorX, -FLOOR, front + 0.04], Math.PI],
    ])
      flatDoor(root, { number, at, turn, colour: "#5b3c2b", brass });
  // What shows of the neighbour's flat when he opens: a dark entrance.
  const inside = group(root, "Entrée du voisin", [doorX, 0, back + 0.05]);
  box(inside, "Fond", [1.0, 2.2, 0.02], [0, 1.1, 0.9], material("#2b2a28", 1));
  for (const s of [-1, 1])
    box(
      inside,
      "Côté",
      [0.02, 2.2, 0.9],
      [s * 0.46, 1.1, 0.45],
      material("#4a463e", 1),
    );

  // Life interrupted: post on the floor, shoes by a mat, a scarf, an umbrella.
  const random = seeded(5);
  const papers = ["#d9d5c8", "#cfd6dc", "#e3dcc4", "#c9b79a"];
  for (let i = 0; i < 9; i++) {
    const letter = box(
      root,
      "Courrier",
      [0.115 + 0.06 * random(), 0.003, 0.22],
      [-0.25 + 1.5 * random(), 0.004 + i * 0.0006, 8.95 + 0.55 * random()],
      material(papers[i % 4], 0.8),
    );
    letter.rotation.y = random() * 3;
  }
  const leather = [material("#2c2623", 0.6), material("#7b7d80", 0.8)];
  for (const [x, z, turn, k] of [
    [0.3, 9.42, 0.15, 0],
    [0.17, 9.36, 0.6, 0],
    [-1.02, 7.75, 1.9, 1],
    [-0.75, 8.02, 3.6, 1],
  ]) {
    const shoe = group(root, "Chaussure abandonnée", [x, 0, z]);
    shoe.rotation.y = turn;
    const sole = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.045, 0.16, 6, 14).rotateX(Math.PI / 2),
      leather[k],
    );
    sole.scale.y = 0.55;
    sole.position.y = 0.028;
    const top = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 16, 12),
      leather[k],
    );
    top.scale.set(0.85, 0.95, 1.35);
    top.position.set(0, 0.055, -0.05);
    for (const part of [sole, top]) {
      part.castShadow = true;
      shoe.add(part);
    }
  }
  const cart = createCart(root);

  /* Light: the mains are down. Emergency block, and the grey of the morning. */
  const block = group(root, "Bloc de secours", [doorX, 2.3, back - 0.035]);
  box(block, "Boîtier", [0.3, 0.13, 0.05], [0, 0, 0], material("#d5d8d2", 0.5));
  const sign = new THREE.MeshBasicMaterial({
    map: plateTexture("SORTIE", { back: "#1d7a48", ink: "#eafff0", size: 52 }),
    fog: false,
  });
  // The way out is by the stairs: that is where the sign hangs.
  const way = group(root, "Panneau de sortie", [2.42, 2.36, 8.03]);
  way.rotation.y = -Math.PI / 2;
  box(way, "Caisson", [0.32, 0.14, 0.03], [0, 0, 0], material("#cfd3cc", 0.6));
  for (const s of [-1, 1])
    box(way, "Tige", [0.008, 0.36, 0.008], [s * 0.12, 0.25, 0], brass);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.105), sign);
  plate.position.z = 0.017;
  way.add(plate);
  const glass = new THREE.MeshBasicMaterial({ fog: false });
  const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.09), glass);
  lens.rotation.y = Math.PI;
  lens.position.z = -0.027;
  block.add(lens);
  const emergency = new THREE.SpotLight("#cfeedd", 8.5, 9, 1.25, 0.9, 1.25);
  emergency.position.set(doorX, 2.24, back - 0.12);
  emergency.target.position.set(1.7, 0, 8.1);
  emergency.castShadow = true;
  emergency.shadow.camera.near = 0.2;
  emergency.shadow.bias = -0.0008;
  root.add(emergency, emergency.target);
  const bounce = new THREE.PointLight("#b9cbc4", 0.75, 6, 1.4);
  bounce.position.set(0.4, 2.2, 8.5);
  root.add(bounce);
  const dawn = [];
  for (const [level, power] of [
    [0, 15],
    [1, 17],
    ...(street ? [[-1, 15]] : []),
  ]) {
    const y = level * FLOOR - FLOOR / 2 + pane.y + 0.75;
    const light = new THREE.SpotLight("#8fb4e0", power, 12, 0.95, 0.9, 1.25);
    light.position.set(END + 0.02, y + 0.25, midZ);
    light.target.position.set(TURN - 1.6, y - 1.5, midZ - 0.1);
    light.castShadow = level === 0;
    light.shadow.camera.near = 0.15;
    light.shadow.bias = -0.0008;
    root.add(light, light.target);
    const fill = new THREE.PointLight("#8fabc9", power * 0.12, 6, 1.3);
    fill.position.set(TURN + 0.35, y + 0.1, midZ);
    root.add(fill);
    dawn.push(light, fill);
  }
  // Reflected by the pale wall opposite the stairs: hands and faces only.
  const turn = new THREE.PointLight("#a9bccb", 0.8, 2.8, 1.1);
  turn.position.set(3.6, 2.6, 9.15);
  root.add(turn);
  dawn.push(turn);
  const walls = { wall, floor: look.floor, ceiling: look.ceiling, trim, brass };
  createTraces(root);

  const full = [emergency, bounce, ...dawn].map(({ intensity }) => intensity);
  /** The block and the morning, 0–1 each: what is left of them that day. */
  const dim = (lamp, day) => {
    emergency.intensity = full[0] * 0.62 * lamp;
    bounce.intensity = full[1] * 0.28 * lamp;
    dawn.forEach((light, i) => {
      const kept = light.isSpotLight ? 0.6 : 0.3;
      light.intensity = full[i + 2] * kept * day;
    });
    sign.color.setScalar(0.06 + 0.5 * lamp);
    glass.color.set("#dcefe2").multiplyScalar(0.05 + 0.6 * lamp);
  };
  return { root, doors, cart, walls, dim, inside };
}
