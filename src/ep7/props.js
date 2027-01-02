import { mix, pulse, smoother } from "../animations/curves.js";
import { FLAT, UPPER } from "../environments/residence-plan.js";
import { lerp, unit } from "../pov/held.js";
import { CUES as C } from "./cues.js";

// The table he pulled close to the sofa, and what stands on it.
const TABLE = { x: -12.5, z: -31.87, top: 0.4075 };
export const onTable = ([x, y, z]) => [
  TABLE.x + x,
  UPPER + TABLE.top + y,
  TABLE.z + z,
];
export const TABLE_SHIFT = -0.32;
export const BOTTLE_AT = onTable([0.425, 0, -0.16]);
export const PHOTO_AT = onTable([0.22, 0, -0.17]);
export const SNACK_AT = onTable([0.33, 0.009, -0.13]);
export const TORCH_AT = onTable([0.06, 0.05, 0.16]);
export const BAR_AT = onTable([0.18, 0.011, -0.01]);
export const MOUTH = [0, -0.17, 0.11];

const between = (a, b, c, d, t) => smoother(a, b, t) * (1 - smoother(c, d, t));

/** The chocolate bar: in his left hand, to his mouth, then put down. */
export function snackAt(t, gaze) {
  const bitten = t > C.bite + 0.08;
  const held = gaze.point([-0.04, -0.13, 0.33]);
  const low = gaze.point([-0.3, -0.42, 0.28]);
  const up = between(
    C.bite - 0.5,
    C.bite - 0.02,
    C.bite + 0.2,
    C.bite + 0.7,
    t,
  );
  const rest = smoother(C.grab - 0.35, C.grab + 0.25, t);
  let at = lerp(lerp(held, gaze.point(MOUTH), up), low, rest);
  let dir = unit(
    lerp(gaze.vector([0.25, 0.94, 0.1]), gaze.vector([0, 0.45, -0.9]), up),
  );
  const down = smoother(C.drop - 0.75, C.drop, t);
  at = lerp(at, SNACK_AT, down);
  dir = unit(lerp(dir, [0.12, 0, 1], down));
  return {
    at,
    dir,
    down,
    bitten,
    // The wrapper comes down by jerks.
    open:
      0.45 * smoother(C.tear, C.tear + 0.2, t) +
      0.55 * smoother(C.tear + 0.45, C.tear + 0.7, t),
  };
}

const UP = [0, 1, 0];
/** The bottle: where its base is, and which way its neck points. */
export function bottleAt(t, gaze) {
  const lifted = between(C.grab, C.grab + 0.55, C.stand - 0.5, C.stand, t);
  const drunk = between(C.drink - 0.45, C.drink, C.drunk, C.drunk + 0.45, t);
  const neck = gaze.vector(unit([-0.1, -0.3, -0.95]));
  const mouth = gaze.point([0, -0.11, 0.1]);
  const drinking = mouth.map((v, i) => v - 0.31 * neck[i]);
  const carried = gaze.point([0.13, -0.36, 0.36]);
  return {
    at: lerp(BOTTLE_AT, lerp(carried, drinking, drunk), lifted),
    axis: unit(lerp(UP, neck, drunk * lifted)),
    lifted,
    drunk,
    level: 1 - 0.12 * smoother(C.drink, C.drunk, t),
  };
}

/** The frame in his right hand; it stands on its foot before and after. */
export function photoAt(t, gaze) {
  const up = between(C.photo + 0.05, C.photo + 0.85, C.laid - 0.75, C.laid, t);
  return {
    at: lerp(PHOTO_AT, gaze.point([0.015, -0.16, 0.36]), up),
    up: unit(lerp([0, Math.cos(0.2), Math.sin(0.2)], gaze.vector(UP), up)),
    // Towards his eyes.
    face: unit(
      lerp([0, Math.sin(0.2), -Math.cos(0.2)], gaze.vector([0, 0.05, -1]), up),
    ),
    lifted: up,
  };
}

/** Power of the torch: it dies under his thumb. */
export const torchAt = (t) =>
  (t < C.dark ? 1 : 0) * (1 - 0.05 * pulse((t + 3) % 11, 2, 0.05, 0.1));

/* The curtain: a gap to begin with, then the half he draws. */
export const GAP = 0.06;
export const partedAt = (t) =>
  0.27 *
  smoother(C.part, C.parted, t) *
  (1 - smoother(C.hide, C.hide + 0.35, t));
const WIDE = Math.abs(
  (FLAT.window.from + FLAT.window.to) / 2 + 0.02 - (FLAT.window.to - 0.3),
);
export const edgeAt = (t, y = 1.42) => [
  FLAT.front - 0.14,
  UPPER + y,
  FLAT.window.to - 0.3 + WIDE * (1 - 0.72 * (GAP + partedAt(t))),
];
export const stirAt = (t) =>
  0.012 * Math.sin(t * 1.1) +
  0.05 * pulse(t, C.hide + 0.1, 0.1, 0.9) * Math.sin(t * 9) +
  mix(0, 0.01, smoother(C.part, C.parted, t));
