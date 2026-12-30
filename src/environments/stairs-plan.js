// The stairwell as numbers only: shared by the scenery, the feet of everyone
// who climbs it, and the tests. Adam's landing is level 0 and +y is up.
import { clamp } from "../animations/curves.js";

export const FLOOR = 2.8;
export const RISERS = 8;
export const RISE = FLOOR / 2 / RISERS;
export const TREAD = 0.28;
export const LANDING = { left: 2.6, right: -1.35, front: 7.48, back: 9.72 };
export const TURN = LANDING.left + (RISERS - 1) * TREAD; // Half-landing starts.
export const END = TURN + 1.36;
export const WELL = 8.6; // The rail: down on his side of it, up beyond.

/** Climbed since the landing's level, along one flight. `sharp`: real steps. */
function climbed(x, sharp) {
  if (x <= LANDING.left) return 0;
  const run = (x - LANDING.left) / TREAD;
  return sharp
    ? RISE * Math.min(RISERS, Math.floor(run) + 1)
    : clamp(RISE * (run + 0.5), 0, FLOOR / 2);
}

/** Height of the ground at (x, z), on the storey nearest to `near`. */
export function groundAt(x, z, near = 0, sharp = true) {
  const up = z > WELL ? 1 : -1;
  const y = up * climbed(x, sharp);
  return y + FLOOR * Math.round((near - y) / FLOOR);
}
