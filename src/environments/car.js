import * as THREE from "three";
import { box, group, material } from "./objects.js";

// A small French-looking hatchback, 4 m long, facing +z. Side profiles are
// drawn in metres as [z, y] and given a width.
const BODY = [
  [-1.98, 0.36],
  [-2.0, 0.66],
  [-1.93, 0.92],
  [-1.7, 0.98],
  [0.95, 0.94],
  [1.62, 0.82],
  [1.93, 0.68],
  [2.0, 0.42],
  [1.9, 0.26],
  [-1.88, 0.26],
];
const CABIN = [
  [-1.8, 0.94],
  [-1.42, 1.38],
  [-1.15, 1.45],
  [-0.1, 1.46],
  [0.18, 1.41],
  [0.98, 0.92],
];

function extrude(points, width, bevel) {
  const shape = new THREE.Shape(
    points.map(([z, y]) => new THREE.Vector2(z, y)),
  );
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: width - 2 * bevel,
    bevelThickness: bevel,
    bevelSize: bevel * 0.6,
    bevelOffset: -bevel * 0.6,
    bevelSegments: 4,
  });
  geometry.translate(0, 0, -(width - 2 * bevel) / 2);
  geometry.rotateY(-Math.PI / 2);
  return geometry;
}

/** Narrower towards the roof, as real cabins are. */
function lean(geometry) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setX(i, p.getX(i) * (1 - 0.32 * Math.max(0, p.getY(i) - 0.94)));
  geometry.computeVertexNormals();
  return geometry;
}

// The driver's doorway (his side is +x), up to the windscreen pillar.
const DOORWAY = `
  if (vCar.x > -0.7 && vCar.z > -0.4 && vCar.z < 0.62 && vCar.y > 0.33 &&
      vCar.y < 1.42 && vCar.z < 0.9 - 1.6 * (vCar.y - 0.94)) discard;`;

/** Same finish, with the doorway cut out and nothing shiny on the inside. */
function opened(solid) {
  const cut = solid.clone();
  cut.side = THREE.DoubleSide;
  cut.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCar;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvCar = position;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCar;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>${DOORWAY}
        if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.012);`,
      );
  };
  cut.customProgramCacheKey = () => "portiere-ouverte";
  return cut;
}

/** What the doorway shows: seats, dashboard, wheel, linings. */
function furnish(root) {
  const cloth = material("#1f2226", 0.95);
  const lining = material("#111315", 0.9);
  const part = (label, size, at, mat, tilt = 0) => {
    box(root, label, size, at, mat).rotation.x = tilt;
  };
  part("Plancher", [1.44, 0.03, 1.9], [0, 0.345, -0.05], lining);
  part("Garniture", [0.03, 0.6, 1.9], [-0.69, 0.64, -0.05], lining);
  part("Tablier", [1.44, 0.6, 0.03], [0, 0.63, 0.9], lining);
  part("Planche de bord", [1.42, 0.2, 0.32], [0, 0.85, 0.74], lining, 0.12);
  part("Tunnel", [0.2, 0.16, 1.1], [0, 0.43, 0.1], lining);
  for (const x of [-0.37, 0.37]) {
    part("Assise", [0.5, 0.17, 0.52], [x, 0.53, -0.1], cloth, -0.12);
    part("Dossier", [0.48, 0.62, 0.14], [x, 0.87, -0.42], cloth, -0.22);
    part("Appui-tête", [0.26, 0.16, 0.09], [x, 1.24, -0.5], cloth, -0.22);
  }
  part("Banquette", [1.4, 0.6, 0.16], [0, 0.72, -1.1], cloth, -0.2);
  const wheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.016, 10, 32),
    lining,
  );
  wheel.name = "Volant";
  wheel.position.set(0.37, 0.95, 0.5);
  wheel.rotation.x = 0.45;
  root.add(wheel);
}

/** `open`: the driver's door is a separate piece, see street.js. */
export function createCar(parent, name, x, z, turn, color, open = false) {
  const root = group(parent, name, [x, 0, z]);
  root.rotation.y = turn;
  const paint = material(color, 0.32, { metalness: 0.35 });
  const glass = material("#0b1115", 0.08, { metalness: 0.3 });
  const dark = material("#0e1012", 0.85);
  const steel = material("#7d8286", 0.35, { metalness: 0.8 });
  const add = (label, geometry, mat, position = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.name = label;
    mesh.position.set(...position);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  const shell = (mat) => (open ? opened(mat) : mat);
  add("Caisse", extrude(BODY, 1.72, 0.13), shell(paint));
  add("Vitrage", lean(extrude(CABIN, 1.52, 0.09)), shell(glass));
  if (open) furnish(root);
  // Roof and pillars, just proud of the glass.
  add(
    "Pavillon",
    new THREE.BoxGeometry(1.2, 0.035, 1.22),
    paint,
    [0, 1.465, -0.6],
  );
  for (const side of [-1, 1]) {
    const pillar = (from, to, width) => {
      const [z0, y0] = from;
      const [z1, y1] = to;
      const length = Math.hypot(z1 - z0, y1 - y0);
      const mesh = add(
        "Montant",
        new THREE.BoxGeometry(0.045, length, width),
        paint,
        [
          side * (0.755 - 0.24 * ((y0 + y1) / 2 - 0.94)),
          (y0 + y1) / 2,
          (z0 + z1) / 2,
        ],
      );
      mesh.rotation.x = Math.atan2(z1 - z0, y1 - y0);
      mesh.rotation.z = side * 0.2;
    };
    pillar([0.95, 0.94], [0.17, 1.43], 0.06);
    pillar([-0.42, 0.94], [-0.45, 1.45], 0.08);
    pillar([-1.72, 0.96], [-1.32, 1.42], 0.2);
    add("Bas de caisse", new THREE.BoxGeometry(0.03, 0.1, 2.0), dark, [
      side * 0.85,
      0.3,
      0,
    ]);
    // These two leave with the door.
    if (!open || side < 0) {
      add("Rétroviseur", new THREE.BoxGeometry(0.16, 0.11, 0.08), paint, [
        side * 0.9,
        1.0,
        0.62,
      ]);
      add("Poignée", new THREE.BoxGeometry(0.03, 0.03, 0.16), steel, [
        side * 0.865,
        0.84,
        -0.28,
      ]);
    }
    for (const wz of [-1.27, 1.25]) {
      const turned = (radius, width) =>
        new THREE.CylinderGeometry(radius, radius, width, 28).rotateZ(
          Math.PI / 2,
        );
      add("Passage de roue", turned(0.37, 0.1), dark, [side * 0.822, 0.35, wz]);
      add("Pneu", turned(0.31, 0.2), dark, [side * 0.79, 0.31, wz]);
      add("Jante", turned(0.2, 0.02), steel, [side * 0.89, 0.31, wz]);
    }
    add(
      "Feu arrière",
      new THREE.BoxGeometry(0.2, 0.2, 0.04),
      material("#5a1210", 0.3),
      [side * 0.68, 0.78, -1.985],
    );
  }
  add(
    "Pare-chocs",
    new THREE.BoxGeometry(1.5, 0.12, 0.08),
    dark,
    [0, 0.36, 1.98],
  );
  add(
    "Calandre",
    new THREE.BoxGeometry(0.8, 0.1, 0.05),
    dark,
    [0, 0.58, 1.965],
  );
  const plate = material("#d8d9d4", 0.6);
  box(root, "Plaque", [0.5, 0.11, 0.02], [0, 0.44, 2.03], plate);
  box(root, "Plaque", [0.5, 0.11, 0.02], [0, 0.55, -2.02], plate);
  return root;
}
