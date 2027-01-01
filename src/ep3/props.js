import {
  clamp,
  mix,
  noise,
  pulse,
  smooth,
  smoother,
  track,
} from "../animations/curves.js";
import {
  BAR_HOME,
  LOAD,
  RACK,
  SHOP,
  STORE,
} from "../environments/shop-plan.js";
import { flow } from "../actors/route.js";
import { STREET } from "../environments/stairs-plan.js";
import { CUES } from "./cues.js";

// Doors, the loose shelf, its load: absolute functions of time.
export const FLOOR = SHOP.floor;

/** The street door swings outwards and falls shut behind the last of them. */
export const streetDoorAt = (t) =>
  track(
    [
      [CUES.exit, 0],
      [CUES.exit + 0.75, 1.25],
      [CUES.exit + 1.5, 1.45],
      [CUES.exit + 3.4, 1.0],
      [CUES.exit + 4.4, 1.35],
      [30, 1.35],
    ],
    t,
  );
export const shopDoorAt = (t) =>
  track(
    [
      [CUES.shop + 0.1, 0],
      [CUES.shop + 0.75, 1.0],
      [CUES.shop + 1.1, 1.22],
      [CUES.close, 1.18],
      [CUES.close + 1.05, 0],
    ],
    t,
  );
export const boltAt = (t) =>
  1.45 * smoother(CUES.bolt + 0.1, CUES.bolt + 0.4, t);
/** The bell on its spring: struck by the door, both ways. */
export const bellAt = (t) => {
  const ring = (at, force) =>
    t < at ? 0 : force * Math.exp(-(t - at) * 1.9) * Math.sin((t - at) * 21);
  return ring(CUES.bell, 0.6) + ring(CUES.close + 0.55, 0.22);
};
export const storeDoorAt = (t) =>
  0.42 +
  0.03 * pulse(t, CUES.noise + 0.05, 0.05, 0.6) +
  1.05 * smoother(CUES.push, CUES.push + 1.5, t);

/** The carton that gives him away. */
export function looseAt(t) {
  const fall = clamp((t - CUES.carton) / 0.42, 0, 1);
  const slip = smooth(CUES.noise, CUES.carton, t);
  const hop = pulse(t, CUES.carton + 0.55, 0.12, 0.2);
  return {
    position: [
      -22.98 + 0.12 * slip + 0.64 * fall,
      FLOOR + mix(1.22, 0.12, fall * fall) + 0.05 * hop,
      -0.4 + 0.1 * fall,
    ],
    rotation: [-1.57 * fall * fall, 0.3 + 0.4 * fall, 0.25 * hop],
  };
}

// Pulled: it resists, comes back, gives a little, then goes past its balance.
const PULLED = flow([
  [CUES.pull, 0],
  [CUES.pull + 0.1, 0.035],
  [CUES.pull + 0.24, 0.022],
  [CUES.pull + 0.45, 0.055],
  [CUES.pull + 0.7, 0.115],
  [CUES.pull + 0.9, 0.2],
  [CUES.pull + 1.1, 0.345],
  [CUES.strike, 0.52],
]);
/** Lean of the loose shelf, in radians: 0 upright, π/2 flat on the floor. */
const REST = 1.3;
export function leanAt(t) {
  const { shoulder, pull, strike, crash } = CUES;
  if (t < shoulder) return 0;
  const u = t - shoulder;
  // Knocked, it rocks on its feet and never goes back past upright.
  const rock =
    0.075 *
    Math.exp(-u * 0.75) *
    Math.abs(Math.sin(u * 3.9)) *
    (1 - smooth(pull - 0.25, pull, t));
  if (t < pull) return rock;
  if (t < strike) return rock + PULLED(t);
  if (t < crash) {
    // It meets him, hesitates, and takes him down with it.
    const w = (t - strike) / (crash - strike);
    return mix(0.52, REST, 0.35 * w + 0.65 * w * w);
  }
  const v = t - crash;
  return REST - 0.09 * Math.exp(-v * 6) * Math.abs(Math.sin(v * 15));
}

/** Its feet skid on the concrete as soon as it really leans. */
export const skidOf = (lean) => -0.07 * smooth(0.06, 0.24, lean);
/** A point of the shelf, given in its own frame, once it leans. */
export function onRack(lean, [x, y, z]) {
  return [
    RACK.x + x,
    FLOOR + y * Math.cos(lean) - z * Math.sin(lean),
    RACK.z + skidOf(lean) + y * Math.sin(lean) + z * Math.cos(lean),
  ];
}

// Where the load ends up: [leaves at this lean, x, z, turn, on its side, by].
// `by`: the one it hits on its way down.
// null: caught between the shelf and the floor, it follows the shelf.
const LANDS = [
  null,
  null,
  null,
  [0.62, -22.95, -1.5, 0.5, 1],
  null,
  null,
  [0.5, -23.1, -1.05, 1.1, 1],
  [0.52, -23.4, -0.45, 0.3, 2],
  [0.46, -20.15, -0.3, 0.35, 1],
  [0.24, -23.3, -1.75, 2.0, 2, [-22.3, 1.5, -1.12]],
  [0.2, -20.62, -0.16, 1.2, 2, [-21.9, 1.42, -1.0]],
  [0.04, -20.35, -0.8, 0.6, 1], // The one that falls when he bumps into it.
];
const leaves = LANDS.map((land, i) => {
  if (!land) return Infinity;
  if (i === 11) return CUES.shoulder + 0.22;
  let t = CUES.pull;
  while (leanAt(t) < land[0]) t += 0.005;
  return t;
});
export function cartonAt(i, t) {
  const [tier, x, z, [w, h, d]] = LOAD[i];
  const lean = leanAt(t);
  // On its shelf, sliding forward as soon as that tilts.
  const slide = clamp(lean - 0.1, 0, 0.5) * (LANDS[i] ? 0.45 : 0.15);
  const home = (at) => {
    const a = leanAt(at);
    const s = clamp(a - 0.1, 0, 0.5) * 0.45;
    return onRack(a, [x, RACK.tiers[tier] + h / 2, z + s]);
  };
  const off = leaves[i];
  const land = LANDS[i];
  if (t < off || !land)
    return {
      position: onRack(lean, [x, RACK.tiers[tier] + h / 2, z + slide]),
      rotation: [lean, 0, 0],
    };
  const from = home(off);
  const [, lx, lz, turn, tip, by] = land;
  // Thrown on a quarter turn: its height is then its depth.
  const rest = tip === 1 ? d / 2 : h / 2;
  // His head or his shoulder first; only then the floor.
  const met = by && 0.17;
  const through = by && clamp((t - off) / met, 0, 1);
  if (by) {
    const hit = [by[0], FLOOR + by[1], by[2]];
    if (through < 1)
      return {
        position: from.map((v, k) => mix(v, hit[k], through ** 1.3)),
        rotation: [leanAt(off) + 0.35 * through, 0.25 * turn * through, 0],
        lands: 0,
      };
    from.splice(0, 3, ...hit);
  }
  const begin = off + (met ?? 0);
  const tilted = leanAt(off) + (by ? 0.35 : 0);
  const height = from[1] - FLOOR - rest;
  const time = Math.sqrt((2 * Math.max(0.05, height)) / 9.81) + 0.05;
  const u = clamp((t - begin) / time, 0, 1);
  const after = Math.max(0, t - begin - time);
  const hop = 0.07 * Math.exp(-after * 7) * Math.abs(Math.sin(after * 13));
  const skid = 1 - Math.exp(-after * 6);
  const go = 0.86 * u + 0.14 * skid;
  const spin = mix(tilted, tip * (Math.PI / 2), smooth(0, 1, u));
  return {
    position: [
      mix(from[0], lx, go),
      FLOOR +
        rest +
        height * (1 - u * u) +
        (by ? 0.22 * u * (1 - u) : 0) +
        (u >= 1 ? hop : 0),
      mix(from[2], lz, go),
    ],
    rotation: [spin, turn * mix(by ? 0.25 : 0, 1, smooth(0, 1, u)), 0.25 * hop],
    lands: begin + time,
  };
}
/** Moments when two of them hit him first. */
export const knocks = LANDS.flatMap((land, i) =>
  land?.[5] ? [leaves[i] + 0.17] : [],
);
/** Moments when cartons hit the floor, for the sound. */
export const landings = LANDS.flatMap((land, i) =>
  land ? [{ at: cartonAt(i, 79).lands, x: land[1], z: land[2], i }] : [],
);

/** The bar where it waits: held end up, against the broken unit. */
const { low, high } = BAR_HOME;
const run = low.map((v, i) => v - high[i]);
const far = Math.hypot(...run);
export const barHome = {
  dir: run.map((v) => v / far),
  at: high.map((v, i) => v + (0.13 * run[i]) / far + (i === 1 ? FLOOR : 0)),
};
export const tubeAt = (t) => {
  // Tries to start, sulks, tries again.
  const beat = noise(Math.floor(t * 17), 7);
  const sulk = noise(t * 0.9, 12) > 0.25;
  return sulk ? (beat > 0.1 ? 1 : 0.25) : 1;
};
export const storeLightAt = (t) =>
  1 -
  0.55 * pulse(t, CUES.crash + 0.03, 0.03, 0.4) -
  0.25 *
    (noise(Math.floor(t * 11), 3) > 0.62 ? 1 : 0) *
    smooth(CUES.crash, CUES.crash + 0.2, t) *
    (1 - smooth(64, 66, t));
export const HALL_Y = STREET.hall;
export { STORE };
