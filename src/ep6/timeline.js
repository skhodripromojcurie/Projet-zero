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
import { flow } from "../actors/route.js";
import { BAR } from "../environments/iron-bar.js";
import { FLAT, HOUSE, UPPER } from "../environments/residence-plan.js";
import { createGaze, wrap } from "../pov/gaze.js";
import { fist, gazeFrame, lerp, pinch, unit } from "../pov/held.js";
import { createWalker, timeWords } from "../pov/take.js";
import { CAPTIONS, CUES, DURATION } from "./cues.js";
import { cornerAt, DEAD_MAN, farAt, hunterAt, hunterHead } from "./people.js";
import {
  boltAt,
  CHEST,
  chestAt,
  entranceAt,
  entrancePoint,
  flatDoorAt,
  groundOf,
  KEYS_AT,
  keysAt,
  LEAF,
  leafPoint,
  leverAt,
  lockAt,
  MAN,
} from "./props.js";
export { CAPTIONS, CUES, DURATION, SHOTS } from "./cues.js";

// Épisode 6, through Adam's eyes, several hours later. Every value is an
// absolute function of time.
const C = CUES;

/* ---- Where he stands: [time, x, height, z] --------------------------------- */
const PATH = [
  [0, -8.62, 1.58, 0.9],
  [1.2, -8.64, 1.59, 0.1],
  [3.6, -8.8, 1.6, -2.3],
  [5.6, -9.1, 1.6, -4.4],
  [7.4, -9.02, 1.6, -6.4],
  [8.8, -8.5, 1.58, -8.0],
  [9.8, -8.2, 1.56, -8.9],
  [10.5, -8.12, 1.5, -9.2],
  [C.hide, -7.3, 1.44, -10.35],
  [12.5, -6.64, 1.38, -10.78],
  [16.4, -6.62, 1.39, -10.8],
  [17.0, -7.6, 1.42, -10.9],
  [17.7, -8.35, 1.56, -11.7],
  [18.5, -8.5, 1.58, -13.0],
  [C.surge + 0.1, -8.5, 1.58, -14.0],
  [C.surge + 0.35, -8.55, 1.54, -13.9],
  [20.1, -8.5, 1.55, -13.15],
  [C.seize - 0.1, -8.42, 1.57, -12.75],
  [21.4, -8.4, 1.55, -12.62],
  [C.shove - 0.1, -8.4, 1.55, -12.66],
  [C.shove + 0.15, -8.4, 1.57, -12.8],
  [22.4, -8.35, 1.58, -12.4],
  [22.9, -7.95, 1.59, -11.5],
  [23.5, -7.2, 1.58, -10.75],
  [C.bump, -6.78, 1.56, -10.72],
  [24.6, -6.82, 1.57, -10.86],
  [C.first, -6.96, 1.5, -11.3],
  [25.5, -6.84, 1.56, -11.0],
  [26.4, -6.5, 1.58, -10.3],
  [27.0, -6.4, 1.58, -10.12],
  [C.second, -6.55, 1.53, -10.3],
  [27.9, -6.45, 1.56, -10.1],
  [C.down, -6.35, 1.56, -9.98],
  [29.6, -6.4, 1.52, -10.0],
  [C.go, -6.5, 1.55, -10.02],
  [32.0, -7.3, 1.59, -10.2],
  [32.7, -8.2, 1.6, -10.25],
  [33.3, -9.0, 1.6, -10.65],
  [34.0, -9.35, 1.6, -12.0],
  [35.2, -9.25, 1.6, -15.0],
  [36.3, -9.35, 1.6, -18.0],
  [C.found, -9.1, 1.59, -20.9],
  [38.4, -8.72, 1.58, -22.9],
  [39.2, -8.5, 1.57, -23.6],
  [42.3, -8.47, 1.57, -23.68],
  [C.kneel, -8.45, 1.55, -23.9],
  [C.effects, -8.42, 1.02, -24.7],
  [46, -8.42, 1.0, -24.74],
  [48.6, -8.42, 0.98, -24.78],
  [C.take - 0.1, -8.66, 0.79, -25.36],
  [C.take + 0.12, -8.66, 0.79, -25.36],
  [49.9, -8.44, 1.0, -25.08],
  [52.2, -8.42, 1.01, -25.06],
  [C.rise, -8.44, 1.08, -25.1],
  [53.5, -8.5, 1.56, -25.5],
  [54.5, -8.6, 1.6, -26.4],
  [55.1, -9.05, 1.6, -26.98],
  [C.push, -9.58, 1.56, -27.12],
  [56.2, -9.98, 1.58, -27.16],
  [57.0, -11.1, 1.6, -27.15],
  [C.stairs, -12.2, 1.6, -27.12],
  [59, -14.1, 1.59, -27.08],
  [C.landing - 0.1, -16.15, 1.6, -27.1],
  [C.listen, -16.85, 1.58, -27.22],
  [61.3, -17.0, 1.55, -27.56],
  [61.9, -17.0, 1.55, -27.55],
  [C.key - 0.2, -16.72, 1.44, -27.66],
  [C.lever, -16.72, 1.44, -27.66],
  [C.ajar + 0.2, -16.74, 1.47, -27.66],
  [64.1, -16.82, 1.55, -27.72],
  [C.inside, -16.72, 1.59, -28.9],
  [65.6, -16.35, 1.6, -29.7],
  [66.3, -16.2, 1.6, -29.8],
  [66.85, -16.84, 1.55, -29.26],
  [67.15, -16.82, 1.54, -29.18],
  [C.shut - 0.2, -16.78, 1.54, -28.9],
  [C.shut, -16.76, 1.54, -28.8],
  [C.bolt, -16.76, 1.54, -28.8],
  [C.bolt + 0.3, -16.7, 1.56, -28.88],
  [C.lay - 0.1, -15.62, 1.46, -29.12],
  [C.lay + 0.2, -15.5, 1.46, -29.1],
  [C.heave - 0.1, -14.72, 1.3, -28.52],
  [C.heave + 0.75, -15.32, 1.24, -28.52],
  [C.heave + 1.02, -15.36, 1.27, -28.52],
  [C.heave + 1.75, -15.92, 1.24, -28.52],
  [C.wedged, -16.02, 1.26, -28.54],
  [73.3, -15.85, 1.5, -28.85],
  [74.2, -15.55, 1.58, -29.3],
  [77, -15.4, 1.58, -29.5],
  [C.end, -15.36, 1.55, -29.52],
];
const along = [1, 2, 3].map((i) => flow(PATH.map((key) => [key[0], key[i]])));
// The ground under him, softened as his knees do.
const ground = (t) => {
  let sum = 0;
  for (let k = -4; k <= 4; k++)
    sum += groundOf(along[0](t + k * 0.03), along[2](t + k * 0.03));
  return sum / 9;
};
export const pathAt = (t) => [
  along[0](t),
  ground(t) + along[1](t),
  along[2](t),
];

/* ---- What he looks at ---------------------------------------------------------- */
const corner = (t) => {
  const s = cornerAt(clamp(t, 9, 55));
  return [s.position[0], 1.5, s.position[2]];
};
const manFace = [MAN.x + 0.18, 0.86, MAN.z - 0.03];
const LOOKS = [
  [0, 0, [-7.6, 1.2, -12]],
  [1.3, 1.1, [-4.5, 1.9, -30]],
  [3.4, 1.0, [-8.25, 0.35, -5.5]],
  [5.2, 1.1, [-4.2, 1.5, -32]],
  [7.3, 0.9, [-1.2, 1.3, -24]],
  [C.hear + 0.15, 0.45, [-0.5, 1.4, -24]],
  [10.9, 0.6, [-6.6, 0.95, -12.4]],
  [C.hide + 0.4, 0.55, [0.9, 1.35, -26.9]],
  [C.corner + 0.9, 0.5, corner],
  [16.55, 0.55, [-8.5, 1.15, -18]],
  [17.9, 0.6, [-8.35, 1.1, -24]],
  [C.surge + 0.08, 0.28, hunterHead],
  [
    C.shove + 0.45,
    0.5,
    (t) =>
      lerp(hunterHead(t), [-7.0, 1.0, -11.6], 0.4 * (1 - smooth(23, 23.8, t))),
  ],
  [C.bump - 0.35, 0.4, hunterHead],
  [C.down - 0.35, 0.4, [-7.75, 0.25, -10.9]],
  [29.9, 0.6, [-7.9, 1.0, -12.2]],
  [C.go + 0.5, 0.7, [-9.2, 1.0, -14.5]],
  [33.0, 0.6, [-9.0, 1.1, -24]],
  [C.found - 0.1, 0.5, [MAN.x + 0.3, 0.6, MAN.z]],
  [C.name - 0.2, 0.5, [MAN.x + 0.25, 0.8, MAN.z + 0.02]],
  [C.loot + 0.1, 0.6, [-9.35, 0.55, MAN.z - 0.15]],
  [42.2, 0.5, [-3.9, 1.5, -29.4]],
  [42.95, 0.58, [-7.2, 1.3, -18.6]],
  [C.kneel + 0.1, 0.65, [-9.3, 0.5, MAN.z - 0.2]],
  [C.take - 0.5, 0.45, [KEYS_AT[0], KEYS_AT[1], KEYS_AT[2] + 0.02]],
  [C.take + 0.5, 0.5, { yaw: -Math.PI / 2 - 0.35, pitch: -0.3 }],
  [C.sign - 0.25, 0.5, [HOUSE.front, 1.85, HOUSE.door.z + 1.28]],
  [52.3, 0.55, manFace],
  [53.3, 0.6, [-10.1, 1.25, -27.15]],
  [C.push - 0.35, 0.4, [-10.3, 1.15, -27.3]],
  [C.push + 0.5, 0.6, [-13.5, 1.2, -27.15]],
  [57.3, 0.6, [-16, 2.9, -27.2]],
  [59.3, 0.6, [-17.2, UPPER + 1.45, -28.0]],
  [C.listen - 0.1, 0.5, [-16.95, UPPER + 1.42, -28.2]],
  [C.key - 0.45, 0.4, [-16.64, UPPER + 1.0, -28.2]],
  [C.ajar + 0.1, 0.45, [-16.5, UPPER + 1.25, -29.8]],
  [64.5, 0.45, [-13.4, UPPER + 1.15, -31.2]],
  [65.35, 0.5, [-16.8, UPPER + 1.0, -32.6]],
  [66.1, 0.42, [-17.8, UPPER + 1.2, -30.4]],
  [66.5, 0.4, (t) => leafPoint(flatDoorAt(t), 0.68, 1.2, 0)],
  [C.bolt - 0.35, 0.35, [-16.66, UPPER + 1.15, -28.25]],
  [69.0, 0.4, [-15.62, UPPER + 0.8, -28.4]],
  [C.lay + 0.45, 0.45, [-16.2, UPPER + 0.85, -28.5]],
  [72.2, 0.5, [-16.95, UPPER + 1.05, -28.35]],
  [73.0, 0.55, [-16.2, UPPER + 1.2, -32.5]],
  [73.65, 0.8, [-12.9, UPPER + 1.35, -31.0]],
  [C.level + 0.9, 0.8, [-11.2, UPPER + 1.3, -30.7]],
];
const { look, facing } = createGaze({
  looks: LOOKS,
  pathAt,
  duration: DURATION,
  first: Math.PI - 0.05,
});
export const gazeAt = look;
export const { walkedAt, pacedAt, standing } = createWalker(
  pathAt,
  facing,
  DURATION,
  (speed) => mix(0.45, 0.85, smooth(0.8, 2.4, speed)),
);

/* ---- The bar --------------------------------------------------------------------- */
const HUNG = [
  [0.29, -0.6, 0.16],
  [0.02, -0.6, 0.8],
];
const READY = [
  [0.24, -0.36, 0.4],
  [-0.35, 0.55, 0.76],
];
const GUARD = [
  [0.2, -0.2, 0.43],
  [-0.42, 0.86, 0.24],
];
const ACROSS = [
  [0.25, -0.24, 0.4],
  [-0.97, 0.16, 0.12],
];
const BACK = [
  [0.33, -0.02, 0.27],
  [0.42, 0.86, -0.28],
];
const LOW = [
  [0.27, -0.56, 0.2],
  [0.1, -0.62, 0.6],
];
const CARRY = [
  [0, ...HUNG],
  [C.hear, ...HUNG],
  [10.7, [0.27, -0.44, 0.34], [0.22, 0.92, 0.3]],
  [16.5, [0.27, -0.44, 0.34], [0.22, 0.92, 0.3]],
  [18.2, ...HUNG],
  [C.surge, ...HUNG],
  [C.surge + 0.45, ...GUARD],
  [C.seize - 0.4, ...GUARD],
  [C.seize - 0.02, ...ACROSS],
  [21.5, [0.24, -0.23, 0.33], [-0.97, 0.13, 0.1]],
  [C.shove - 0.12, [0.24, -0.24, 0.29], [-0.97, 0.12, 0.1]],
  [C.shove + 0.12, [0.23, -0.19, 0.53], [-0.96, 0.14, 0.12]],
  [C.shove + 0.55, [0.23, -0.25, 0.38], [-0.7, 0.5, 0.35]],
  [23.2, ...READY],
  [24.4, ...GUARD],
  [C.first - 0.25, ...BACK],
  [C.first, [0.1, -0.15, 0.5], [-0.35, -0.05, 0.93]],
  [C.first + 0.22, [-0.02, -0.3, 0.42], [-0.72, -0.35, 0.58]],
  [25.9, ...READY],
  [26.7, ...GUARD],
  [C.second - 0.28, [0.36, 0.05, 0.24], [0.5, 0.82, -0.3]],
  [C.second, [0.12, -0.04, 0.52], [-0.3, 0.02, 0.95]],
  [C.second + 0.2, [-0.06, -0.26, 0.4], [-0.84, -0.3, 0.42]],
  [C.down, ...READY],
  [30.5, ...LOW],
  [32.5, ...HUNG],
  [C.found, ...HUNG],
  [38.6, ...READY],
  [41.5, ...HUNG],
  [C.kneel, ...HUNG],
  [C.effects, [0.3, -0.42, 0.3], [-0.05, -0.28, 0.96]],
  [52.4, [0.3, -0.42, 0.3], [-0.05, -0.28, 0.96]],
  [53.6, ...HUNG],
  [60.4, ...HUNG],
  [C.listen, ...READY],
  [62, ...HUNG],
  [C.ajar, ...HUNG],
  [64.2, [0.23, -0.3, 0.42], [-0.3, 0.6, 0.74]],
  [66.2, [0.23, -0.3, 0.42], [-0.3, 0.6, 0.74]],
  [67.2, ...HUNG],
  [C.lay - 0.5, ...HUNG],
  [C.lay, [0.18, -0.42, 0.42], [-0.9, 0.05, 0.3]],
  [DURATION, [0.18, -0.42, 0.42], [-0.9, 0.05, 0.3]],
];
function carried(t) {
  let i = CARRY.findIndex(([at]) => at > t);
  if (i < 0) i = CARRY.length;
  const [t0, a0, d0] = CARRY[Math.max(0, i - 1)];
  const [t1, a1, d1] = CARRY[Math.min(CARRY.length - 1, i)];
  const w = t1 > t0 ? smoother(t0, t1, t) : 0;
  return { at: lerp(a0, a1, w), dir: unit(lerp(d0, d1, w)) };
}
const chestFrame = (t, camera) =>
  gazeFrame(
    {
      yaw: camera.yaw + 0.6 * wrap(facing(t) - camera.yaw),
      pitch: camera.pitch * 0.12,
    },
    camera.path,
  );
/** Where each blow lands: his shoulder, then the side of his head. */
export const blowsAt = {
  first: () => {
    const [x, , z] = hunterHead(C.first);
    return [x + 0.35, 1.25, z + 0.26];
  },
  second: () => {
    const [x, y, z] = hunterHead(C.second);
    return [x + 0.12, y - 0.06, z + 0.1];
  },
};
const LAID_UP = CHEST.top + 0.014;
export function barAt(t, camera) {
  const frame = chestFrame(t, camera);
  const hold = carried(t);
  const shake = 0.002 + 0.004 * pulse(t, C.seize, 0.3, 9);
  const shiver = [0, 1, 2].map((i) => shake * noise(t * 8, 300 + i));
  const at = frame.point(hold.at).map((v, i) => v + shiver[i]);
  let dir = frame.vector(hold.dir).map((v, i) => v + 2.2 * shiver[i]);
  for (const [name, when] of [
    ["first", C.first],
    ["second", C.second],
  ]) {
    const w =
      smoother(when - 0.1, when, t) *
      (1 - smoother(when + 0.02, when + 0.14, t));
    if (w > 0) {
      const aim = blowsAt[name]();
      dir = lerp(unit(dir), unit(aim.map((v, i) => v - at[i])), w);
    }
  }
  // Both palms forward when he holds it off.
  const off =
    smoother(C.seize - 0.35, C.seize, t) *
    (1 - smoother(C.shove + 0.3, C.shove + 0.6, t));
  const palm = lerp(
    frame.vector([-1, -0.25, 0.25]),
    frame.vector([0, -0.35, 0.93]),
    off,
  );
  const laid = smoother(C.lay - 0.3, C.lay + 0.08, t);
  const place = [chestAt(t) - 0.3, UPPER + LAID_UP, CHEST.z - 0.03];
  return {
    at: lerp(at, place, laid),
    dir: unit(lerp(dir, [1, 0, 0.02], laid)),
    palm: unit(lerp(palm, [0.1, -1, -0.1], laid)),
    laid,
  };
}

/* ---- The whole image ------------------------------------------------------------- */
const shake = (t, rate, seed) => noise(t * rate, seed);
export function sampleEpisode(time) {
  const t = clamp(time, 0, DURATION);
  const fear = track(
    [
      [0, 0.34],
      [8, 0.34],
      [C.hear + 0.4, 0.6],
      [C.corner + 0.6, 0.75],
      [17.5, 0.55],
      [C.surge, 0.5],
      [C.surge + 0.25, 1],
      [C.down, 1],
      [33, 0.7],
      [37, 0.45],
      [44, 0.35],
      [55, 0.4],
      [C.listen, 0.55],
      [66, 0.6],
      [69, 0.45],
      [75, 0.25],
      [C.end, 0.18],
    ],
    t,
  );
  const breath = mix(
    Math.sin((t * 2 * Math.PI) / 3.6),
    Math.sin((t * 2 * Math.PI) / 1.3),
    smooth(0.3, 0.9, fear),
  );
  const jolt =
    1.3 * pulse(t, C.surge + 0.04, 0.05, 0.5) +
    0.9 * pulse(t, C.seize, 0.06, 0.45) +
    0.7 * pulse(t, C.shove, 0.06, 0.4) +
    0.35 * pulse(t, C.bump, 0.05, 0.35) +
    0.9 * pulse(t, C.first, 0.03, 0.35) +
    1.2 * pulse(t, C.second, 0.03, 0.45) +
    0.3 * pulse(t, C.down, 0.05, 0.3) +
    0.3 * pulse(t, C.shut, 0.05, 0.3) +
    0.35 * pulse(t, C.wedged, 0.06, 0.35);
  // While it holds him he goes where it pulls.
  const torn =
    smoother(C.seize, C.seize + 0.15, t) *
    (1 - smoother(C.shove - 0.05, C.shove + 0.2, t));
  const body = standing(t, breath);
  const speed = (walkedAt(t + 0.08) - walkedAt(t - 0.08)) / 0.16;
  const running = smooth(1.3, 2.6, speed);
  const gaze = look(t);
  const nerves = 1 + 1.1 * fear;
  const path = pathAt(t);
  const camera = {
    yaw:
      gaze.yaw +
      0.007 * nerves * shake(t, 0.9, 211) +
      dart(221, t) +
      0.05 * torn * shake(t, 4.2, 231),
    pitch:
      gaze.pitch +
      0.007 * nerves * shake(t, 1.1, 212) +
      dart(222, t) +
      (0.004 + 0.006 * fear) * breath +
      0.04 * jolt +
      0.04 * torn * shake(t, 4.6, 232) +
      (0.007 + 0.012 * running) * body.gait * Math.cos(body.phase * 2),
    roll:
      (0.012 + 0.011 * running) * body.gait * Math.sin(body.phase) +
      0.009 * nerves * shake(t, 0.6, 213) +
      0.07 * torn * shake(t, 3.1, 233) -
      0.05 * pulse(t, C.first - 0.05, 0.1, 0.4) -
      0.07 * pulse(t, C.second - 0.05, 0.1, 0.45),
    lift:
      0.006 * breath +
      (0.013 + 0.022 * running) * body.gait * Math.abs(Math.sin(body.phase)),
    fov:
      3.5 * jolt +
      track(
        [
          [0, 62],
          [7, 60],
          [C.hide, 60],
          [C.corner + 0.6, 40],
          [16.3, 40],
          [17.2, 62],
          [C.surge, 64],
          [C.surge + 0.4, 68],
          [C.down, 66],
          [30, 58],
          [C.go + 1, 66],
          [C.found, 60],
          [C.name, 50],
          [42, 52],
          [42.7, 60],
          [C.effects, 58],
          [50.2, 54],
          [C.sign + 0.3, 50],
          [53.5, 64],
          [C.push, 68],
          [C.listen, 62],
          [C.key, 58],
          [C.inside, 68],
          [68, 66],
          [C.heave, 66],
          [73.4, 62],
          [C.end, 58],
        ],
        t,
      ),
    path,
    free: 1,
    near: 0.14,
  };
  const lids = Math.max(
    1 - smoother(0.05, 0.75, t),
    blinks(
      t,
      [
        2.1, 4.1, 6.9, 9.3, 11.3, 15.9, 17.4, 20.3, 23.2, 26.2, 28.8, 29.9,
        32.4, 36.0, 38.2, 40.6, 42.9, 45.9, 48.8, 51.6, 53.9, 56.5, 59.1, 61.7,
        64.3, 66.6, 69.3, 71.2, 73.2, 75.6, 78.2,
      ],
      0.06,
      0.12,
    ),
    t >= C.end ? 1 : 0,
  );

  /* Hands */
  const between = (a, b, c, d) => smoother(a, b, t) * (1 - smoother(c, d, t));
  const frame = chestFrame(t, camera);
  const bar = barAt(t, camera);
  const gripped = fist("R", bar.at, bar.dir, bar.palm);
  const letGo = smoother(C.lay + 0.1, C.lay + 0.4, t);
  const keys = keysAt(t, gazeFrame(camera, path));
  const far = bar.at.map((v, i) => v + 0.5 * (BAR.length / 0.84) * bar.dir[i]);
  const entrance = entranceAt(t);
  const leaf = flatDoorAt(t);
  const shut = leafPoint(leaf, LEAF - 0.1, 1.2, -0.03);
  const chest = [chestAt(t) + 0.445, UPPER + 0.66, CHEST.z];
  const shoveHand = (side) => {
    const out = side === "L" ? 1 : -1;
    // Facing -x his left is +z.
    return {
      world: true,
      weight: between(
        C.heave - 0.35,
        C.heave - 0.04,
        C.wedged + 0.05,
        C.wedged + 0.45,
      ),
      target: [chest[0] + 0.04, chest[1] - 0.07, chest[2] + 0.15 * out],
      fingers: [-0.12, 0.97, -0.12 * out],
      palm: [-1, -0.05, 0],
      curl: 0.14,
      elbow: [0.5, -0.5, 0.75 * out],
    };
  };
  // Thumb and index on the bow of the key.
  const taking = pinch("L", keys.at, [-0.5, -0.82, -0.2], [-0.3, -0.35, -0.8]);
  const showing = pinch(
    "L",
    keys.at,
    frame.vector([0.42, 0.66, 0.5]),
    frame.vector([0.75, -0.5, 0.1]),
  );
  const locking = pinch("L", keys.at, [0.3, 0.12, -0.94], [0.86, -0.42, 0.22]);
  const blendGoal = (a, b, k) => ({
    world: true,
    target: lerp(a.target, b.target, k),
    fingers: unit(lerp(a.fingers, b.fingers, k)),
    palm: unit(lerp(a.palm, b.palm, k)),
  });
  const raised = smoother(C.take + 0.1, C.take + 0.9, t);
  const atLock =
    smoother(C.key - 0.6, C.key - 0.15, t) *
    (1 - smoother(C.ajar + 0.2, C.ajar + 0.7, t));
  const keyHand = blendGoal(
    blendGoal(taking, showing, raised),
    locking,
    atLock,
  );

  const hands = {
    L: [
      {
        weight: 0.85 * between(C.surge + 0.05, C.surge + 0.35, 20.2, 20.6),
        target: [-0.22, -0.18, 0.42],
        fingers: [0.15, 0.9, 0.35],
        palm: [0.1, -0.3, 0.95],
        curl: 0.3,
        elbow: [-0.7, -0.7, 0],
      },
      // The other end of the bar.
      {
        ...fist(
          "L",
          far,
          bar.dir.map((v) => -v),
          frame.vector([0, -0.35, 0.93]),
        ),
        weight: between(
          C.seize - 0.35,
          C.seize - 0.02,
          C.shove + 0.3,
          C.shove + 0.65,
        ),
        curl: 1.1,
        grasp: between(C.seize - 0.1, C.seize, C.shove + 0.28, C.shove + 0.4),
        elbow: frame.vector([-0.75, -0.65, -0.1]),
      },
      {
        weight:
          0.8 * between(23.2, 23.8, 25.6, 26.2) +
          0.8 * between(26.3, 26.7, 28.0, 28.9),
        target: [-0.25, -0.22, 0.38],
        fingers: [0.2, 0.85, 0.4],
        palm: [0.25, -0.35, 0.9],
        curl: 0.45,
        elbow: [-0.8, -0.6, 0],
      },
      {
        ...keyHand,
        weight: between(C.take - 0.5, C.take - 0.02, 64.0, 64.5),
        curl: 0.6,
        pinch: between(C.take - 0.14, C.take + 0.04, 64.2, 64.5),
        elbow: lerp([0.5, -0.4, 0.7], frame.vector([-0.6, -0.75, 0]), raised),
      },
      // The glazed door of the building, with the keys still in his hand.
      {
        world: true,
        weight: between(
          C.push - 0.4,
          C.push - 0.04,
          C.push + 0.42,
          C.push + 0.7,
        ),
        target: entrancePoint(entrance, 0.62, 1.14, 0.075),
        fingers: [-0.35, 0.9, 0.1],
        palm: [-Math.cos(entrance), 0, Math.sin(entrance)],
        curl: 0.5,
        elbow: [0.5, -0.7, 0.5],
      },
      // Door 24: pushed from outside, then closed behind him.
      {
        world: true,
        weight: between(
          C.ajar + 0.45,
          C.ajar + 0.75,
          C.ajar + 1.05,
          C.ajar + 1.35,
        ),
        target: leafPoint(leaf, LEAF - 0.24, 1.16, 0.072),
        fingers: [0.15, 0.95, -0.25],
        palm: [-Math.sin(leaf), 0, -Math.cos(leaf)],
        curl: 0.15,
        elbow: [-0.6, -0.75, 0.2],
      },
      // Caught by its edge, then pushed home with a flat hand.
      {
        ...fist(
          "L",
          leafPoint(leaf, LEAF, 1.18, 0),
          [0, 1, 0],
          [-Math.cos(leaf), 0, Math.sin(leaf)],
        ),
        weight: between(66.7, 67.02, C.shut - 0.4, C.shut - 0.2),
        curl: 0.9,
        elbow: [0.5, -0.75, 0.2],
      },
      {
        world: true,
        weight:
          smooth(0.85, 0.5, leaf) *
          between(C.shut - 0.5, C.shut - 0.25, C.shut + 0.25, C.shut + 0.5),
        target: [
          shut[0] - 0.045 * Math.sin(leaf),
          shut[1],
          shut[2] - 0.045 * Math.cos(leaf),
        ],
        fingers: [0.1, 0.97, 0.15],
        palm: [Math.sin(leaf), 0, Math.cos(leaf)],
        curl: 0.12,
        elbow: [0.5, -0.75, -0.4],
      },
      {
        ...pinch(
          "L",
          leafPoint(leaf, LEAF - 0.07, 1.26, -0.07),
          [0.18, 0.45, 0.87],
          [0.2, -0.85, 0.45],
        ),
        weight: between(
          C.bolt - 0.35,
          C.bolt - 0.03,
          C.bolt + 0.3,
          C.bolt + 0.6,
        ),
        curl: 0.6,
        pinch: between(C.bolt - 0.12, C.bolt, C.bolt + 0.28, C.bolt + 0.4),
        elbow: [0.5, -0.75, -0.3],
      },
      shoveHand("L"),
    ],
    R: [
      {
        ...gripped,
        weight: 1 - letGo,
        curl: mix(0.3, 1.15, 1 - letGo),
        grasp: 1 - smoother(C.lay + 0.08, C.lay + 0.2, t),
        elbow: lerp(
          frame.vector([0.75, -0.65, -0.1]),
          [0.3, -0.4, -0.8],
          bar.laid,
        ),
      },
      shoveHand("R"),
    ],
  };

  const shown = (a, b) =>
    smoother(a, a + 0.35, t) * (1 - smoother(b, b + 0.3, t));
  const pages = [
    ["kill", C.kill, C.bonus - 0.25],
    ["precision", C.bonus, 33.3],
    ["human", C.name, C.loot - 0.35],
    ["loot", C.loot, 42.1],
    ["effects", C.effects, C.credits - 0.3],
    ["wallet", C.credits, 48.7],
    ["feat", C.feat, C.level - 0.3],
    ["level3", C.level, C.end - 0.35],
  ];
  const page = pages.findLast(([, from]) => t >= from - 0.05) ?? pages[0];
  const label = ["human", "loot"].includes(page[0]);
  return {
    pose: body.pose,
    standing: { yaw: body.yaw },
    camera,
    lids,
    inner: false,
    blur:
      0.9 * (1 - smoother(0.3, 1.3, t)) +
      0.1 * pulse(t, C.second + 0.1, 0.1, 0.5),
    acute: 0.75,
    surge: 0.5 * pulse(t, C.level + 0.1, 0.25, 1.2),
    hands,
    page: page[0],
    countdown: 0,
    system: shown(page[1], page[2]),
    pulse: 0.75 * pulse(t, page[1] + 0.1, 0.1, 0.6),
    panel: label
      ? {
          at: [MAN.x + 0.55, 1.16, MAN.z + 0.3],
          size: 1.35,
        }
      : null,
    anchor: {
      yaw: camera.yaw,
      pitch:
        camera.pitch + (["kill", "precision"].includes(page[0]) ? 0.1 : 0.03),
    },
    sheet: null,
    fear,
    bar: { at: bar.at, dir: bar.dir, across: gripped.across },
    keys,
    doors: {
      entrance,
      door: leaf,
      lever: leverAt(t),
      lock: lockAt(t),
      bolt: boltAt(t),
      chest: chestAt(t),
      curtain: 0.62,
    },
    indoors: smooth(56.2, 57.6, t),
    flat: smooth(C.ajar + 0.6, C.inside + 0.4, t),
    corner: cornerAt(t),
    far: farAt(t),
    hunter: hunterAt(t),
    man: t > 30 && t < 58 ? DEAD_MAN : null,
  };
}
/** Even at rest his eyes jump from one detail to the next. */
function dart(seed, t) {
  const at = (u) => 0.006 * noise(Math.floor(u * 1.9) * 1.7 + 0.5, seed);
  const u = t * 1.9;
  const k = Math.floor(u);
  return mix(at((k - 0.5) / 1.9), at(t), smooth(0, 0.14, u - k));
}
export const captionAt = (t) => timeWords(CAPTIONS, t);
