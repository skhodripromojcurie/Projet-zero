import {
  clamp,
  mix,
  noise,
  pulse,
  smooth,
  smoother,
  track,
} from "../animations/curves.js";
import { SHOP } from "../environments/shop-plan.js";
import { CORNER } from "../environments/staff-corner.js";
import { DRAWER } from "../environments/survival-kit.js";
import { PACK_STANDS } from "../environments/backpack.js";
import { PASSAGE, SERVICE } from "../environments/exit-plan.js";
import { CUES as BEFORE } from "../ep4/cues.js";
import { bagAt as lastBag, bottleAt as lastBottle } from "../ep4/props.js";
import { shiver } from "../environments/shatter.js";
import { lerp } from "../pov/held.js";
import { BLOWS, CUES } from "./cues.js";

// Everything that moves and is not alive: absolute functions of time.
export const FLOOR = SHOP.floor;
export const up = ([x, y, z]) => [x, y + FLOOR, z];

/* ---- The window ------------------------------------------------------------ */
const { from, to, low } = SHOP.window;
const middle = (from + to) / 2;
/** Hidden above by the shutter: the glass that matters stops there. */
export const PANES = [
  {
    from,
    to: middle + 0.025,
    low,
    high: SHOP.window.high,
    hit: [-2.72, 1.3],
    breaks: CUES.break,
    seed: 11,
    count: 125,
  },
  {
    from: middle - 0.025,
    to,
    low,
    high: SHOP.window.high,
    hit: [-3.7, 1.22],
    breaks: CUES.second_pane,
    seed: 23,
    count: 100,
  },
];
/** Where it starts: the corner between the upright and the shutter. */
export const ORIGIN = [middle + 0.04, 1.77];
export function crackAt(t) {
  // Each blow pushes the crack further, then it rests.
  const steps = BLOWS.filter(([at]) => at < CUES.break);
  const grown = steps.reduce(
    (sum, [at, force], i) =>
      sum +
      (i ? 0.035 + 0.05 * force : 0.4) *
        smooth(at, at + 0.14, t) *
        (i > 11 ? 1.5 : 1),
    0,
  );
  const white = track(
    [
      [0, 0],
      [CUES.hit, 0.02],
      [16, 0.1],
      [24, 0.22],
      [28.4, 0.32],
      [28.8, 0.5],
      [31, 0.62],
      [CUES.step, 0.78],
      [CUES.break, 1],
    ],
    t,
  );
  const pressed = smooth(CUES.step - 0.4, CUES.break - 0.2, t);
  return {
    radius: grown + 0.06 * smooth(CUES.hit + 0.5, CUES.step, t) * (t / 10),
    white,
    second: smooth(20, 36, t) * 0.8,
    bow: shiver(t, BLOWS) + 0.012 * pressed + 0.01 * pressed ** 4,
  };
}
/** The sweets stand in the way of what flies in: [end facing the window]. */
export const shelfStops = (z, y) =>
  z > -3.03 && z < -2.47 && y < 1.3 ? -15.39 : -Infinity;

/* ---- Doors ------------------------------------------------------------------ */
export const INNER = { x: -19.66, z: -0.57, width: 0.86 };
const KNOCKS = [45.9, 46.9, 48.6, 50.9, 53.9, 56.0, 59.1, 61.8, 64.6, 65.9];
export const knocks = KNOCKS;
export const innerDoorAt = (t, opened) => {
  const shaken = KNOCKS.reduce(
    (sum, at) => sum + 0.022 * pulse(t, at, 0.025, 0.16),
    0,
  );
  const closing = track(
    [
      [CUES.slam, opened],
      [CUES.slam + 0.3, opened * 0.72],
      [CUES.latched, 0],
    ],
    t,
  );
  const burst =
    1.32 * smooth(CUES.burst, CUES.burst + 0.28, t) -
    0.12 * pulse(t, CUES.burst + 0.28, 0.1, 0.5);
  return closing + shaken + burst;
};
export const serviceDoorAt = (t) =>
  1.42 * smoother(CUES.push + 0.1, CUES.push + 1.1, t) -
  0.05 * pulse(t, CUES.push + 1.05, 0.1, 0.5);
/** It gives a little, sticks, then goes with his weight. */
export const exitDoorAt = (t) =>
  0.035 * pulse(t, CUES.panic + 0.12, 0.1, 0.35) +
  0.05 * smooth(CUES.shoulder - 0.04, CUES.shoulder + 0.05, t) +
  1.42 * smoother(CUES.shoulder + 0.05, CUES.out - 0.05, t) -
  1.47 * smoother(CUES.close + 0.1, CUES.closed, t) +
  0.008 * pulse(t, CUES.blow, 0.03, 0.14) +
  0.009 * pulse(t, CUES.last, 0.03, 0.14);
/** The red bar goes in by three centimetres. */
export const panicBarAt = (t) =>
  0.03 *
  (smoother(CUES.panic - 0.05, CUES.panic + 0.12, t) *
    (1 - smoother(CUES.panic + 0.55, CUES.panic + 0.75, t)) +
    smoother(CUES.shoulder - 0.25, CUES.shoulder - 0.05, t) *
      (1 - smoother(CUES.out - 0.1, CUES.out + 0.1, t)));
export const SERVICE_HINGE = [
  SERVICE.x - 0.075,
  SERVICE.z + SERVICE.half - 0.005,
];
export const EXIT_X = PASSAGE.back - 0.12;

/** The carton he trips on slides away from the door. */
export function strayAt(t, rest) {
  const u = smoother(CUES.trip, CUES.trip + 0.5, t);
  const [x, y, z] = rest.position;
  const [a, b, c] = rest.rotation;
  return {
    position: [mix(x, -20.02, u), y, mix(z, -1.84, u)],
    rotation: [a, b + 0.5 * u, c],
  };
}

/* ---- The drawer and what was in it ------------------------------------------ */
export const DRAWER_AT = up([-17.385, 0.86, -3.72]);
export const drawerAt = (t) =>
  DRAWER.run * smoother(CUES.pull, CUES.pull + 0.6, t) -
  0.006 * pulse(t, CUES.pull + 0.55, 0.06, 0.2);
/** Where things lie: [depth, across] from the middle of its front. */
const LAY = {
  kit: [0.12, 0.115],
  torch: [0.14, -0.19],
  knife: [0.1, -0.1],
  batteries: [0.1, -0.035],
  lighter: [0.2, -0.02],
  bars: [0.25, -0.09],
};
const RISE = {
  kit: 0,
  torch: 0.022,
  knife: 0.006,
  batteries: 0.008,
  lighter: 0.006,
  bars: 0.009,
};
export const inDrawer = (id, t) => {
  const [deep, across] = LAY[id];
  return [
    DRAWER_AT[0] - drawerAt(t) + deep,
    DRAWER_AT[1] - 0.052 + RISE[id],
    DRAWER_AT[2] + across,
  ];
};

/* ---- The bag ---------------------------------------------------------------- */
export const STOOL = [-17.72, 0, -2.98];
export const ON_STOOL = up([STOOL[0], 0.6 + PACK_STANDS - 0.012, STOOL[2]]);
export const ON_CRATE = lastBag(BEFORE.end).at;
void CORNER;
const MOUTH = lerp(ON_STOOL, ON_STOOL, 0);
/** From the drawer to the bag: up, across, in. */
export function passage(id, t, take, drop) {
  const from = inDrawer(id, t);
  const lift = smoother(take, take + 0.35, t);
  const over = smoother(take + 0.22, drop - 0.16, t);
  const into = clamp((t - (drop - 0.16)) / 0.3, 0, 1);
  const above = [MOUTH[0] - 0.01, MOUTH[1] + 0.05, MOUTH[2] - 0.03];
  const at = lerp([from[0], from[1] + 0.2 * lift, from[2]], above, over);
  at[1] += 0.05 * Math.sin(Math.PI * over) - 0.36 * into * into;
  return { at, lift, over, into, gone: into >= 1 };
}
/** The kit stops in front of him on the way. */
export const KIT_VIEW = up([-17.77, 1.2, -3.43]);
export function kitAt(t) {
  const { kit, open, shut, stow } = CUES;
  const from = inDrawer("kit", t);
  const rise = smoother(kit, kit + 0.3, t);
  const near = smoother(kit + 0.15, open - 0.25, t);
  const over = smoother(shut + 0.3, stow - 0.2, t);
  const into = clamp((t - (stow - 0.18)) / 0.3, 0, 1);
  const above = [MOUTH[0], MOUTH[1] + 0.09, MOUTH[2]];
  const at = lerp(
    lerp([from[0], from[1] + 0.16 * rise, from[2]], KIT_VIEW, near),
    above,
    over,
  );
  at[1] +=
    0.006 * noise(t * 1.3, 91) * near * (1 - over) +
    0.05 * Math.sin(Math.PI * over) -
    0.36 * into * into;
  return {
    at,
    yaw: -Math.PI / 2 + 0.05 * noise(t * 0.8, 92) * near * (1 - over),
    tilt: 0.5 * near * (1 - over) + 1.35 * over,
    open:
      smoother(open, open + 0.55, t) *
      (1 - smoother(shut - 0.25, shut + 0.1, t)),
    gone: into >= 1,
  };
}
/** Bottle: where it was left, inside the bag wherever that goes. */
const IN_BAG = (() => {
  const [b, w] = [lastBag(BEFORE.end).at, lastBottle(BEFORE.end)];
  return { from: w.at.map((v, i) => v - b[i]), tilt: w.tilt };
})();
export const bottleIn = (bag) => ({
  at: bag.at.map((v, i) => v + IN_BAG.from[i]),
  tilt: IN_BAG.tilt,
});
export { middle as UPRIGHT_Z };
