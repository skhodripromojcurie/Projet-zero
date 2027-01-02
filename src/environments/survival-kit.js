import * as THREE from "three";
import { box, canvasTexture, group, material } from "./objects.js";

// The small things he leaves with. Each one's origin is where a hand closes on
// it; they all lie along x, their top towards +y. Reused by later episodes.
const cylinder = (parent, name, radius, length, x, look, end = radius) => {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(end, radius, length, 22).rotateZ(-Math.PI / 2),
    look,
  );
  mesh.name = name;
  mesh.position.x = x;
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
};

export const KIT = { width: 0.2, depth: 0.14, base: 0.045, lid: 0.02 };
/** A worn first-aid box, used before him. `open`: 0–1. */
export function createFirstAid(parent) {
  const root = group(parent, "Trousse de premiers secours");
  const { width, depth, base, lid } = KIT;
  const green = material("#3f6b4e", 0.55);
  const inside = material("#c9cdc6", 0.8);
  const wall = 0.004;
  box(root, "Fond", [width, wall, depth], [0, wall / 2, 0], green);
  for (const s of [-1, 1]) {
    box(
      root,
      "Côté",
      [wall, base, depth],
      [s * (width / 2 - wall / 2), base / 2, 0],
      green,
    );
    box(
      root,
      "Long côté",
      [width, base, wall],
      [0, base / 2, s * (depth / 2 - wall / 2)],
      green,
    );
  }
  box(
    root,
    "Doublure",
    [width - 0.01, 0.002, depth - 0.01],
    [0, wall + 0.002, 0],
    inside,
  );
  // Five compartments, two of them empty.
  for (const x of [-0.035, 0.035])
    box(
      root,
      "Cloison",
      [0.0025, base * 0.75, depth - 0.01],
      [x, base * 0.4, 0],
      inside,
    );
  box(
    root,
    "Cloison",
    [0.062, base * 0.75, 0.0025],
    [-0.066, base * 0.4, 0],
    inside,
  );
  const gauze = material("#e4e2d8", 0.98);
  for (let i = 0; i < 3; i++)
    box(
      root,
      "Compresse",
      [0.05, 0.006, 0.05],
      [-0.066 + 0.002 * i, 0.012 + 0.0068 * i, 0.034],
      gauze,
    ).rotation.y = 0.08 * (i - 1);
  const plaster = material("#c79f7c", 0.85);
  for (let i = 0; i < 2; i++) {
    const strip = box(
      root,
      "Pansement",
      [0.018, 0.0015, 0.06],
      [-0.01 + 0.02 * i, 0.0085, 0.02 - 0.012 * i],
      plaster,
    );
    strip.rotation.y = 0.2 - 0.5 * i;
    box(strip, "Coussinet", [0.013, 0.0018, 0.018], [0, 0.0006, 0], gauze);
  }
  const roll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.017, 0.017, 0.05, 24).rotateX(Math.PI / 2),
    gauze,
  );
  roll.name = "Petite bande";
  roll.position.set(0.067, 0.022, 0.03);
  roll.castShadow = true;
  root.add(roll);
  const hinge = group(root, "Couvercle", [0, base, -depth / 2]);
  box(hinge, "Dessus", [width, wall, depth], [0, lid, depth / 2], green);
  for (const s of [-1, 1])
    box(
      hinge,
      "Bord",
      [wall, lid, depth],
      [s * (width / 2 - wall / 2), lid / 2, depth / 2],
      green,
    );
  box(
    hinge,
    "Bord avant",
    [width, lid, wall],
    [0, lid / 2, depth - 0.002],
    green,
  );
  const cross = canvasTexture(400, 280, (ctx, w, h) => {
    ctx.fillStyle = "#3f6b4e";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#dcdccf";
    ctx.fillRect(w / 2 - 22, h / 2 - 70, 44, 140);
    ctx.fillRect(w / 2 - 70, h / 2 - 22, 140, 44);
    ctx.fillStyle = "rgba(60,84,66,0.55)";
    for (let i = 0; i < 40; i++)
      ctx.fillRect((i * 97) % w, (i * 53) % h, 4 + ((i * 7) % 30), 2);
  });
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.006, depth - 0.006).rotateX(-Math.PI / 2),
    material("#ffffff", 0.6, { map: cross }),
  );
  face.position.set(0, lid + 0.0025, depth / 2);
  hinge.add(face);
  box(
    hinge,
    "Fermoir",
    [0.03, 0.02, 0.006],
    [0, 0.004, depth + 0.002],
    material("#b9bdba", 0.4, { metalness: 0.6 }),
  );
  return {
    root,
    set({ open = 0 }) {
      hinge.rotation.x = -1.95 * open;
    },
  };
}

/** A hand torch. `on`: 0–1; its beam leaves along +x. */
export function createTorch(parent) {
  const root = group(parent, "Lampe torche");
  const black = material("#24282b", 0.45, { metalness: 0.35 });
  cylinder(root, "Corps", 0.014, 0.1, 0, black);
  for (let i = 0; i < 6; i++)
    cylinder(root, "Strie", 0.0146, 0.004, -0.035 + 0.012 * i, black);
  cylinder(root, "Tête", 0.014, 0.03, 0.064, black, 0.022);
  cylinder(root, "Collerette", 0.022, 0.018, 0.088, black);
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.019, 28).rotateY(Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: "#dfe7e6",
      roughness: 0.1,
      emissive: "#fff1d2",
      emissiveIntensity: 0,
    }),
  );
  lens.position.x = 0.0975;
  root.add(lens);
  box(
    root,
    "Interrupteur",
    [0.016, 0.004, 0.008],
    [0.03, 0.0155, 0],
    material("#a5382c", 0.6),
  );
  return {
    root,
    lens,
    set({ on = 0 }) {
      lens.material.emissiveIntensity = 9 * on;
    },
  };
}
export function createBatteries(parent) {
  const root = group(parent, "Piles");
  const copper = material("#b5713a", 0.4, { metalness: 0.5 });
  const dark = material("#1f2426", 0.5);
  for (let i = 0; i < 4; i++) {
    const one = group(root, "Pile", [0, 0, -0.0225 + 0.015 * i]);
    cylinder(one, "Étui", 0.007, 0.032, -0.006, dark);
    cylinder(one, "Cuivre", 0.007, 0.012, 0.016, copper);
    cylinder(one, "Borne", 0.0026, 0.003, 0.0235, copper);
  }
  return { root };
}
export function createLighter(parent) {
  const root = group(parent, "Briquet");
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0085, 0.045, 6, 18).rotateZ(Math.PI / 2),
    material("#9c2f27", 0.3),
  );
  body.scale.y = 0.62;
  body.castShadow = true;
  root.add(body);
  const metal = material("#b7bbbc", 0.3, { metalness: 0.8 });
  box(root, "Capot", [0.014, 0.011, 0.014], [0.036, 0, 0], metal);
  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045, 0.0045, 0.008, 14).rotateX(Math.PI / 2),
    metal,
  );
  wheel.position.set(0.034, 0.0075, 0);
  root.add(wheel);
  return { root };
}
/** A folding utility knife, closed. */
export function createKnife(parent) {
  const root = group(parent, "Couteau utilitaire");
  const grip = material("#3a4a52", 0.6);
  const steel = material("#aeb4b6", 0.3, { metalness: 0.8 });
  box(root, "Manche", [0.095, 0.011, 0.021], [0, 0, 0], grip);
  box(root, "Dos de la lame", [0.082, 0.004, 0.004], [0.004, 0, 0.0115], steel);
  for (const x of [-0.036, 0.036]) {
    const rivet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0035, 0.0035, 0.0125, 14),
      steel,
    );
    rivet.position.x = x;
    root.add(rivet);
  }
  return { root };
}
/** Chocolate bars; the brand does not exist. */
export function createBars(parent, count = 3) {
  const root = group(parent, "Barres chocolatées");
  const wrap = canvasTexture(256, 72, (ctx, w, h) => {
    ctx.fillStyle = "#6b2a22";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#d9a441";
    ctx.fillRect(0, 50, w, 9);
    ctx.fillStyle = "#f3e6c8";
    ctx.font = "800 34px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CROC’NOIX", w / 2, 40, w - 40);
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    for (let x = 0; x < 14; x += 4) {
      ctx.fillRect(x, 0, 2, h);
      ctx.fillRect(w - x, 0, 2, h);
    }
  });
  const paper = material("#ffffff", 0.38, { map: wrap });
  const list = Array.from({ length: count }, (_, i) => {
    const bar = box(
      root,
      "Barre chocolatée",
      [0.115, 0.017, 0.032],
      [0.004 * (i % 2), 0.0175 * Math.floor(i / 2), (i % 2 ? 1 : -1) * 0.018],
      paper,
    );
    bar.rotation.y = 0.07 * (i - 1);
    return bar;
  });
  return { root, list };
}

/** The drawer under the till: built around the middle of its front. */
export const DRAWER = { width: 0.48, depth: 0.36, height: 0.11, run: 0.34 };
export function createDrawer(parent) {
  const root = group(parent, "Tiroir de caisse");
  const wood = material("#5d4632", 0.75);
  const pale = material("#8b7354", 0.85);
  const { width, depth, height } = DRAWER;
  // Its front looks towards -x; it slides that way.
  box(root, "Façade", [0.018, height + 0.03, width + 0.02], [0, 0, 0], wood);
  box(root, "Fond", [depth, 0.006, width], [depth / 2, -height / 2, 0], pale);
  for (const s of [-1, 1])
    box(
      root,
      "Flanc",
      [depth, height - 0.02, 0.01],
      [depth / 2, -0.01, (s * (width - 0.01)) / 2],
      pale,
    );
  box(root, "Arrière", [0.01, height - 0.02, width], [depth, -0.01, 0], pale);
  const handle = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.006, 0.09, 6, 14).rotateX(Math.PI / 2),
    material("#9a9d9d", 0.35, { metalness: 0.8 }),
  );
  handle.name = "Poignée du tiroir";
  handle.position.set(-0.036, 0.0, 0);
  handle.castShadow = true;
  root.add(handle);
  for (const s of [-1, 1])
    box(
      root,
      "Patte",
      [0.028, 0.008, 0.008],
      [-0.022, 0, s * 0.045],
      handle.material,
    );
  return root;
}
/** A stool with a round top, 60 cm high. */
export function createStool(parent, at) {
  const root = group(parent, "Tabouret", at);
  const metal = material("#555b5e", 0.45, { metalness: 0.6 });
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.185, 0.045, 36),
    material("#3a3230", 0.65),
  );
  top.name = "Assise";
  top.position.y = 0.5775;
  top.castShadow = top.receiveShadow = true;
  root.add(top);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.565, 12),
      metal,
    );
    leg.position.set(0.15 * Math.cos(a), 0.28, 0.15 * Math.sin(a));
    leg.rotation.set(0.07 * Math.sin(a), 0, -0.07 * Math.cos(a));
    leg.castShadow = true;
    root.add(leg);
  }
  return root;
}
