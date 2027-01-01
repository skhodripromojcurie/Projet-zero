import * as THREE from "three";
import { clamp, mix, noise, smooth } from "../animations/curves.js";
import { seeded } from "../characters/adam-parts.js";

// A shop window that really gives way: one set of cells is drawn as cracks,
// spreads, turns white, and is then what falls. Absolute functions of time.

/** Cuts a polygon [[u, v], …] by the line half-way between a and b. */
function keepCloser(polygon, a, b) {
  const [nx, ny] = [b[0] - a[0], b[1] - a[1]];
  const d = nx * (a[0] + b[0]) * 0.5 + ny * (a[1] + b[1]) * 0.5;
  const out = [];
  polygon.forEach((p, i) => {
    const q = polygon[(i + 1) % polygon.length];
    const [s, e] = [nx * p[0] + ny * p[1] - d, nx * q[0] + ny * q[1] - d];
    if (s <= 0) out.push(p);
    if (s * e < 0) {
      const k = s / (s - e);
      out.push([mix(p[0], q[0], k), mix(p[1], q[1], k)]);
    }
  });
  return out;
}

/** Cells of a pane { from, to, low, high } (z and height), small around `hit`. */
export function crackCells({ from, to, low, high }, hit, count, seed) {
  const random = seeded(seed);
  const points = [];
  for (let i = 0; i < count; i++) {
    // Most of them near the blow, in rings; the rest anywhere.
    const near = i < count * 0.62;
    const a = 6.283 * random();
    const r = 0.03 + 0.62 * random() ** 1.5;
    const u = near ? hit[0] + r * Math.cos(a) : mix(to, from, random());
    const v = near ? hit[1] + r * Math.sin(a) : mix(low, high, random());
    points.push([clamp(u, to, from), clamp(v, low, high)]);
  }
  const whole = [
    [to, low],
    [from, low],
    [from, high],
    [to, high],
  ];
  return points
    .map((p, i) => {
      let polygon = whole;
      points.forEach((q, k) => {
        if (k !== i && polygon.length) polygon = keepCloser(polygon, p, q);
      });
      if (polygon.length < 3) return null;
      const centre = polygon
        .reduce(([x, y], [a, b]) => [x + a, y + b], [0, 0])
        .map((v) => v / polygon.length);
      return { polygon, centre };
    })
    .filter(Boolean);
}

const THICK = 0.006;
function shardGeometry({ polygon, centre }) {
  const shape = new THREE.Shape(
    polygon.map(([z, y]) => new THREE.Vector2(z - centre[0], y - centre[1])),
  );
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: THICK,
    bevelEnabled: false,
  });
  // Drawn in z and y, thick along x.
  geometry.rotateY(-Math.PI / 2);
  return geometry;
}

/**
 * plan: { x, panes: [{ from, to, low, high, hit, breaks, seed, count }],
 * crack(t): { radius, white }, origin: [z, y], wall(z, y): x it cannot pass }.
 * It is pushed from +x and falls towards -x. Heights from the floor at 0.
 */
export function createShatter(parent, plan) {
  const { x, panes, origin } = plan;
  const root = new THREE.Group();
  root.name = "Vitrine brisée";
  parent.add(root);
  const glass = new THREE.MeshStandardMaterial({
    color: "#b9ced4",
    roughness: 0.12,
    metalness: 0,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    envMapIntensity: 2.2,
  });
  const edge = new THREE.MeshStandardMaterial({
    color: "#cfe8ea",
    roughness: 0.25,
    emissive: "#41636a",
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.85,
  });
  const shards = [];
  const edges = [];
  panes.forEach((pane, which) => {
    const cells = crackCells(pane, pane.hit, pane.count, pane.seed);
    const random = seeded(pane.seed + 1);
    cells.forEach((cell, i) => {
      const [z, y] = cell.centre;
      const mesh = new THREE.Mesh(shardGeometry(cell), [glass, edge]);
      mesh.castShadow = false;
      mesh.visible = false;
      root.add(mesh);
      const reach = Math.hypot(z - pane.hit[0], y - pane.hit[1]);
      const size = Math.max(
        ...cell.polygon.map(([a, b]) => Math.hypot(a - z, b - y)),
      );
      // What is held by the frame stays a moment, sometimes for good.
      const rim = Math.min(
        pane.from - z,
        z - pane.to,
        y - pane.low,
        pane.high - y,
      );
      const stays = rim < size * 0.75 && random() < 0.3 && y < pane.high - 0.5;
      const leaves = pane.breaks + 0.16 * reach + 0.05 * random();
      const late = rim < 0.1 ? 0.35 * random() : 0;
      const push = (1.1 + 2.3 * random()) * (1 - 0.35 * clamp(reach, 0, 1));
      shards.push({
        mesh,
        y,
        z,
        size,
        leaves: stays ? Infinity : leaves + late,
        speed: [
          -push,
          0.5 * (random() - 0.2),
          (z - pane.hit[0]) * 1.4 + 0.8 * (random() - 0.5),
        ],
        spin: [0, 1, 2].map(() => 9 * (random() - 0.5)),
        turn: 6.28 * random(),
        flat: (random() < 0.5 ? 1 : -1) * (Math.PI / 2),
        slide: 0.1 + 0.35 * random(),
      });
      cell.polygon.forEach((p, k) => {
        const q = cell.polygon[(k + 1) % cell.polygon.length];
        const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        const far = Math.min(
          Math.hypot(mid[0] - origin[0], mid[1] - origin[1]),
          which
            ? 9
            : 0.45 + Math.hypot(mid[0] - pane.hit[0], mid[1] - pane.hit[1]),
        );
        const chance = random();
        edges.push({ p, q, far: far * (0.75 + 0.5 * chance), chance, which });
      });
      void i;
    });
  });

  /* The cracks: painted once per step of their growth, on one sheet. */
  const [z0, z1] = [
    Math.max(...panes.map((p) => p.from)),
    Math.min(...panes.map((p) => p.to)),
  ];
  const { low, high } = panes[0];
  const W = 2048;
  const H = Math.round((W * (high - low)) / (z0 - z1));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(z0 - z1, high - low),
    new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      color: "#c3ced2",
    }),
  );
  sheet.name = "Fissures";
  // Seen from inside: its left is the larger z.
  sheet.rotation.y = -Math.PI / 2;
  sheet.position.set(x - 0.008, (low + high) / 2, (z0 + z1) / 2);
  root.add(sheet);
  const at = ([z, y]) => [
    ((z - z1) / (z0 - z1)) * W,
    ((high - y) / (high - low)) * H,
  ];
  let painted = "";
  function paint(radius, white, second, t) {
    const gone = panes.map(({ breaks }) => t >= breaks);
    const key = [radius.toFixed(3), white.toFixed(2), second.toFixed(2), gone];
    if (String(key) === painted) return;
    painted = String(key);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round";
    panes.forEach((pane, i) => {
      if (gone[i]) return;
      const amount = i ? white * second : white;
      if (amount < 0.01) return;
      const [cx, cy] = at(pane.hit);
      const r = ((0.16 + 0.5 * amount) * W) / (z0 - z1);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(226,234,236,${0.62 * amount})`);
      g.addColorStop(0.35, `rgba(214,226,230,${0.34 * amount})`);
      g.addColorStop(1, "rgba(205,220,226,0)");
      ctx.fillStyle = g;
      const [xa] = at([pane.to, low]);
      const [xb] = at([pane.from, low]);
      ctx.fillRect(xa, 0, xb - xa, H);
    });
    for (const { p, q, far, chance, which } of edges) {
      if (gone[which]) continue;
      const reach = which ? radius * second : radius;
      // Few long lines first, all the small ones only at the end.
      const open = smooth(far - 0.05, far + 0.1, reach);
      if (open <= 0 || chance > 0.3 + 0.9 * white + 0.25 * (reach - far))
        continue;
      const [a, b] = [at(p), at(q)];
      const end = [mix(a[0], b[0], open), mix(a[1], b[1], open)];
      for (const [shift, tone, alpha, width] of [
        [2, "14,20,24", 0.5, 2.2],
        [0, "236,244,246", 0.55 + 0.4 * chance, 1.2 + 2 * chance],
      ]) {
        ctx.strokeStyle = `rgba(${tone},${alpha})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(a[0] + shift, a[1] + shift);
        ctx.lineTo(end[0] + shift, end[1] + shift);
        ctx.stroke();
      }
    }
    map.needsUpdate = true;
  }

  // What is too small to be a shard: a glitter that falls with it.
  const dust = seeded(907);
  const grains = Array.from({ length: 420 }, () => {
    const pane = panes[dust() < 0.6 ? 0 : panes.length - 1];
    return {
      z: mix(pane.to, pane.from, dust()),
      y: mix(pane.low, pane.high, dust()),
      at: pane.breaks + 0.14 * dust(),
      vx: -0.4 - 3.4 * dust(),
      vy: 1.4 * (dust() - 0.35),
      vz: 1.6 * (dust() - 0.5),
      size: 0.003 + 0.007 * dust() ** 2,
      turn: 6.28 * dust(),
    };
  });
  const crumbs = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.5, 0.8),
    new THREE.MeshStandardMaterial({
      color: "#dcebee",
      roughness: 0.15,
      emissive: "#5c7a80",
      emissiveIntensity: 0.35,
      envMapIntensity: 2,
    }),
    grains.length,
  );
  crumbs.name = "Miettes de verre";
  crumbs.frustumCulled = false;
  root.add(crumbs);
  const place = new THREE.Object3D();
  const wallAt = plan.wall ?? (() => -Infinity);
  const first = Math.min(...panes.map(({ breaks }) => breaks));

  /** Where something thrown from (y, z) is, `u` seconds later. */
  function thrown(y, z, [vx, vy, vz], u, rest) {
    const fall =
      (vy + Math.sqrt(vy * vy + 2 * 9.81 * Math.max(0, y - rest))) / 9.81;
    const k = Math.min(u, fall);
    const end = z + vz * fall;
    const limit = wallAt(end, rest);
    // Against a shelf it drops straight down instead of going through.
    const px = Math.max(limit, x + vx * k);
    const after = Math.max(0, u - fall);
    return {
      x: px,
      y: Math.max(rest, y + vy * k - 4.905 * k * k),
      z: z + vz * k,
      fall,
      after,
      limit,
    };
  }

  return {
    root,
    first,
    shards,
    update(t) {
      const { radius, white, second = 0, bow = 0 } = plan.crack(t);
      sheet.visible = panes.some(({ breaks }) => t < breaks) && radius > 0;
      sheet.position.x = x - 0.008 - bow;
      if (sheet.visible) paint(radius, white, second, t);
      for (const s of shards) {
        const own = panes.find(
          ({ from, to }) => s.z <= from && s.z >= to,
        )?.breaks;
        s.mesh.visible = t >= own;
        if (!s.mesh.visible) continue;
        const u = t - s.leaves;
        if (u < 0) {
          // Already loose: it leans, just before it goes.
          s.mesh.position.set(x, s.y, s.z);
          s.mesh.rotation.set(
            0,
            0,
            s.leaves === Infinity ? 0.05 : 0.1 * smooth(own, s.leaves, t),
          );
          continue;
        }
        const p = thrown(s.y, s.z, s.speed, u, 0.008);
        const settle = 1 - Math.exp(-p.after * 7);
        const hop =
          0.06 * Math.exp(-p.after * 8) * Math.abs(Math.sin(p.after * 16));
        const k = Math.min(1, u / p.fall);
        s.mesh.position.set(
          Math.max(p.limit, p.x - s.slide * settle),
          // On edge in the air: never through the floor before it lies flat.
          Math.max(p.y, 0.008 + 0.9 * s.size * (1 - smooth(0.8, 1, k))) + hop,
          p.z,
        );
        const lie = smooth(0.55, 1, k);
        s.mesh.rotation.set(
          mix(s.spin[0] * u, 0, lie),
          mix(s.spin[1] * u, s.turn, lie),
          mix(s.spin[2] * u, s.flat, lie) + 0.4 * hop,
          "YXZ",
        );
      }
      crumbs.visible = t >= first;
      if (!crumbs.visible) return;
      grains.forEach((g, i) => {
        const u = t - g.at;
        const p = thrown(g.y, g.z, [g.vx, g.vy, g.vz], Math.max(0, u), 0.004);
        const skid = 1 - Math.exp(-p.after * 5);
        place.position.set(
          Math.max(p.limit, p.x + g.vx * 0.16 * skid),
          p.y +
            0.05 * Math.exp(-p.after * 9) * Math.abs(Math.sin(p.after * 21)),
          p.z + 0.1 * g.vz * skid,
        );
        place.rotation.set(g.turn + 8 * Math.min(u, p.fall), g.turn, 0);
        place.scale.setScalar(u < 0 ? 0 : g.size);
        place.updateMatrix();
        crumbs.setMatrixAt(i, place.matrix);
      });
      crumbs.instanceMatrix.needsUpdate = true;
    },
  };
}
/** How a pane under a blow shakes: metres, towards the inside. */
export const shiver = (t, blows) =>
  blows.reduce(
    (sum, [at, force]) =>
      t < at
        ? sum
        : sum +
          0.007 * force * Math.exp(-(t - at) * 9) * Math.sin((t - at) * 90),
    0.0006 * noise(t * 21, 5),
  );
