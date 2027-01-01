import {
  blinks,
  clamp,
  mix,
  noise,
  pulse,
  smooth,
  smoother,
  track,
} from "../animations/curves.js";
import { createRoute, flow } from "../actors/route.js";
import { CUES as BEFORE } from "../ep2/cues.js";
import {
  gazeAt as lastGaze,
  sampleEpisode as lastEpisode,
} from "../ep2/timeline.js";
import { fist, gazeFrame, lerp, pinch, unit } from "../pov/held.js";
import { createWalker, timeWords } from "../pov/take.js";
import { BAR_HOME, RACK, SHOP } from "../environments/shop-plan.js";
import { WELL } from "../environments/stairs-plan.js";
import { CAPTIONS, CUES, DURATION } from "./cues.js";
import {
  DEAD_HAND,
  firstAt,
  packAt,
  runnerAt,
  stoopedAt,
  workerHead,
} from "./people.js";
import {
  barHome,
  bellAt,
  boltAt,
  cartonAt,
  FLOOR,
  leanAt,
  looseAt,
  onRack,
  shopDoorAt,
  storeDoorAt,
  storeLightAt,
  streetDoorAt,
  tubeAt,
} from "./props.js";
export { CAPTIONS, CUES, DURATION, SHOTS } from "./cues.js";

// Épisode 3, through Adam's eyes: one take, from the very last image of
// episode 2 to his first level. Every value is an absolute function of time.
const LAST = lastEpisode(BEFORE.end - 0.001);
const START = LAST.camera;
const EYES = 1.62;

/* ---- The run: down two storeys, out, across the street ------------------- */
const WAY = [
  [START.path[0], START.path[2]],
  [0.48, 8.62],
  [1.6, 8.52],
  [2.6, 8.12],
  [3.6, 8.36],
  [4.5, 8.3],
  [5.05, 8.65],
  [4.5, 9.12],
  [2.6, 9.12],
  [1.95, 8.72],
  [2.6, 8.14],
  [4.5, 8.06],
  [5.05, 8.6],
  [4.5, 9.12],
  [2.6, 9.12],
  [1.0, 8.8],
  [-2.62, 8.52],
  [-4.35, 8.45],
  [-4.75, 7.9],
  [-4.95, 6.3],
  [-8.2, 3.2],
  [-11.8, 0],
  [-13.5, -1.0],
  [-14.32, -1.22],
];
// [time, rank on that way]: 3 is the top of the stairs, 13 the hall, 15 the door.
const RUN = [
  [0.25, 0],
  // Away from the one he pushes, and there he stays: his door is taken.
  [0.95, 0.9],
  [1.5, 1.0],
  [1.95, 1.95],
  [2.25, 2.95],
  [2.55, 4],
  [3.2, 5.9],
  [3.75, 7],
  [4.6, 8],
  [5.15, 9],
  [5.8, 10],
  [6.55, 10.75],
  [7.15, 10.95],
  [7.9, 11.8],
  [8.5, 13],
  [9.5, 14],
  [10.2, 15],
  [11.25, 15.93],
  [11.75, 16.1],
  [12.6, 17],
  [13.3, 17.75],
  [14.9, 18],
  [16.1, 18.95],
  [17.2, 19.3],
  [18.7, 20.4],
  [20.2, 21.3],
  [20.9, 22],
  [CUES.shop, 23],
];
const route = createRoute(WAY);
const reached = [0];
for (let i = 1; i < WAY.length; i++)
  reached.push(
    reached[i - 1] +
      Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1]),
  );
const far = reached.at(-1);
const run = flow(
  RUN.map(([t, rank]) => {
    const k = Math.min(Math.floor(rank), WAY.length - 2);
    return [
      t,
      (mix(reached[k], reached[k + 1], rank - k) * route.length) / far,
    ];
  }),
);
/** Height under his feet, without the notch of every step. */
const level = (d) => {
  let sum = 0;
  for (let k = -5; k <= 5; k++) sum += route.at(d + 0.07 * k).y;
  return sum / 11;
};

/* ---- Then the shop ------------------------------------------------------- */
const doorway = route.at(route.length);
const INSIDE = {
  x: [
    [22.1, doorway.x],
    [22.75, -14.4],
    [23.7, -15.75],
    [CUES.close, -15.95],
    [CUES.close + 1.1, -15.42],
    [26.4, -15.45],
    [CUES.hide, -17.55],
    [28.4, -17.92],
    [35.2, -17.92],
    [36.6, -18.05],
    [CUES.reach, -18.62],
    [CUES.take - 0.1, -18.84],
    [CUES.take + 0.35, -18.84],
    [CUES.identify, -18.2],
    [47.4, -18.15],
    [49.6, -18.6],
    [CUES.push - 0.05, -19.36],
    [51.7, -19.55],
    [52.3, -19.95],
    [CUES.shoe + 0.8, -20.75],
    [CUES.surge, -20.8],
    [CUES.surge + 0.5, -20.55],
    // Half a step back, the blow, his elbows, then all his weight into it.
    [CUES.shove - 0.3, -20.52],
    [CUES.shove, -20.6],
    [CUES.shove + 0.16, -20.5],
    [CUES.shove + 0.42, -20.72],
    [CUES.shove + 1.1, -20.44],
    [57.6, -20.43],
    [CUES.shoulder, -20.66],
    [59.6, -20.4],
    // The shelf does not come: he hangs all his weight on it.
    [CUES.pull - 0.1, -20.58],
    [CUES.pull + 0.24, -20.6],
    [CUES.pull + 0.85, -20.54],
    [CUES.strike + 0.05, -20.28],
    [62.6, -20.02],
    [73, -20.05],
    [77, -20.1],
  ],
  y: [
    [CUES.hide - 0.8, EYES],
    [CUES.hide + 0.25, 1.24],
    [CUES.hide + 0.55, 1.13],
    [CUES.hide + 0.95, 1.2],
    [CUES.pause, 1.18],
    [CUES.pause + 0.5, 1.09],
    [CUES.leave + 0.4, 1.1],
    [34.6, 1.13],
    [35.1, 1.24],
    [36.3, 1.58],
    [CUES.reach - 0.6, 1.56],
    // Low enough for his arm, and not up again before the bar.
    [CUES.take - 0.1, 1.0],
    [CUES.take + 0.35, 1.04],
    [CUES.identify, 1.6],
    [CUES.surge, 1.6],
    [CUES.surge + 0.4, 1.52],
    [CUES.shove, 1.55],
    [CUES.pull, 1.6],
    [CUES.pull + 0.5, 1.49],
    [CUES.strike, 1.54],
    [63, 1.56],
    [66, 1.6],
  ],
  z: [
    [22.5, doorway.z],
    [23.7, -1.42],
    [CUES.close, -1.5],
    [CUES.close + 1.1, -1.4],
    [26.4, -1.45],
    [27.1, -1.95],
    [28.4, -3.35],
    [35.2, -3.35],
    [36.6, -3.1],
    [CUES.reach, -2.05],
    [CUES.take + 0.1, -1.96],
    [CUES.identify, -2.0],
    [47.4, -1.9],
    [49.6, -1.25],
    [CUES.push + 0.1, -1.1],
    [52.2, -1.12],
    [CUES.surge, -1.12],
    [CUES.shove, -1.18],
    [CUES.shove + 0.9, -1.25],
    [57.6, -1.3],
    [CUES.shoulder, -1.62],
    [59.4, -1.42],
    [CUES.pull - 0.1, -1.6],
    [CUES.pull + 0.24, -1.62],
    [CUES.pull + 0.85, -1.5],
    [CUES.strike + 0.05, -1.32],
    [62.6, -1.38],
  ],
};
export function pathAt(t) {
  if (t < CUES.shop + 0.1) {
    const d = run(t);
    const { x, z } = route.at(d);
    const eyes = mix(START.path[1], EYES, smooth(0.3, 1.2, t));
    // The step he misses: his whole weight drops, then he catches himself.
    const drop =
      0.17 * pulse(t, CUES.miss, 0.16, 0.7) - 0.03 * pulse(t, 7.1, 0.2, 0.4);
    return [x, level(d) + eyes - drop, z];
  }
  return [track(INSIDE.x, t), FLOOR + track(INSIDE.y, t), track(INSIDE.z, t)];
}

/* ---- What he looks at ---------------------------------------------------- */
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Further along his way, `down` metres under his eyes. */
const ahead =
  (reach = 1.6, down = 0.55) =>
  (t) => {
    const { x, z } = route.at(run(t) + reach);
    return [x, pathAt(t)[1] - down, z];
  };
const head = (state, height, spare) => {
  if (!state) return spare;
  const [x, y, z] = state.position;
  return [x, y + height, z];
};
const chaser = (i) => (t) => head(packAt(t)[i], 1.5, [-13.8, -4.6, -9]);
const upright = (y) => (t) => onRack(leanAt(t), [RACK.length / 2, y, 0]);
const LOOKS = [
  [0, 0, () => lastGaze(BEFORE.end)],
  [0.05, 0.25, chaser(0)],
  // His door. Somebody is standing there.
  [0.42, 0.6, [0.98, 1.36, 7.75]],
  // No way in: down, then.
  [1.85, 0.55, [7.5, -1.6, 8.3]],
  [2.35, 0.65, ahead(1.6, 0.9)],
  [3.0, 0.5, ahead(1.3, 0.75)],
  [4.5, 0.6, ahead(1.4, 0.5)],
  [5.5, 0.5, ahead(1.5, 0.95)],
  // The wall, and his hand on it.
  [
    CUES.miss - 0.02,
    0.56,
    (t) => {
      const [x, y] = pathAt(t);
      return [x + 0.5, y - 0.3, 7.5];
    },
  ],
  [7.28, 0.62, [5.75, -3.15, 9.25]],
  [7.95, 0.65, ahead(1.3, 0.75)],
  [9.1, 0.7, ahead(2.2, 0.2)],
  [10.3, 0.6, [-7, FLOOR + 1.6, 8.2]],
  [11.8, 0.8, [-10.5, -4.9, 5.4]],
  [13.05, 0.9, [-9.2, -5.1, -1.2]],
  [CUES.scream, 0.7, (t) => head(runnerAt(t), 1.3, [-9, -4.7, -18])],
  [15.3, 0.75, [-6.6, -4.7, 1.0]],
  [CUES.back, 0.7, (t) => head(packAt(t)[1], 1.4, [-3.4, -4.6, 8.4])],
  // Back round by the same shoulder, not in a full circle.
  [17.0, 0.7, [-5.7, -4.6, -4]],
  [17.5, 0.85, [-14.9, FLOOR + 1.9, -2.2]],
  [18.35, 0.6, (t) => head(stoopedAt(t), 1.0, [-10.7, -5.3, 5.4])],
  [19.15, 0.8, [-14.95, FLOOR + 1.35, -1.3]],
  [CUES.shop - 0.45, 0.5, [-15.0, FLOOR + 1.15, -1.45]],
  [CUES.bell - 0.06, 0.4, [-15.3, FLOOR + 1.96, -1.25]],
  [23.0, 0.55, [-18.2, FLOOR + 1.3, -2.0]],
  [CUES.close - 0.5, 0.75, [-15.0, FLOOR + 1.25, -1.35]],
  [CUES.bolt - 0.25, 0.4, [-15.0, FLOOR + 1.38, -1.45]],
  [26.2, 0.5, [-11.5, FLOOR + 1.35, -0.4]],
  [26.75, 1.0, [-17.6, FLOOR + 1.0, -3.9]],
  [CUES.hide + 0.1, 0.8, [-14.9, FLOOR + 1.36, -2.7]],
  [CUES.pass + 0.3, 0.9, [-14.9, FLOOR + 1.4, -3.4]],
  [CUES.pause - 0.35, 0.6, [-14.9, FLOOR + 1.4, -3.42]],
  [CUES.leave + 0.5, 1.0, [-14.9, FLOOR + 1.36, -4.1]],
  [34.3, 0.6, [-15.6, FLOOR + 1.16, -3.0]],
  [35.7, 0.7, [-16.6, FLOOR + 1.3, -0.6]],
  [36.3, 0.4, [-14.9, FLOOR + 1.4, -3.3]],
  [36.95, 0.8, [-19.5, FLOOR + 1.15, -3.5]],
  // The shelves from top to bottom, until something is not a box.
  [37.55, 0.6, [-19.3, FLOOR + 1.0, -2.5]],
  [38.15, 0.65, [-19.12, FLOOR + 0.6, -2.02]],
  [CUES.take + 0.62, 0.7, [-18.95, FLOOR + 1.32, -2.05]],
  [CUES.item + 0.4, 0.5, [-19.0, FLOOR + 1.42, -2.0]],
  [44.1, 0.8, [-18.98, FLOOR + 1.36, -2.08]],
  [CUES.optional, 0.5, [-19.0, FLOOR + 1.44, -1.95]],
  [CUES.noise + 0.12, 0.42, [-19.7, FLOOR + 1.2, -1.15]],
  [48.5, 0.6, [-20.2, FLOOR + 1.35, -1.25]],
  [CUES.push - 0.1, 0.5, [-19.75, FLOOR + 1.1, -1.25]],
  [51.35, 0.9, [-21.3, FLOOR + 1.35, -2.1]],
  [CUES.shoe - 0.1, 0.7, [-22.5, FLOOR + 0.12, -0.66]],
  [CUES.surge + 0.03, 0.26, workerHead],
  [CUES.shove + 0.35, 0.4, workerHead],
  // What he bumped into, what it carries, the other one: then he sees it.
  [CUES.shoulder + 0.12, 0.35, upright(1.3)],
  [CUES.shoulder + 0.6, 0.5, (t) => onRack(leanAt(t), [0.25, 1.62, -0.05])],
  [59.45, 0.4, workerHead],
  [60.0, 0.35, upright(1.35)],
  [CUES.pull + 0.6, 0.45, (t) => onRack(leanAt(t), [0.1, 1.7, 0])],
  [CUES.strike - 0.05, 0.4, [-21.7, FLOOR + 0.55, -1.0]],
  [62.9, 0.6, [-21.15, FLOOR + 0.1, -0.95]],
  [66.4, 0.75, (t) => handsSpot(t)],
  [68.85, 0.5, [-21.6, FLOOR + 1.28, -1.25]],
  [CUES.level - 0.1, 0.6, [-21.6, FLOOR + 1.46, -1.25]],
];
/** Just in front of him, where he raises his hands to look at them. */
const handsSpot = (t) => {
  const [x, y, z] = pathAt(t);
  return [x - 0.5, y - 0.36, z + 0.05];
};
const angles = (target, t) => {
  const at = typeof target === "function" ? target(t) : target;
  if (!Array.isArray(at)) return at;
  const [x, y, z] = pathAt(t);
  return {
    yaw: Math.atan2(at[0] - x, at[2] - z),
    pitch: Math.atan2(at[1] - y, Math.hypot(at[0] - x, at[2] - z)),
  };
};
function look(t) {
  const last = Math.max(
    0,
    LOOKS.findLastIndex(([at]) => at <= t),
  );
  const from = Math.max(0, last - 2);
  let { yaw, pitch } = angles(LOOKS[from][2], t);
  for (let i = from + 1; i <= last; i++) {
    const [at, length, target] = LOOKS[i];
    const next = angles(target, t);
    const w = smoother(at, at + length, t);
    yaw += wrap(next.yaw - yaw) * w;
    pitch = mix(pitch, next.pitch, w);
  }
  return { yaw, pitch };
}
// The same turns, counted without ever jumping by a full circle.
const FINE = 1 / 60;
const wound = [look(0).yaw];
for (let i = 1; i * FINE <= DURATION + 1; i++)
  wound.push(wound[i - 1] + wrap(look(i * FINE).yaw - wound[i - 1]));
const eased = wound.map((_, i) => {
  // His body follows his eyes, later and more smoothly than they move.
  let sum = 0;
  let total = 0;
  for (let k = -34; k <= 22; k++) {
    const w = 1 + Math.cos((Math.PI * (k + 6)) / 29);
    sum += w * wound[clamp(i + k, 0, wound.length - 1)];
    total += w;
  }
  return sum / total;
});
const read = (list, t) => {
  const i = clamp(t / FINE, 0, list.length - 1.001);
  const k = Math.floor(i);
  return mix(list[k], list[k + 1], i - k);
};
/** Where he looks. yaw < 0: his right; pitch > 0: up. Radians. */
export const gazeAt = (t) => ({ yaw: look(t).yaw, pitch: look(t).pitch });
const first = wrap(LAST.standing.yaw);
const facing = (t) => {
  const natural = read(eased, t) + 0;
  return first + (natural - first) * smooth(0, 0.8, t);
};
// Longer steps when he runs.
export const { walkedAt, pacedAt, standing } = createWalker(
  pathAt,
  facing,
  DURATION,
  (speed) => mix(0.55, 0.95, smooth(1.2, 3.6, speed)),
);

/* ---- The bar, from the shelf to his hands -------------------------------- */
// [time, place in the frame of his chest [right, up, forward], direction].
const LOW = [
  [0.25, -0.4, 0.4],
  [-0.2, 0.62, 0.75],
];
const READY = [
  [0.2, -0.34, 0.42],
  [-0.3, 0.5, 0.82],
];
// Nearly upright against him: the door comes close.
const UPRIGHT = [
  [0.24, -0.33, 0.32],
  [-0.12, 0.92, 0.3],
];
const CARRY = [
  [CUES.take + 0.35, ...LOW],
  [CUES.identify - 0.1, [0.135, -0.22, 0.46], [-0.84, 0.42, 0.12]],
  [43.7, [0.135, -0.22, 0.46], [-0.84, 0.42, 0.12]],
  [44.7, [0.1, -0.25, 0.46], [-0.5, 0.62, -0.42]],
  [45.4, [0.17, -0.27, 0.45], [-0.72, 0.5, 0.3]],
  [CUES.noise, [0.17, -0.28, 0.44], [-0.72, 0.5, 0.3]],
  [CUES.noise + 0.5, ...READY],
  [49.5, ...READY],
  [CUES.push - 0.3, ...UPRIGHT],
  [51.8, ...UPRIGHT],
  [52.8, ...READY],
  [CUES.surge, ...READY],
  [CUES.surge + 0.4, [0.22, -0.3, 0.34], [-0.72, 0.6, 0.2]],
  // Brought across, both hands on it, before he is there.
  [CUES.surge + 1.35, [0.24, -0.23, 0.36], [-1, 0.1, 0.06]],
  [CUES.shove - 0.14, [0.24, -0.2, 0.4], [-1, 0.06, 0.03]],
  [CUES.shove, [0.24, -0.19, 0.43], [-1, 0.06, 0.02]],
  [CUES.shove + 0.17, [0.24, -0.2, 0.29], [-1, 0.13, -0.05]],
  [CUES.shove + 0.42, [0.24, -0.15, 0.57], [-1, 0.03, 0.05]],
  [CUES.shove + 0.62, [0.24, -0.17, 0.54], [-1, 0.1, 0.02]],
  // On guard: still two hands, closer, and it shakes.
  [CUES.shove + 1.15, [0.24, -0.25, 0.4], [-0.93, 0.3, 0.12]],
  [CUES.shove + 1.7, [0.24, -0.27, 0.38], [-0.9, 0.36, 0.14]],
  [CUES.shoulder + 0.05, [0.26, -0.32, 0.36], [-0.45, 0.74, 0.42]],
  [CUES.shoulder + 0.4, [0.24, -0.27, 0.38], [-0.6, 0.65, 0.4]],
  [CUES.pull - 0.2, [0.24, -0.38, 0.34], [-0.1, 0.35, 0.93]],
  [CUES.strike + 0.2, [0.25, -0.38, 0.34], [-0.15, 0.4, 0.9]],
  [63.1, [0.22, -0.3, 0.42], [-0.45, 0.72, 0.5]],
  [66.3, [0.22, -0.34, 0.42], [-0.45, 0.72, 0.5]],
  [67.2, [0.15, -0.17, 0.43], [-0.62, 0.42, 0.45]],
  [68.7, [0.15, -0.17, 0.43], [-0.62, 0.42, 0.45]],
  [69.6, [0.23, -0.34, 0.42], [-0.45, 0.42, 0.8]],
  [71.4, [0.23, -0.34, 0.42], [-0.45, 0.42, 0.8]],
  // Nothing happens any more: the bar weighs what it weighs.
  [74.6, [0.24, -0.41, 0.41], [-0.5, 0.26, 0.85]],
];
function carried(t) {
  let i = CARRY.findIndex(([at]) => at > t);
  if (i < 0) i = CARRY.length;
  const [t0, a0, d0] = CARRY[Math.max(0, i - 1)];
  const [t1, a1, d1] = CARRY[Math.min(CARRY.length - 1, i)];
  const w = t1 > t0 ? smoother(t0, t1, t) : 0;
  return { at: lerp(a0, a1, w), dir: unit(lerp(d0, d1, w)) };
}
/** Frame of his chest: turns with him, only half as much up and down. */
const chestFrame = (t, camera) =>
  gazeFrame(
    {
      yaw: camera.yaw + 0.35 * wrap(facing(t) - camera.yaw),
      pitch:
        camera.pitch *
        mix(0.5, 1, smooth(66.4, 67.2, t) * (1 - smooth(68.7, 69.4, t))),
    },
    camera.path,
  );
const TIP = 0.71; // From his hand to the far end.
export function barAt(t, camera) {
  if (t < CUES.take + 0.05) return barHome;
  const frame = chestFrame(t, camera);
  const hold = carried(t);
  const k = smoother(CUES.take + 0.08, CUES.take + 0.95, t);
  const tremor =
    0.004 +
    0.006 * smooth(CUES.surge, CUES.surge + 0.4, t) +
    0.008 * pulse(t, CUES.shove + 0.5, 0.4, 2.6) +
    0.006 * smooth(62, 64, t) * (1 - smooth(74, 77, t));
  const shiver = [0, 1, 2].map((i) => tremor * noise(t * 9, 300 + i));
  // The blow rings along the bar, into his wrists.
  const rung =
    0.011 *
    pulse(t, CUES.shove, 0.02, 0.45) *
    Math.sin((t - CUES.shove) * 2 * Math.PI * 9);
  const at = frame.point(hold.at).map((v, i) => v + shiver[i] * k);
  const dir = frame
    .vector(hold.dir)
    .map((v, i) => v + 2.5 * shiver[i] + (i === 1 ? 5 * rung : 0));
  const held = { at: lerp(barHome.at, at, k), dir: lerp(barHome.dir, dir, k) };
  // Its far end scrapes along the tiles before he lifts all of it.
  const drag = 1 - smoother(CUES.take + 0.55, CUES.take + 0.95, t);
  if (drag > 0) {
    const down = held.at[1] - FLOOR - 0.015;
    const out = Math.sqrt(Math.max(0, TIP * TIP - down * down));
    const flat = Math.hypot(barHome.dir[0], barHome.dir[2]);
    const scraping = unit([
      (barHome.dir[0] / flat) * out,
      -down,
      (barHome.dir[2] / flat) * out,
    ]);
    held.dir = lerp(unit(held.dir), scraping, drag);
  }
  return { at: held.at, dir: unit(held.dir) };
}

/* ---- The whole image ----------------------------------------------------- */
const facingUs = (camera, up, reach, side = 0) => {
  const frame = gazeFrame(camera, camera.path);
  return frame.point([side, up, reach]);
};
/** [page, from, until, size, aside, up] */
const NOTICES = [
  ["bar", CUES.item, 45.0, 0.86, 0, 0.07],
  ["optional", CUES.optional, 47.35, 0.84, 0, 0.1],
  ["kill", CUES.xp, CUES.bonus - 0.05, 0.84, 0, 0.09],
  ["bonus", CUES.bonus, 74.7, 0.84, 0, 0.09],
  ["level", CUES.level, 90, 0.98, 0, 0.085],
];

export function sampleEpisode(time) {
  const t = clamp(time, 0, DURATION);
  const panic = track(
    [
      [0, 1],
      [11, 0.95],
      [15, 0.8],
      [CUES.back + 0.5, 1],
      [22, 0.9],
      [25, 0.7],
      [CUES.pass, 0.7],
      [CUES.pause, 0.85],
      [CUES.leave + 1, 0.7],
      [37, 0.35],
      [44, 0.2],
      [CUES.noise, 0.25],
      [CUES.noise + 0.4, 0.6],
      [CUES.surge, 0.65],
      [CUES.surge + 0.25, 1],
      [64, 1],
      [70, 0.6],
      [78, 0.35],
    ],
    t,
  );
  // He stops breathing while someone listens on the other side of the glass.
  const held =
    1 -
    0.93 *
      smooth(CUES.pause - 0.5, CUES.pause + 0.2, t) *
      (1 - smooth(34.2, 34.9, t));
  const breath =
    held *
      mix(
        Math.sin((t * 2 * Math.PI) / 3.4),
        Math.sin((t * 2 * Math.PI) / 1.35),
        panic,
      ) -
    1.6 * pulse(t, 34.6, 0.5, 0.9);
  const jolt =
    0.6 * pulse(t, CUES.grab, 0.08, 0.4) +
    1.1 * pulse(t, CUES.miss + 0.06, 0.12, 0.6) +
    0.35 * pulse(t, CUES.scream + 0.05, 0.08, 0.4) +
    0.25 * pulse(t, CUES.bell + 0.05, 0.06, 0.35) +
    0.45 * pulse(t, CUES.noise + 0.08, 0.07, 0.45) +
    1.2 * pulse(t, CUES.surge + 0.05, 0.08, 0.6) +
    0.9 * pulse(t, CUES.shove, 0.05, 0.3) -
    0.4 * pulse(t, CUES.shove + 0.2, 0.12, 0.35) +
    0.8 * pulse(t, CUES.shoulder, 0.05, 0.4) +
    0.9 * pulse(t, CUES.crash, 0.04, 0.5) +
    0.25 * pulse(t, CUES.level + 0.05, 0.06, 0.4);
  const body = standing(t, breath);
  const gaze = gazeAt(t);
  const shake = 1 + 1.4 * panic;
  // Steadied for a phone: his eyes hold their target while he runs.
  const running = smooth(1.6, 3, (pacedAt(t + 0.15) - pacedAt(t - 0.15)) / 0.3);
  const still = smooth(0, 0.6, t);
  const path = pathAt(t);
  // Every tread he comes down on goes through his knees, up to his eyes.
  const treads =
    t < 10 ? smooth(0.5, 1.6, (pathAt(t - 0.12)[1] - path[1]) / 0.12) : 0;
  const since = pacedAt(t) % 1;
  const landed =
    treads * smooth(0, 0.12, since) * (1 - smooth(0.12, 0.6, since));
  const camera = {
    yaw: gaze.yaw + 0.008 * shake * noise(t * 1.1, 211) * still,
    pitch:
      gaze.pitch +
      0.008 * shake * noise(t * 1.3, 212) * still +
      (0.004 + 0.008 * panic) * breath * still +
      0.055 * jolt -
      0.03 * landed +
      (0.006 + 0.004 * running) * body.gait * Math.cos(body.phase * 2),
    roll:
      START.roll * (1 - still) +
      (0.01 + 0.005 * running) * body.gait * Math.sin(body.phase) +
      0.01 * shake * noise(t * 0.8, 213) * still -
      0.11 * pulse(t, CUES.miss + 0.05, 0.2, 0.8) +
      0.07 * pulse(t, CUES.shove + 0.1, 0.3, 0.8) -
      0.06 * pulse(t, CUES.shoulder, 0.1, 0.6),
    lift:
      START.lift * (1 - still) +
      0.006 * breath * still -
      0.044 * landed +
      (0.016 + 0.012 * running) * body.gait * Math.abs(Math.sin(body.phase)),
    fov:
      5 * jolt +
      track(
        [
          [0, START.fov],
          [0.35, 76],
          [1.0, 64],
          [1.55, 64],
          [2.3, 76],
          [10, 76],
          [12.6, 74],
          [14.4, 62],
          [15.6, 72],
          [16.9, 58],
          [17.8, 70],
          [21, 68],
          [22.3, 70],
          [27, 68],
          [CUES.pass, 56],
          [CUES.pause + 0.6, 42],
          [CUES.leave + 0.6, 46],
          [35.4, 64],
          [38.6, 62],
          [CUES.item, 60],
          [46.8, 60],
          [48, 54],
          [50.4, 60],
          [CUES.shoe, 62],
          [CUES.surge - 0.1, 54],
          [CUES.surge + 0.4, 74],
          [CUES.pull, 74],
          [CUES.crash + 1.2, 66],
          [66, 58],
          [CUES.xp, 62],
          [CUES.end, 58],
        ],
        t,
      ),
    path,
    free: 1,
    // At the shelf his own forearm is closer to his eyes than usual.
    near: t > CUES.pull - 0.5 && t < CUES.strike - 0.2 ? 0.09 : 0.26,
  };
  if (t < 0.001) {
    camera.yaw = START.yaw;
    camera.pitch = START.pitch;
  }

  const lids = Math.max(
    blinks(
      t,
      [
        2.4, 5.2, 8.9, 12.05, 15.3, 19.0, 23.1, 26.6, 30.2, 35.2, 37.6, 40.6,
        46.2, 48.6, 51.4, 53.2, 57.9, 62.45, 65.8, 68.95, 73.4,
      ],
      0.055,
      0.11,
    ),
    0.5 * pulse(t, CUES.crash, 0.05, 0.3),
    t >= CUES.end ? 1 : 0,
  );
  const blur = clamp(
    0.22 * pulse(t, CUES.miss + 0.1, 0.06, 0.4) +
      0.2 * pulse(t, CUES.shove, 0.05, 0.3) +
      0.25 * pulse(t, CUES.crash, 0.05, 0.4),
    0,
    1,
  );

  /* Hands */
  /** Both palms on the chest of the first one: he resists, then he goes. */
  const away = (side, aside) => {
    const [px, py, pz] = packAt(Math.min(t, 0.6))[0].position;
    const [dx, dz] = unit([px - path[0], 0, pz - path[2]]).filter(
      (_, i) => i !== 1,
    );
    return {
      world: true,
      weight: smoother(0, 0.16, t) * (1 - smoother(0.44, 0.72, t)),
      target: [
        px - 0.27 * dx + aside * dz,
        py + 1.27,
        pz - 0.27 * dz - aside * dx,
      ],
      fingers: [0.35 * dx, 0.9, 0.35 * dz],
      palm: [dx, 0.1, dz],
      curl: 0.18,
      elbow: [-0.3, -0.9, -0.3 + aside],
    };
  };
  const tremble = (seed, size = 0.005) => size * noise(t * 6, seed);
  const frame = chestFrame(t, camera);
  const bar = barAt(t, camera);
  const between = (a, b, c, d) => smoother(a, b, t) * (1 - smoother(c, d, t));
  const from = 1 - smoother(0, 0.55, t);
  const carry = ({ weight, ...goal }) => ({ ...goal, weight: weight * from });
  // Rail: under his right hand on the first flight.
  const railX = path[0] + 0.32;
  const rail = [railX, level(run(t)) - 0.12 + 0.97, WELL - 0.02];
  const onDoor = (hinge, angle, reach, y, off) => [
    hinge[0] - reach * Math.sin(angle) + off * Math.cos(angle),
    y,
    hinge[1] - reach * Math.cos(angle) - off * Math.sin(angle),
  ];
  const street = streetDoorAt(t);
  const shop = shopDoorAt(t);
  const store = storeDoorAt(t);
  const shopHinge = [SHOP.front, SHOP.door.z + SHOP.door.half - 0.02];
  const pull = upright(1.32)(t);
  const upward = upright(2)(t).map((v, i) => v - pull[i]);
  const tug = smoother(CUES.pull - 0.05, CUES.pull + 0.1, t);
  const right = fist("R", bar.at, bar.dir, frame.vector([-1, -0.25, 0.25]));
  const pushing = between(
    CUES.shove - 0.62,
    CUES.shove - 0.28,
    CUES.shove + 1.75,
    CUES.shove + 2.2,
  );
  const second = bar.at.map((v, i) => v + 0.47 * bar.dir[i]);
  const flat = fist("R", bar.at, bar.dir, frame.vector([0, -1, 0.3]));
  const gripped = {
    ...right,
    palm: lerp(right.palm, flat.palm, pushing),
    fingers: lerp(right.fingers, flat.fingers, pushing),
    target: lerp(right.target, flat.target, pushing),
    across: lerp(right.across, flat.across, pushing),
  };
  const raised = between(66.5, 67.2, 68.6, 69.4);
  const hands = {
    L: [
      carry(LAST.hands.L.at(-1)),
      away("L", 0.14),
      // The wall catches him when the step does not.
      {
        world: true,
        weight: between(CUES.miss - 0.02, CUES.miss + 0.24, 7.35, 7.8),
        target: [
          mix(path[0] + 0.45, pathAt(7.0)[0] + 0.4, smooth(6.6, 6.95, t)),
          path[1] - 0.24,
          7.555,
        ],
        fingers: [0.55, 0.83, -0.05],
        palm: [0, 0, -1],
        curl: 0.08,
        elbow: [-0.4, -0.9, 0.3],
      },
      // On the counter he hides behind.
      {
        world: true,
        weight: between(28.1, 28.8, 34.7, 35.5),
        target: [-17.44 + tremble(31, 0.002), FLOOR + 1.035, -3.52],
        fingers: [0.95, -0.05, -0.3],
        palm: [0, -1, 0],
        curl: 0.22 + 0.25 * between(CUES.pause, CUES.pause + 0.3, 33, 34),
        elbow: [-0.5, -0.8, -0.5],
      },
      {
        world: true,
        weight: between(CUES.push - 0.5, CUES.push, 51.6, 52.1),
        target: onDoor(
          [SHOP.back - 0.06, SHOP.inner.z + SHOP.inner.half - 0.01],
          store,
          0.52,
          FLOOR + 1.22 + tremble(32),
          0.045,
        ),
        fingers: [-0.35 * Math.sin(store), 0.85, -0.35 * Math.cos(store)],
        palm: [-Math.cos(store), 0, Math.sin(store)],
        curl: 0.1,
        elbow: [0.1, -0.9, 0.5],
      },
      {
        weight: between(
          CUES.surge + 0.1,
          CUES.surge + 0.4,
          CUES.shove - 0.62,
          CUES.shove - 0.4,
        ),
        target: [-0.19, -0.1, 0.42],
        fingers: [0.2, 0.9, 0.35],
        palm: [0.1, -0.35, 0.95],
        curl: 0.15,
        elbow: [-0.7, -0.7, 0],
      },
      {
        ...fist(
          "L",
          second,
          bar.dir.map((v) => -v),
          frame.vector([0, -1, 0.3]),
        ),
        weight: pushing,
        curl: 1.05,
        grasp: 1,
        elbow: frame.vector([-0.8, -0.6, 0]),
      },
      // The upright of the shelf: he pulls it down on the other one.
      {
        weight: between(
          CUES.pull - 0.45,
          CUES.pull,
          CUES.strike - 0.3,
          CUES.strike - 0.06,
        ),
        ...fist("L", pull, upward, [-0.9, 0, -0.42]),
        curl: 0.3 + 0.75 * tug,
        grasp: tug,
        elbow: [0.4, -0.8, 0.4],
      },
      // Let go: the same hand, in front of his face.
      {
        weight: between(
          CUES.strike - 0.16,
          CUES.strike + 0.14,
          CUES.crash + 0.45,
          CUES.crash + 1.1,
        ),
        target: [-0.13, -0.05, 0.34],
        fingers: [0.35, 0.9, 0.1],
        palm: [0.1, -0.1, 1],
        curl: 0.22 + 0.15 * pulse(t, CUES.crash, 0.05, 0.4),
        elbow: [-0.7, -0.7, 0],
      },
      {
        weight: raised,
        target: [-0.12 + tremble(33, 0.008), -0.19 + tremble(34, 0.008), 0.4],
        fingers: [0.22, 0.82, 0.5],
        palm: [0.1, 0.45, -0.88],
        curl: 0.34 + 0.05 * noise(t * 5, 35),
        elbow: [-0.7, -0.7, 0],
      },
    ],
    R: [
      carry(LAST.hands.R.at(-1)),
      away("R", -0.14),
      {
        world: true,
        weight: between(2.4, 2.65, 3.15, 3.45),
        target: [rail[0] - 0.05, rail[1] + 0.045, rail[2] - 0.03],
        fingers: [0.86, -0.35, 0.35],
        palm: [-0.2, -0.95, 0.2],
        curl: 0.6,
        elbow: [-0.3, -0.7, 0.5],
      },
      {
        world: true,
        weight: between(CUES.exit - 0.35, CUES.exit, 11.95, 12.35),
        target: onDoor([-3.28, 9.02], street, 0.72, FLOOR + 1.6, 0.05),
        fingers: [-0.4 * Math.sin(street), 0.86, -0.4 * Math.cos(street)],
        palm: [-Math.cos(street), 0, Math.sin(street)],
        curl: 0.1,
        elbow: [0.3, -0.9, -0.3],
      },
      {
        world: true,
        weight: between(CUES.shop - 0.35, CUES.shop + 0.05, 22.2, 22.55),
        target: onDoor(shopHinge, shop, 0.79, FLOOR + 1.12, 0.12),
        fingers: [-Math.cos(shop), 0.35, 0.3 + Math.sin(shop)],
        palm: [-Math.cos(shop), -0.1, Math.sin(shop) - 0.35],
        curl: 0.55,
        elbow: [0.3, -0.9, -0.3],
      },
      // From inside he follows the leaf until the latch clicks.
      {
        world: true,
        weight: between(CUES.close - 0.3, CUES.close + 0.1, 25.35, 25.6),
        target: onDoor(shopHinge, shop, 0.7, FLOOR + 1.22, -0.05),
        fingers: [0.35 * Math.sin(shop), 0.87, -0.35 * Math.cos(shop)],
        palm: [Math.cos(shop), 0, -Math.sin(shop)],
        curl: 0.1,
        elbow: [-0.3, -0.9, 0.4],
      },
      {
        world: true,
        weight: between(CUES.bolt - 0.25, CUES.bolt + 0.08, 26.2, 26.55),
        ...pinch(
          "R",
          [SHOP.front - 0.074, FLOOR + 1.42, -1.44],
          [0.86, 0.4, -0.15],
          [0.2, -0.2 - 0.4 * boltAt(t), -0.95],
        ),
        curl: 0.6,
        pinch: 1,
        elbow: [-0.3, -0.9, 0.4],
      },
      {
        ...gripped,
        weight: smoother(CUES.reach - 0.1, CUES.take - 0.1, t),
        curl: 0.25 + 0.9 * smoother(CUES.take - 0.15, CUES.take + 0.1, t),
        grasp: smoother(CUES.take - 0.12, CUES.take + 0.12, t),
        elbow: frame.vector([0.75, -0.65, -0.1]),
      },
    ],
  };

  /* The System */
  const notice = NOTICES.find(([, a, b]) => t >= a && t < b);
  let page = "bar";
  let system = 0;
  let glow = 0;
  let panel;
  if (notice) {
    const [name, a, b, size, aside, up] = notice;
    page = name;
    const flicker = t < a + 0.28 ? 0.7 + 0.3 * Math.sign(Math.sin(t * 90)) : 1;
    system = smooth(a, a + 0.25, t) * (1 - smooth(b - 0.2, b, t)) * flicker;
    glow =
      ({ level: 0.12, bonus: 0.48, optional: 0.45 }[name] ?? 0.8) *
      pulse(t, a + 0.1, 0.1, name === "level" ? 1.1 : 0.5);
    // It hangs in the air where it appeared: his eyes move, not the pane.
    const seen = Math.min(t, a + 0.75);
    const base = { ...look(seen), path: pathAt(seen) };
    const here = facingUs({ ...base, path }, up, 0.62, aside);
    panel = {
      at: here,
      size: size * (1 + (name === "level" ? 0.05 * glow : 0)),
    };
  }

  return {
    pose: body.pose,
    standing: { yaw: body.yaw },
    camera,
    lids,
    inner: false,
    blur,
    hands,
    page,
    countdown: 0,
    system,
    pulse: glow,
    panel,
    anchor: gaze,
    fear: panic,
    // Dark stairs, white morning, dim shop: his eyes take a moment each time.
    adapt: track(
      [
        [0, LAST.adapt],
        [11.4, LAST.adapt],
        [12.8, 0.92],
        [21.8, 0.92],
        [24.2, 1.2],
        [51.2, 1.2],
        [53.6, 1.3],
        [DURATION, 1.3],
      ],
      t,
    ),
    bar: {
      ...bar,
      across: gripped.across,
      held: smoother(CUES.take - 0.05, CUES.take + 0.3, t),
    },
    streetDoor: street,
    shopDoor: shop,
    bolt: boltAt(t),
    bell: bellAt(t),
    storeDoor: store,
    lean: leanAt(t),
    cartons: Array.from({ length: 12 }, (_, i) => cartonAt(i, t)),
    loose: looseAt(t),
    tube: tubeAt(t),
    storeLight: storeLightAt(t),
  };
}
export const captionAt = (t) => timeWords(CAPTIONS, t);
export { BAR_HOME, DEAD_HAND };
