import { clamp, mix, smooth, smoother, track } from "../animations/curves.js";
import { flow } from "../actors/route.js";
import {
  FLAT,
  HOUSE,
  KERB,
  ROAD,
  UPPER,
  stepsAt,
} from "../environments/residence-plan.js";
import { lerp } from "../pov/held.js";
import { CUES as C } from "./cues.js";

// What moves without being alive. Absolute functions of time.
/** How high the ground is under (x, z). */
export function groundOf(x, z) {
  if (x < HOUSE.front - 0.05 && z < HOUSE.hall.right + 0.2)
    return z < FLAT.near + 0.2 || x < HOUSE.stairs.foot
      ? Math.min(stepsAt(x), UPPER)
      : HOUSE.hall.level;
  if (x < ROAD.left + 0.05)
    return KERB * smooth(ROAD.left + 0.05, ROAD.left - 0.2, x);
  return 0;
}
export const entranceAt = (t) =>
  1.42 *
  smoother(C.push, C.push + 1.05, t) *
  (1 - 0.985 * smoother(57.9, 60.2, t));
/** Door 24 swings away from him, then he closes it from inside. */
export const flatDoorAt = (t) =>
  track(
    [
      [C.ajar - 0.1, 0],
      [C.ajar + 0.55, 0.5],
      [C.ajar + 0.75, 0.52],
      [C.ajar + 1.5, 1.42],
      [66.95, 1.42],
      [C.shut, 0],
    ],
    t,
  );
export const leverAt = (t) =>
  0.62 *
  (smoother(C.lever - 0.1, C.lever + 0.12, t) *
    (1 - smoother(C.ajar + 0.35, C.ajar + 0.6, t)));
export const lockAt = (t) =>
  -1.57 *
  smoother(C.turn, C.turn + 0.32, t) *
  (1 - smoother(C.lever + 0.0, C.lever + 0.1, t));
export const boltAt = (t) => 1.57 * smoother(C.bolt, C.bolt + 0.25, t);

/** The chest of drawers: two shoves, then a last one. */
export const CHEST = {
  from: -15.55,
  to: -16.86,
  z: FLAT.near - 0.27,
  top: 0.83,
};
const slid = flow([
  [C.heave, CHEST.from],
  [C.heave + 0.75, CHEST.from - 0.62],
  [C.heave + 1.02, CHEST.from - 0.66],
  [C.heave + 1.75, CHEST.to + 0.1],
  [C.heave + 1.9, CHEST.to + 0.09],
  [C.wedged, CHEST.to],
]);
export const chestAt = (t) => slid(t);

const { door } = FLAT;
const hinge = [door.x - door.half + 0.01, HOUSE.hall.left - 0.1];
/** A point of the leaf: `r` from the hinges, `y` up, `out` towards the landing. */
export function leafPoint(angle, r, y, out) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [hinge[0] + r * c + out * s, UPPER + y, hinge[1] - r * s + out * c];
}
export const LEAF = 2 * door.half - 0.02;
/** A point of the glazed door of the building. */
export function entrancePoint(angle, r, y, out) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const z = HOUSE.door.z + HOUSE.door.half - 0.01;
  return [
    HOUSE.front - 0.08 - r * s + out * c,
    HOUSE.hall.level + y,
    z - r * c - out * s,
  ];
}

/* The dead man and his keys. */
export const MAN = { x: -9.66, z: -25.05, hip: 0.19 };
export const KEYS_AT = [-9.05, KERB + 0.02, -25.62];
export const KEY_VIEW = [0.02, -0.075, 0.37]; // In his gaze, label readable.
/** Where the ring is, which way the key points, how far the tag faces him. */
export function keysAt(t, gaze) {
  const lifted = smoother(C.take + 0.1, C.take + 0.95, t);
  const shown = gaze.point(KEY_VIEW);
  const kept = gaze.point([-0.17, -0.42, 0.3]);
  const aside = smoother(C.sign - 0.1, C.sign + 0.6, t);
  let at = lerp(KEYS_AT, lerp(shown, kept, aside), lifted);
  const held = lerp([0, 0, -1], gaze.vector([0.25, 0.15, 0.95]), lifted);
  // In the lock, turned, then out again.
  const lockAt1 = leafPoint(flatDoorAt(t), LEAF - 0.07, 0.94, 0.038);
  const near = smoother(C.key - 0.55, C.key - 0.12, t);
  const inside = smoother(C.key - 0.08, C.key + 0.2, t);
  const out = smoother(C.ajar + 0.0, C.ajar + 0.25, t);
  const away = smoother(C.ajar + 0.22, C.ajar + 0.75, t);
  const gap = mix(0.1, 0.033, inside) + 0.07 * out;
  const before = [lockAt1[0], lockAt1[1], lockAt1[2] + gap];
  const k = near * (1 - away);
  at = lerp(at, before, k);
  return {
    at,
    dir: lerp(held, [0, 0, -1], k),
    face: lifted * (1 - k),
    turn: lockAt(t) * inside * (1 - out),
    lifted,
    inLock: k,
    gone: t > 65.4,
  };
}
export const clampTurn = (v) => clamp(v, 0, 1);
