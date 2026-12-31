import { clamp, mix, noise, smooth, track } from "../animations/curves.js";
import { CUES } from "./cues.js";

// The emergency block above the neighbour's door is on its last battery. It
// goes out when it matters most. Absolute functions of time.

/** Seconds in the dark: [from, to]. It stammers before coming back. */
export const OUTAGES = [
  [31.0, 31.12],
  [33.35, 33.5],
  [39.72, 40.27], // He was bent double; when it comes back, he is looking.
  [CUES.hit + 0.02, CUES.hit + 0.1],
  [57.9, 58.05],
  [CUES.thud + 0.04, CUES.thud + 0.32],
  [CUES.thud2 + 0.05, CUES.thud2 + 0.2],
  [CUES.cry - 0.02, 70.85],
  [72.55, 73.15],
  [74.35, 74.55],
  [75.55, 75.85],
  [CUES.lunge + 0.12, CUES.lunge + 0.36],
  [CUES.lunge + 0.62, CUES.lunge + 0.74],
  [CUES.lunge + 0.94, CUES.lunge + 1.02],
];

/** 0: out; 1: as bright as it still can be. */
export function lampAt(t) {
  const battery = track(
    [
      [0, 1],
      [55, 1],
      [62, 0.72],
      [CUES.end, 0.72],
      [CUES.end + 12, 0.9],
    ],
    t,
  );
  let level = battery * (0.94 + 0.06 * noise(t * 9, 17));
  for (const [from, to] of OUTAGES) {
    if (t < from || t > to + 0.35) continue;
    if (t < to) level *= 0.02;
    else {
      // Two or three tries before it catches.
      const u = t - to;
      const tries = u < 0.06 ? 1 : u < 0.13 ? 0.15 : u < 0.19 ? 0.8 : 0.45;
      level *= mix(tries, 1, smooth(0.2, 0.35, u));
    }
  }
  return clamp(level, 0, 1);
}
