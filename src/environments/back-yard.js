import * as THREE from "three";
import { box, canvasTexture, group, material } from "./objects.js";
import { seeded } from "../characters/adam-parts.js";

// What the back of a street is made of: bins, a fallen bike, a van left open,
// rear walls nobody paints. Used by the yard and by the lanes after it.

/** Render, damp, small windows and pipes. `rows`: storeys. */
export function rearTexture(seed, tone = "#85837b", rows = 4, columns = 4) {
  const random = seeded(seed);
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = tone;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const v = random() > 0.5 ? 235 : 30;
      ctx.fillStyle = `rgba(${v},${v},${v - 6},${0.015 + 0.04 * random()})`;
      const r = 1 + 7 * random();
      ctx.fillRect(w * random(), h * random(), r, r * (1 + random()));
    }
    // Where the render came off: soft edges, a little of the brick behind.
    for (let i = 0; i < 6; i++) {
      const [x, y] = [w * random(), h * (0.5 + 0.48 * random())];
      const size = 14 + 30 * random();
      const [p, q] = [6.3 * random(), 6.3 * random()];
      const edge = (grow) => {
        ctx.beginPath();
        for (let k = 0; k < 48; k++) {
          const a = (k / 48) * 2 * Math.PI;
          const r =
            size *
            grow *
            (1 +
              0.24 * Math.sin(3 * a + p) +
              0.1 * Math.sin(7 * a + q) +
              0.06 * Math.sin(17 * a));
          ctx.lineTo(x + 1.3 * r * Math.cos(a), y + r * Math.sin(a));
        }
        ctx.closePath();
        ctx.fill();
      };
      ctx.fillStyle = "rgba(40,38,34,0.22)";
      edge(1.14);
      ctx.fillStyle = "rgba(116,104,92,0.75)";
      edge(1);
    }
    const [cw, rh] = [w / columns, h / rows];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < columns; c++) {
        if (random() < 0.22) continue;
        const ww = cw * (random() < 0.3 ? 0.24 : 0.38);
        const wh = rh * (ww < cw * 0.3 ? 0.28 : 0.52);
        const x = c * cw + (cw - ww) / 2;
        const y = r * rh + rh * 0.18;
        ctx.fillStyle = "#a29f94";
        ctx.fillRect(x - 9, y - 9, ww + 18, wh + 22);
        ctx.fillStyle = random() < 0.5 ? "#1b2227" : "#28333a";
        ctx.fillRect(x, y, ww, wh);
        const kind = random();
        if (kind < 0.3) {
          ctx.fillStyle = "#8d908b";
          for (let k = 0; k < wh; k += 9) ctx.fillRect(x, y + k, ww, 6.5);
        } else if (kind < 0.55) {
          ctx.fillStyle = "rgba(186,182,168,0.75)";
          ctx.fillRect(x, y, ww * (0.25 + 0.2 * random()), wh);
          ctx.fillRect(x + ww * 0.72, y, ww * 0.28, wh);
        } else {
          ctx.fillStyle = "rgba(176,198,212,0.2)";
          ctx.fillRect(x + 4, y + 4, ww * 0.4, wh - 8);
        }
        ctx.fillStyle = "#908e84";
        ctx.fillRect(x + ww / 2 - 3, y, 6, wh);
        // Rain runs from both ends of a sill.
        for (const s of [x - 6, x + ww]) {
          const g = ctx.createLinearGradient(0, y + wh, 0, y + wh + 150);
          g.addColorStop(0, "rgba(38,40,38,0.34)");
          g.addColorStop(1, "rgba(38,40,38,0)");
          ctx.fillStyle = g;
          ctx.fillRect(s, y + wh + 12, 7, 90 + 60 * random());
        }
      }
    const damp = ctx.createLinearGradient(0, h * 0.86, 0, h);
    damp.addColorStop(0, "rgba(44,50,40,0)");
    damp.addColorStop(1, "rgba(44,50,40,0.6)");
    ctx.fillStyle = damp;
    ctx.fillRect(0, 0, w, h);
  });
}

/** Old asphalt, patched, with the damp of the night. */
export function asphaltTexture(seed = 5) {
  const random = seeded(seed);
  const map = canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#54565a";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const v = 40 + 120 * random();
      ctx.fillStyle = `rgba(${v},${v},${v + 4},${0.1 + 0.25 * random()})`;
      const r = 1 + 2.4 * random();
      ctx.fillRect(w * random(), h * random(), r, r);
    }
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = `rgba(${random() < 0.5 ? "30,32,35" : "96,98,100"},0.4)`;
      const [x, y] = [w * random(), h * random()];
      ctx.fillRect(x, y, 120 + 220 * random(), 90 + 150 * random());
    }
    ctx.strokeStyle = "rgba(16,17,19,0.75)";
    for (let i = 0; i < 9; i++) {
      let [x, y, a] = [w * random(), h * random(), 6.28 * random()];
      ctx.lineWidth = 1 + 1.6 * random();
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 16; k++) {
        a += 0.9 * (random() - 0.5);
        x += 18 * Math.cos(a);
        y += 18 * Math.sin(a);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

/** A wheeled bin, as every French town has them. `lid`: how far it is open. */
export function createBin(
  parent,
  at,
  turn,
  lidColour,
  { lid = 0, tip = 0 } = {},
) {
  const root = group(parent, "Poubelle", at);
  root.rotation.set(tip, turn, 0, "YXZ");
  const grey = material("#3d4345", 0.62);
  const dark = material("#191b1c", 0.7);
  // Wider above than below.
  const body = new THREE.BoxGeometry(0.56, 0.9, 0.6, 1, 4, 1);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.8 + 0.2 * (p.getY(i) / 0.9 + 0.5);
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  body.computeVertexNormals();
  const tub = new THREE.Mesh(body, grey);
  tub.name = "Cuve";
  tub.position.y = 0.53;
  tub.castShadow = tub.receiveShadow = true;
  root.add(tub);
  box(root, "Rebord", [0.6, 0.05, 0.64], [0, 0.97, 0], grey);
  for (const s of [-1, 1]) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.05, 24).rotateZ(Math.PI / 2),
      dark,
    );
    wheel.position.set(s * 0.27, 0.1, -0.24);
    wheel.castShadow = true;
    root.add(wheel);
  }
  const cover = group(root, "Couvercle", [0, 1.0, -0.3]);
  cover.rotation.x = -lid;
  box(
    cover,
    "Plateau",
    [0.58, 0.05, 0.62],
    [0, 0.025, 0.31],
    material(lidColour, 0.55),
  );
  box(cover, "Poignée", [0.46, 0.03, 0.03], [0, 0.035, -0.05], grey);
  return root;
}
/** A full bag of rubbish. */
export function createSack(parent, at, size, seed) {
  const geometry = new THREE.SphereGeometry(size, 26, 20);
  const random = seeded(seed);
  const [a, b, c] = [6 * random(), 6 * random(), 6 * random()];
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k =
      1 +
      0.07 * Math.sin(19 * x + a) * Math.sin(17 * z + b) +
      0.05 * Math.sin(33 * y + 21 * x + c);
    const low = Math.max(y * k, -0.62 * size);
    p.setXYZ(i, x * k * 1.05, low + (y > 0.8 * size ? 0.12 * size : 0), z * k);
  }
  geometry.computeVertexNormals();
  const sack = new THREE.Mesh(geometry, material("#15181a", 0.38));
  sack.name = "Sac-poubelle";
  sack.position.set(at[0], at[1] + 0.62 * size, at[2]);
  sack.castShadow = sack.receiveShadow = true;
  parent.add(sack);
  return sack;
}

/** A bicycle; lying on its side when `down`. Wheels along z. */
export function createBike(parent, at, turn, colour, down = true) {
  const root = group(parent, "Vélo renversé", at);
  const lean = group(root, "Vélo");
  root.rotation.y = turn;
  lean.rotation.z = down ? -Math.PI / 2 + 0.13 : 0;
  lean.position.y = down ? 0.07 : 0;
  const frame = material(colour, 0.35, { metalness: 0.4 });
  const black = material("#17191a", 0.7);
  const chrome = material("#a7acae", 0.3, { metalness: 0.8 });
  const tube = (from, to, radius, look) => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 12),
      look,
    );
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
    mesh.castShadow = true;
    lean.add(mesh);
  };
  const [back, front, pedal, seat, head] = [
    [0, 0.34, -0.52],
    [0, 0.34, 0.55],
    [0, 0.29, -0.08],
    [0, 0.78, -0.24],
    [0, 0.78, 0.36],
  ];
  tube(pedal, seat, 0.016, frame);
  tube(pedal, [0, 0.66, 0.39], 0.018, frame);
  tube([0, 0.72, -0.22], head, 0.016, frame);
  tube([0, 0.86, 0.33], [0, 0.6, 0.43], 0.019, frame);
  for (const s of [-1, 1]) {
    tube(pedal, [s * 0.05, back[1], back[2]], 0.009, frame);
    tube(seat, [s * 0.05, back[1], back[2]], 0.008, frame);
    tube([s * 0.045, 0.62, 0.43], [s * 0.05, front[1], front[2]], 0.011, frame);
    tube([0, 0.95, 0.3], [s * 0.29, 0.97, 0.24], 0.011, chrome);
    tube([s * 0.19, 0.97, 0.26], [s * 0.3, 0.97, 0.235], 0.017, black);
    tube([s * 0.08, 0.29, -0.08], [s * 0.08, 0.16, -0.03], 0.008, chrome);
    box(lean, "Pédale", [0.09, 0.02, 0.06], [s * 0.13, 0.16, -0.03], black);
  }
  tube(seat, [0, 0.9, -0.28], 0.012, chrome);
  tube([0, 0.86, 0.33], [0, 0.96, 0.3], 0.013, chrome);
  const saddle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), black);
  saddle.scale.set(0.75, 0.35, 1.35);
  saddle.position.set(0, 0.92, -0.28);
  lean.add(saddle);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.085, 0.006, 8, 30).rotateY(Math.PI / 2),
    chrome,
  );
  ring.position.set(0.03, 0.29, -0.08);
  lean.add(ring);
  for (const [x, y, z] of [back, front]) {
    const wheel = group(lean, "Roue", [x, y, z]);
    const tyre = new THREE.Mesh(
      new THREE.TorusGeometry(0.325, 0.017, 10, 52).rotateY(Math.PI / 2),
      black,
    );
    tyre.castShadow = true;
    wheel.add(tyre);
    wheel.add(
      new THREE.Mesh(
        new THREE.TorusGeometry(0.305, 0.008, 8, 52).rotateY(Math.PI / 2),
        chrome,
      ),
    );
    const spokes = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 2 * Math.PI;
      spokes.push(i % 2 ? 0.02 : -0.02, 0, 0);
      spokes.push(0, 0.3 * Math.cos(a), 0.3 * Math.sin(a));
    }
    wheel.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setAttribute(
          "position",
          new THREE.Float32BufferAttribute(spokes, 3),
        ),
        new THREE.LineBasicMaterial({ color: "#8f9597" }),
      ),
    );
  }
  return root;
}

/** A delivery van, nose towards +z, its sliding door left open on +x. */
export function createVan(parent, at, turn, colour = "#b9bdb9") {
  const root = group(parent, "Camionnette abandonnée", at);
  root.rotation.y = turn;
  const paint = material(colour, 0.42, { metalness: 0.15 });
  const dark = material("#0c0f11", 0.9);
  const glass = material("#10181c", 0.08, { metalness: 0.3 });
  const rubber = material("#17191a", 0.85);
  const side = [
    [-2.45, 0.36],
    [-2.45, 2.28],
    [-2.34, 2.4],
    [0.95, 2.4],
    [1.2, 2.3],
    [1.72, 1.42],
    [2.42, 1.18],
    [2.52, 0.95],
    [2.52, 0.38],
  ];
  const shape = new THREE.Shape(side.map(([z, y]) => new THREE.Vector2(z, y)));
  // The opening where the sliding door was, right through to the load.
  const hole = new THREE.Path(
    [
      [-0.35, 0.5],
      [0.68, 0.5],
      [0.68, 2.1],
      [-0.35, 2.1],
    ].map(([z, y]) => new THREE.Vector2(z, y)),
  );
  const panel = (out, cut) => {
    const own = shape.clone();
    if (cut) own.holes.push(hole);
    const geometry = new THREE.ExtrudeGeometry(own, {
      depth: 0.05,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    }).rotateY(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, paint);
    mesh.name = "Flanc";
    mesh.position.x = out;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  };
  panel(0.95, true);
  panel(-0.9, false);
  // Skin between the two sides, one strip per edge of the profile.
  for (let i = 0; i < side.length; i++) {
    const [z0, y0] = side[i];
    const [z1, y1] = side[(i + 1) % side.length];
    const long = Math.hypot(z1 - z0, y1 - y0);
    const screen = i === 4;
    const strip = box(
      root,
      screen ? "Pare-brise" : "Carrosserie",
      [1.8, 0.03, long],
      [0, (y0 + y1) / 2, (z0 + z1) / 2],
      screen ? glass : i === side.length - 1 ? dark : paint,
    );
    strip.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
  }
  box(root, "Plancher", [1.78, 0.04, 3.2], [0, 0.5, -0.8], dark);
  box(root, "Cloison", [1.78, 1.8, 0.03], [0, 1.4, 0.78], dark);
  const leaf = box(
    root,
    "Porte latérale ouverte",
    [0.05, 1.62, 1.05],
    [1.03, 1.3, -1.0],
    paint,
  );
  box(leaf, "Poignée", [0.03, 0.03, 0.14], [0.03, 0, 0.4], dark);
  const carton = material("#8c7152", 0.95);
  for (const [s, p] of [
    [
      [0.5, 0.4, 0.45],
      [-0.45, 0.72, 0.3],
    ],
    [
      [0.42, 0.34, 0.4],
      [-0.5, 1.09, 0.28],
    ],
    [
      [0.5, 0.36, 0.44],
      [-0.1, 0.7, -0.4],
    ],
  ])
    box(root, "Colis", s, p, carton);
  for (const s of [-1, 1]) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.56), glass);
    pane.position.set(s * 0.975, 1.72, 1.06);
    pane.rotation.y = (s * Math.PI) / 2;
    root.add(pane);
    box(
      root,
      "Rétroviseur",
      [0.14, 0.24, 0.07],
      [s * 1.07, 1.52, 1.42],
      rubber,
    );
    box(
      root,
      "Phare",
      [0.3, 0.16, 0.05],
      [s * 0.68, 0.96, 2.52],
      material("#c9cfcf", 0.15, { metalness: 0.2 }),
    );
    box(
      root,
      "Feu arrière",
      [0.12, 0.42, 0.04],
      [s * 0.86, 1.05, -2.46],
      material("#6d1713", 0.3),
    );
    for (const z of [-1.55, 1.68]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.22, 32).rotateZ(Math.PI / 2),
        rubber,
      );
      wheel.position.set(s * 0.84, 0.34, z);
      wheel.castShadow = true;
      root.add(wheel);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.2, 0.24, 20).rotateZ(Math.PI / 2),
        material("#85898a", 0.4, { metalness: 0.7 }),
      );
      hub.position.copy(wheel.position);
      root.add(hub);
    }
  }
  box(root, "Calandre", [0.9, 0.14, 0.04], [0, 0.94, 2.53], dark);
  box(root, "Pare-chocs", [1.86, 0.2, 0.14], [0, 0.46, 2.55], rubber);
  box(
    root,
    "Plaque",
    [0.5, 0.11, 0.012],
    [0, 0.5, 2.63],
    material("#d6d7d0", 0.5),
  );
  return root;
}

/** Dried traces on the ground: something was dragged. [x, z] points. */
export function createTrail(parent, points, width, y, seed, strength = 0.7) {
  const random = seeded(seed);
  const [xs, zs] = [points.map(([x]) => x), points.map(([, z]) => z)];
  const [x0, x1] = [Math.min(...xs) - width, Math.max(...xs) + width];
  const [z0, z1] = [Math.min(...zs) - width, Math.max(...zs) + width];
  const scale = 1024 / Math.max(x1 - x0, z1 - z0);
  const map = canvasTexture(
    Math.ceil((x1 - x0) * scale),
    Math.ceil((z1 - z0) * scale),
    (ctx) => {
      const at = ([x, z]) => [(x - x0) * scale, (z - z0) * scale];
      const r = width * scale;
      for (let i = 0; i < points.length - 1; i++) {
        const [a, b] = [at(points[i]), at(points[i + 1])];
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const steps = Math.ceil(long / 3);
        const across = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
        for (let k = 0; k < steps; k++) {
          const u = k / steps;
          for (let n = 0; n < 7; n++) {
            const off = (random() - 0.5) * r * 1.3;
            ctx.fillStyle = `rgba(${44 + 22 * random()},${10 + 8 * random()},8,${strength * (0.08 + 0.2 * random())})`;
            ctx.beginPath();
            ctx.ellipse(
              a[0] + (b[0] - a[0]) * u + across[0] * off,
              a[1] + (b[1] - a[1]) * u + across[1] * off,
              2 + 9 * random(),
              1 + 3 * random(),
              Math.atan2(b[1] - a[1], b[0] - a[0]),
              0,
              7,
            );
            ctx.fill();
          }
        }
      }
    },
  );
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2),
    material("#ffffff", 0.5, {
      map,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  mesh.name = "Traces";
  mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
