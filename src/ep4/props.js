import {
  clamp,
  mix,
  noise,
  pulse,
  smooth,
  smoother,
} from "../animations/curves.js";
import { SHOP } from "../environments/shop-plan.js";
import { CORNER } from "../environments/staff-corner.js";
import { CUES as BEFORE } from "../ep3/cues.js";
import { leanAt, onRack } from "../ep3/props.js";
import { lerp } from "../pov/held.js";
import { CUES } from "./cues.js";

// What moves without him, and what he moves: absolute functions of time.
export const FLOOR = SHOP.floor;
const up = ([x, y, z]) => [x, y + FLOOR, z];
const LEAN = leanAt(BEFORE.end);

/** The small carton left on the back of the fallen shelf. */
export function smallAt(t) {
  const along = smoother(CUES.slip, CUES.thud - 0.28, t) ** 1.4;
  const from = onRack(LEAN, [0.34, mix(0.5, 0.02, along), -0.42 - 0.085]);
  const fall = clamp((t - (CUES.thud - 0.28)) / 0.28, 0, 1);
  const after = Math.max(0, t - CUES.thud);
  const hop = 0.035 * Math.exp(-after * 8) * Math.abs(Math.sin(after * 14));
  const skid = 1 - Math.exp(-after * 7);
  return {
    position: [
      from[0] + 0.05 * fall + 0.03 * skid,
      mix(from[1], FLOOR + 0.1, fall * fall) + hop,
      from[2] - 0.2 * fall - 0.1 * skid * (fall === 1 ? 1 : 0),
    ],
    rotation: [
      mix(LEAN - Math.PI / 2, -Math.PI / 2, smooth(0, 1, fall)),
      0.2 + 0.35 * fall + 0.08 * skid,
      0.3 * hop,
    ],
  };
}

const FALL = Math.sqrt((2 * CORNER.leak.from) / 9.81);
// One every 3.1 s or so, and one exactly when he listens.
export const DROPS = Array.from(
  { length: 29 },
  (_, i) => CUES.drop + (i - 17) * 3.1 + (i === 17 ? 0 : 0.35 * noise(i, 21)),
);
/** The leak: how ripe the next drop is, where the falling one is. */
export function dripAt(t) {
  const next = DROPS.find((at) => at >= t) ?? 999;
  const last = DROPS.findLast((at) => at < t) ?? -9;
  const falling = t > next - FALL;
  const u = falling ? t - (next - FALL) : 0;
  return {
    swell: falling ? 0.1 : smooth(next - FALL - 1.6, next - FALL, t),
    height: falling ? CORNER.leak.from - 4.905 * u * u : null,
    speed: (9.81 * u) / 7,
    since: t - last,
  };
}

/** 0–1: how far the slip of paper is lifted by the air under the door. */
export const draughtAt = (t) =>
  clamp(
    0.16 +
      0.1 * noise(t * 0.8, 41) +
      0.75 * pulse(t, CUES.slipOfPaper - 0.15, 0.3, 0.7) +
      0.35 * pulse(t, CUES.slipOfPaper + 0.45, 0.2, 0.6) +
      0.3 * pulse(t, 31, 0.5, 1),
    0,
    1,
  );

/* ---- The bag: on its hook, in his hand, on the crate --------------------- */
const HOOK = up(CORNER.hook);
const REST = up(CORNER.rest);
const swingAfter = (t, at, force, rate = 6.3, calm = 1.5) =>
  t < at ? 0 : force * Math.exp(-(t - at) * calm) * Math.sin((t - at) * rate);
export function bagAt(t) {
  const { grab, lift, set, zip, zipped, bottle, inside } = CUES;
  // Off the hook, then it drops a little: it weighs something.
  const off = smoother(lift, lift + 0.32, t);
  const over = smoother(lift + 0.28, set - 0.12, t);
  const down = smoother(set - 0.35, set + 0.05, t);
  const carry = lerp(
    [
      HOOK[0] - 0.13,
      HOOK[1] + 0.05 - 0.07 * pulse(t, lift + 0.2, 0.18, 0.35),
      HOOK[2] + 0.04,
    ],
    [REST[0], REST[1] + 0.13, REST[2]],
    over,
  );
  const held = lerp(HOOK, carry, off);
  // The arc of an arm, not a straight line.
  held[0] -= 0.05 * Math.sin(Math.PI * over);
  const at = lerp(held, REST, down);
  const sag =
    0.22 +
    0.55 * smooth(set - 0.02, set + 0.14, t) +
    0.3 * pulse(t, set, 0.08, 0.35) +
    0.14 * smooth(inside - 0.12, inside + 0.06, t);
  const standing = smooth(set - 0.06, set + 0.1, t);
  at[1] -= 0.012 * standing;
  return {
    at,
    yaw: -Math.PI / 2 + 0.2 * Math.sin(Math.PI * over) + 0.06 * down,
    swing: [
      (1 - standing) *
        (0.03 * noise(t * 0.7, 61) * (t < grab ? 0.3 : 1) +
          swingAfter(t, lift + 0.12, 0.2)) -
        0.05 * standing * pulse(t, set, 0.1, 0.4) +
        0.03 * pulse(t, zip, 0.2, 0.9),
      (1 - standing) * swingAfter(t, lift + 0.34, -0.3, 5.9) +
        0.035 * pulse(t, zip - 0.05, 0.15, 1.0),
    ],
    zip: smoother(zip, zipped, t),
    gape: clamp(
      0.45 * smooth(zip, zipped, t) +
        0.55 * smooth(zipped - 0.1, zipped + 0.35, t) +
        0.25 * pulse(t, bottle + 0.75, 0.2, 0.4),
      0,
      1,
    ),
    sag,
  };
}

/* ---- The bottle: from the crates into the bag ---------------------------- */
const STOOD = up(CORNER.bottle);
const BOTTOM = REST[1] - 0.43;
export function bottleAt(t) {
  const { bottle, inside } = CUES;
  const off = smoother(bottle, bottle + 0.38, t);
  const over = smoother(bottle + 0.2, inside - 0.33, t);
  const into = smoother(inside - 0.45, inside - 0.1, t);
  const gone = clamp((t - (inside - 0.1)) / 0.12, 0, 1);
  const above = [REST[0] + 0.0, REST[1] + 0.07, REST[2] - 0.02];
  const at = lerp(
    [STOOD[0] - 0.04 * off, STOOD[1] + 0.16 * off, STOOD[2] + 0.04 * off],
    above,
    over,
  );
  at[0] -= 0.03 * Math.sin(Math.PI * over);
  at[1] += 0.04 * Math.sin(Math.PI * over) - 0.21 * into;
  at[1] = mix(at[1], BOTTOM, gone * gone);
  return {
    at,
    tilt: [
      0.16 * Math.sin(Math.PI * over) +
        0.03 * noise(t * 3, 71) * off * (1 - gone),
      0.4 * over,
      -0.14 * Math.sin(Math.PI * over),
    ],
  };
}

/** The window takes two blows, and does not break. */
export function glassAt(t) {
  const hit = (at, force) =>
    t < at ? 0 : force * Math.exp(-(t - at) * 9) * Math.sin((t - at) * 95);
  return hit(CUES.shock, 0.004) + hit(CUES.last, 0.009);
}

/** Which way the bottle points: [x, y, z]. */
export function bottleAxis([a, b, c]) {
  const [x, y, z] = [
    -Math.sin(c),
    Math.cos(a) * Math.cos(c),
    Math.sin(a) * Math.cos(c),
  ];
  return [
    x * Math.cos(b) + z * Math.sin(b),
    y,
    -x * Math.sin(b) + z * Math.cos(b),
  ];
}
