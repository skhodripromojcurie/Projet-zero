import { clamp, mix, smooth, smoother } from "../animations/curves.js";
import { groundAt, LANDING, TREAD, TURN } from "../environments/stairs-plan.js";

const SAMPLE = 0.02;

/** Monotone cubic through [[time, value], …]: speed never jumps, never reverses. */
export function flow(keys) {
  const n = keys.length;
  const slope = [];
  for (let i = 0; i < n - 1; i++)
    slope.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  const m = keys.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    const i = keys.findIndex(([at]) => at > t) - 1;
    const h = keys[i + 1][0] - keys[i][0];
    const u = (t - keys[i][0]) / h;
    return (
      keys[i][1] * (1 + 2 * u) * (1 - u) ** 2 +
      m[i] * h * u * (1 - u) ** 2 +
      keys[i + 1][1] * u * u * (3 - 2 * u) +
      m[i + 1] * h * u * u * (u - 1)
    );
  };
}

/** A line walked on the ground plan, corners rounded: [[x, z], …]. */
export function createRoute(points, { near = 0 } = {}) {
  const line = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i];
    const [bx, bz] = points[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / SAMPLE));
    for (let k = 0; k < n; k++)
      line.push([mix(ax, bx, k / n), mix(az, bz, k / n)]);
  }
  line.push(points.at(-1).slice());
  // Rounding: a moving average over about half a metre.
  const reach = 14;
  const round = line.map((_, i) => {
    const r = Math.min(reach, i, line.length - 1 - i);
    let x = 0;
    let z = 0;
    for (let k = i - r; k <= i + r; k++) {
      x += line[k][0];
      z += line[k][1];
    }
    return [x / (2 * r + 1), z / (2 * r + 1)];
  });
  const far = [0];
  for (let i = 1; i < round.length; i++)
    far.push(
      far[i - 1] +
        Math.hypot(
          round[i][0] - round[i - 1][0],
          round[i][1] - round[i - 1][1],
        ),
    );
  const levels = [];
  let last = near;
  for (const [x, z] of round) {
    last = groundAt(x, z, last, false);
    levels.push(last);
  }
  const length = far.at(-1);
  const locate = (d) => {
    const at = clamp(d, 0, length);
    let lo = 0;
    let hi = far.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (far[mid] <= at) lo = mid;
      else hi = mid;
    }
    const span = far[hi] - far[lo] || 1;
    return [lo, hi, (at - far[lo]) / span];
  };
  const at = (d) => {
    const [i, j, u] = locate(d);
    const [bi] = locate(d - 0.12);
    const [, bj] = locate(d + 0.12);
    return {
      x: mix(round[i][0], round[j][0], u),
      z: mix(round[i][1], round[j][1], u),
      y: mix(levels[i], levels[j], u),
      yaw: Math.atan2(round[bj][0] - round[bi][0], round[bj][1] - round[bi][1]),
    };
  };
  return { length, at };
}

/** Where each foot comes down: every `step` metres, centred on stair treads. */
export function footprints(
  route,
  { step, stair = step, width = 0.09, splay = 0.12 },
) {
  const prints = [];
  for (let d = 0, k = 0; d <= route.length + step; k++) {
    const p = route.at(d);
    const onStairs = p.x > LANDING.left && p.x < TURN;
    if (onStairs && d < route.length) {
      const tread =
        LANDING.left + (Math.floor((p.x - LANDING.left) / TREAD) + 0.5) * TREAD;
      d += (tread - p.x) * Math.sign(Math.sin(p.yaw) || 1);
    }
    const q = route.at(d);
    const side = k % 2 ? 1 : -1; // +1: his left foot.
    const x = q.x + side * width * Math.cos(q.yaw);
    const z = q.z - side * width * Math.sin(q.yaw);
    prints.push({ d, x, z, y: groundAt(x, z, q.y), yaw: q.yaw + side * splay });
    const last = prints.at(-2)?.d ?? -step;
    d = Math.max(d, last + 0.05) + (onStairs ? stair : step);
  }
  return prints;
}

const STANCE = 0.3;

/** Feet and phase for a body that has walked `d` metres along the route. */
export function gaitAt(
  route,
  prints,
  d,
  { lift = 0.07, settle = 0, lame = 0 } = {},
) {
  let k = prints.findIndex((p) => p.d > d);
  if (k < 0) k = prints.length - 1;
  k = Math.max(0, k - 1);
  const next = prints[Math.min(k + 1, prints.length - 1)];
  const phase =
    k + clamp((d - prints[k].d) / Math.max(0.01, next.d - prints[k].d), 0, 1);
  const feet = {};
  for (const [side, odd] of [
    ["L", 1],
    ["R", 0],
  ]) {
    const q = (phase - odd) / 2;
    const m = Math.floor(q + 0.5);
    const f = q - m;
    const print = (i) =>
      prints[
        clamp(2 * i + odd, odd, prints.length - 2 + ((prints.length + odd) % 2))
      ] ?? prints[odd];
    let a = print(m);
    let b = a;
    let w = 0;
    if (f > STANCE) {
      b = print(m + 1);
      w = (f - STANCE) / (1 - 2 * STANCE);
    } else if (f < -STANCE) {
      a = print(m - 1);
      w = (f + 1 - STANCE) / (1 - 2 * STANCE);
    }
    // The bad foot is not lifted: it is dragged, toes behind, turned out.
    const bad = lame !== 0 && (side === "L") === lame > 0;
    const go = bad ? smooth(0.12, 1, w) : smoother(0, 1, w);
    const rises = b.y > a.y + 0.02;
    const drop = b.y < a.y - 0.02;
    const y = mix(
      a.y,
      b.y,
      rises ? smooth(0, 0.55, w) : drop ? smooth(0.45, 1, w) : go,
    );
    const x = mix(a.x, b.x, go);
    const z = mix(a.z, b.z, go);
    // Stopped with a foot in the air, he puts it down where it is.
    const ground = settle > 0 ? groundAt(x, z, mix(a.y, b.y, go)) : 0;
    const air = y + lift * (bad ? 0.2 : 1) * Math.sin(Math.PI * w);
    feet[side] = {
      x,
      z,
      y: settle > 0 ? mix(air, ground, settle) : air,
      yaw: mix(a.yaw, b.yaw, go) + (bad ? 0.3 * lame : 0),
      // Heel first off the ground, toes up before it lands.
      pitch:
        (1 - settle) *
        (bad
          ? 0.6 * Math.sin(Math.PI * clamp(w * 1.1, 0, 1))
          : 0.5 * Math.sin(Math.PI * clamp(w * 1.7, 0, 1)) -
            0.25 * Math.sin(Math.PI * clamp((w - 0.5) * 2, 0, 1))),
      swing: w > 0 && w < 1 ? w : 0,
    };
  }
  return { phase, feet };
}
