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

// Outside, two storeys down: Adam's front steps, the road, the shop opposite.
export const STREET = {
  hall: -2 * FLOOR,
  door: -3.3,
  steps: { from: -3.62, tread: 0.3, count: 3 },
  pavement: -6.06,
  road: -6.2,
  kerbs: [-5.4, -12.8],
};
function outside(x, sharp) {
  const { hall, pavement, road, steps, kerbs } = STREET;
  const down = (steps.from - x) / steps.tread;
  const k = sharp
    ? clamp(Math.floor(down) + 1, 0, steps.count)
    : clamp(down + 0.5, 0, steps.count);
  if (x > -4.9) return hall + ((pavement - hall) * k) / steps.count;
  const edge = sharp ? 0.001 : 0.15;
  const inRoad =
    clamp((kerbs[0] - x) / edge + 0.5, 0, 1) *
    clamp((x - kerbs[1]) / edge + 0.5, 0, 1);
  return pavement + (road - pavement) * inRoad;
}

/** Height of the ground at (x, z), on the storey nearest to `near`. */
export function groundAt(x, z, near = 0, sharp = true) {
  if (x < STREET.door && near < -4) return outside(x, sharp);
  const up = z > WELL ? 1 : -1;
  const y = up * climbed(x, sharp);
  return y + FLOOR * Math.round((near - y) / FLOOR);
}
