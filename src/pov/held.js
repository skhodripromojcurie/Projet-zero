import { mix } from "../animations/curves.js";

// Something held: given in his gaze or in the room, always solved in the room,
// so that the hands and the thing can never disagree.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (v) => {
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
};
export const lerp = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

/** Frame of a gaze { yaw, pitch } at `eye`: [right, up, forward] → room. */
export function gazeFrame({ yaw, pitch }, eye) {
  const [sy, cy, sp, cp] = [
    Math.sin(yaw),
    Math.cos(yaw),
    Math.sin(pitch),
    Math.cos(pitch),
  ];
  const axes = [
    [-cy, 0, sy],
    [-sy * sp, cp, -cy * sp],
    [sy * cp, sp, cy * cp],
  ];
  const vector = (v) =>
    [0, 1, 2].map((i) => axes.reduce((s, axis, k) => s + axis[i] * v[k], 0));
  return { vector, point: (v) => vector(v).map((x, i) => x + eye[i]) };
}

/**
 * Wrist, fingers and palm of a hand closed around a bar at `at`, the bar
 * leaving on the thumb's side along `along`; `palm`: where it would rather face.
 * The bar lies along the knuckles, which are not square with the hand (TILT);
 * with a `reach` of its own (something wide), it is held square.
 */
const TILT = (13 * Math.PI) / 180;
export function fist(side, at, along, palm, reach) {
  const b = unit(along);
  const p = unit(palm.map((v, i) => v - dot(palm, b) * b[i]));
  const square = side === "R" ? cross(p, b) : cross(b, p);
  const tilt = reach ? 0 : TILT;
  const f = square.map((v, i) => v * Math.cos(tilt) + b[i] * Math.sin(tilt));
  const [ahead, out] = reach ?? [0.094, 0.0385];
  return {
    world: true,
    target: at.map((v, i) => v - ahead * f[i] - out * p[i]),
    fingers: f,
    palm: p,
    // Across the bar, in the plane of the palm.
    across: square,
  };
}

/** The same for something small at `at`, between his thumb and his index finger. */
export function pinch(side, at, fingers, palm) {
  const f = unit(fingers);
  const p = unit(palm.map((v, i) => v - dot(palm, f) * f[i]));
  const u = side === "R" ? cross(f, p) : cross(p, f);
  return {
    world: true,
    target: at.map((v, i) => v - 0.106 * f[i] - 0.054 * p[i] - 0.033 * u[i]),
    fingers: f,
    palm: p,
  };
}
