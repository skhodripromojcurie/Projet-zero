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
import { CUES as BEFORE } from "../ep4/cues.js";
import {
  LAST as THIRD_END,
  sampleEpisode as lastEpisode,
} from "../ep4/timeline.js";
import { cartonAt } from "../ep3/props.js";
import { CUES as THIRD } from "../ep3/cues.js";
import { SHOP } from "../environments/shop-plan.js";
import { EXIT, SERVICE } from "../environments/exit-plan.js";
import { sliderAt } from "../environments/backpack.js";
import { createGaze, wrap } from "../pov/gaze.js";
import { fist, gazeFrame, lerp, pinch, unit } from "../pov/held.js";
import { createWalker, timeWords } from "../pov/take.js";
import { CAPTIONS, CUES, DURATION } from "./cues.js";
import {
  manAt,
  SNATCH,
  thirdAt,
  trappedAt,
  trappedHead,
  womanAt,
} from "./people.js";
import {
  bottleIn,
  DRAWER_AT,
  drawerAt,
  EXIT_X,
  exitDoorAt,
  FLOOR,
  INNER,
  innerDoorAt,
  kitAt,
  ON_CRATE,
  ON_STOOL,
  panicBarAt,
  passage,
  SERVICE_HINGE,
  serviceDoorAt,
  strayAt,
  up,
} from "./props.js";
export { CAPTIONS, CUES, DURATION, SHOTS } from "./cues.js";

// Épisode 5, through Adam's eyes: one take, from the very last image of
// episode 4. Every value is an absolute function of time.
const LAST = lastEpisode(BEFORE.end - 0.001);
const START = LAST.camera;
const OPENED = THIRD_END.storeDoor;
const STRAY = cartonAt(11, THIRD.end);

/* ---- Where he stands: [time, x, height, z] -------------------------------- */
const PATH = [
  [0, START.path[0], START.path[1] - FLOOR, START.path[2]],
  [CUES.hit, START.path[0], 1.46, START.path[2]],
  [1.6, -20.2, 1.48, -1.17],
  [3.0, -20.18, 1.49, -1.16],
  [CUES.back, -20.24, 1.52, -1.2],
  [5.9, -20.36, 1.56, -1.85],
  [6.6, -20.34, 1.47, -2.54],
  [9.9, -20.34, 1.46, -2.55],
  [10.4, -20.44, 1.54, -2.16],
  [CUES.take, -20.34, 1.47, -2.54],
  [11.6, -20.42, 1.55, -2.4],
  [12.4, -20.36, 1.6, -1.55],
  [13.0, -19.9, 1.6, -1.08],
  [13.6, -19.05, 1.6, -1.3],
  [14.25, -18.25, 1.56, -2.15],
  [CUES.lay, -17.9, 1.48, -2.5],
  [15.15, -17.92, 1.48, -2.56],
  [CUES.set - 0.1, -18.08, 1.47, -3.06],
  [16.45, -17.84, 1.42, -3.45],
  [CUES.pull, -17.8, 1.4, -3.47],
  [CUES.pull + 0.65, -18.08, 1.45, -3.5],
  [CUES.kit, -18.0, 1.43, -3.5],
  [18.5, -18.08, 1.48, -3.42],
  [CUES.shut, -18.08, 1.48, -3.4],
  [CUES.stow - 0.2, -18.07, 1.48, -3.1],
  [23.6, -18.08, 1.52, -3.12],
  [CUES.first - 0.1, -17.93, 1.42, -3.52],
  [CUES.first + 0.15, -17.93, 1.42, -3.52],
  [CUES.first + 0.85, -18.07, 1.47, -3.16],
  [CUES.second - 0.1, -17.88, 1.4, -3.56],
  [CUES.second + 0.15, -17.88, 1.4, -3.56],
  [CUES.second + 0.85, -18.07, 1.47, -3.14],
  [CUES.third - 0.1, -17.88, 1.4, -3.46],
  [CUES.third + 0.15, -17.88, 1.4, -3.46],
  [CUES.third + 0.85, -18.07, 1.47, -3.1],
  [CUES.zip, -18.08, 1.44, -3.04],
  [CUES.zipped, -18.08, 1.44, -2.98],
  [CUES.sling, -18.1, 1.5, -3.02],
  [CUES.slung, -18.12, 1.6, -2.9],
  [CUES.bar - 0.15, -17.84, 1.48, -2.52],
  [CUES.bar + 0.15, -17.84, 1.49, -2.5],
  [33.2, -17.98, 1.6, -2.52],
  [CUES.step, -18.0, 1.6, -2.55],
  [35.0, -18.24, 1.59, -2.56],
  [36.0, -18.42, 1.58, -2.55],
  [CUES.break, -18.45, 1.58, -2.55],
  [CUES.break + 0.4, -18.68, 1.5, -2.52],
  [39.3, -18.72, 1.57, -2.5],
  [CUES.turn, -18.74, 1.58, -2.42],
  [41.0, -18.72, 1.6, -1.95],
  [41.9, -18.85, 1.6, -1.45],
  [42.6, -19.1, 1.6, -1.22],
  [43.3, -19.6, 1.6, -1.05],
  [CUES.trip, -20.12, 1.57, -1.14],
  [CUES.slam - 0.15, -20.62, 1.57, -1.14],
  [CUES.slam + 0.1, -20.64, 1.55, -1.12],
  [CUES.slam + 0.5, -20.44, 1.54, -1.3],
  [CUES.latched, -20.2, 1.53, -1.42],
  [CUES.run, -20.38, 1.57, -1.66],
  [46.2, -20.72, 1.6, -2.45],
  [47.0, -21.6, 1.6, -2.8],
  [47.9, -22.75, 1.6, -2.75],
  [CUES.found, -23.35, 1.6, -2.3],
  [49.5, -23.58, 1.59, -1.95],
  [CUES.push - 0.1, -23.86, 1.55, -1.62],
  [CUES.push + 0.2, -23.9, 1.56, -1.62],
  [51.5, -24.35, 1.6, -1.6],
  [CUES.brake - 0.15, -24.9, 1.6, -1.6],
  [CUES.brake + 0.25, -24.98, 1.54, -1.62],
  [53.4, -24.74, 1.58, -1.64],
  [57, -24.72, 1.59, -1.64],
  [61.9, -24.74, 1.59, -1.63],
  [62.7, -25.0, 1.56, -1.6],
  [CUES.grab + 0.05, -25.0, 1.56, -1.6],
  [CUES.grab + 0.45, -24.62, 1.55, -1.72],
  [CUES.round, -24.66, 1.59, -1.74],
  [65.3, -25.6, 1.6, -1.8],
  [66.0, -26.55, 1.6, -1.74],
  [CUES.panic, -27.24, 1.52, -1.52],
  [67.0, -27.2, 1.54, -1.52],
  [67.9, -27.1, 1.58, -1.54],
  [CUES.shoulder - 0.3, -27.14, 1.54, -1.52],
  [CUES.shoulder + 0.05, -27.36, 1.5, -1.48],
  [69.3, -27.5, 1.55, -1.42],
  [CUES.out, -28.35, 1.6, -1.25],
  [CUES.close - 0.1, -28.95, 1.58, -1.6],
  [CUES.close + 0.35, -28.68, 1.55, -1.82],
  [CUES.closed, -28.22, 1.5, -1.38],
  [CUES.blow, -28.2, 1.49, -1.36],
  [CUES.blow + 0.4, -28.42, 1.49, -1.5],
  [CUES.yard, -28.6, 1.5, -1.48],
  [74.6, -29.2, 1.59, -1.3],
  [76.4, -29.55, 1.61, -1.35],
  [CUES.last, -29.6, 1.61, -1.38],
  [CUES.last + 0.3, -29.72, 1.57, -1.4],
];
const along = [1, 2, 3].map((i) => flow(PATH.map((key) => [key[0], key[i]])));
export const pathAt = (t) => [along[0](t), FLOOR + along[1](t), along[2](t)];

/* ---- What he looks at ------------------------------------------------------- */
const pane = (y, z) => up([SHOP.front, y, z]);
const LOOKS = [
  [0, 0, { yaw: START.yaw, pitch: START.pitch }],
  [CUES.hit + 0.08, 0.3, pane(1.62, -3.06)],
  [2.65, 0.5, pane(1.45, -2.9)],
  [3.7, 0.7, pane(1.6, -3.1)],
  [CUES.back - 0.25, 0.75, [-20.15, FLOOR + 1.0, -3.6]],
  [5.9, 0.7, ON_CRATE],
  [CUES.call + 0.05, 0.36, [-19.86, FLOOR + 1.35, -1.12]],
  [10.75, 0.4, ON_CRATE],
  [11.55, 0.6, [-19.6, FLOOR + 1.25, -1.05]],
  [12.9, 0.45, pane(1.45, -3.0)],
  [13.7, 0.5, [-17.45, FLOOR + 1.0, -2.75]],
  [15.0, 0.45, up([ON_STOOL[0], 0.85, ON_STOOL[2] - 0.05])],
  [CUES.set + 0.05, 0.45, [-17.55, FLOOR + 0.88, -3.66]],
  [CUES.kit + 0.25, 0.5, (t) => kitAt(t).at],
  [CUES.stow + 0.15, 0.55, { yaw: Math.PI / 2 - 0.02, pitch: -0.03 }],
  [CUES.first - 0.45, 0.45, [-17.6, FLOOR + 0.9, -3.68]],
  [CUES.first + 0.35, 0.4, [-17.72, FLOOR + 1.06, -3.08]],
  [CUES.second - 0.42, 0.42, [-17.6, FLOOR + 0.9, -3.66]],
  [CUES.second + 0.35, 0.4, [-17.72, FLOOR + 1.06, -3.06]],
  [27.05, 0.38, [-17.6, FLOOR + 0.92, -3.6]],
  [CUES.third + 0.4, 0.35, [-17.72, FLOOR + 1.06, -3.04]],
  [28.56, 0.25, pane(1.35, -2.85)],
  [28.98, 0.3, [-17.72, FLOOR + 1.06, -2.98]],
  [30.02, 0.3, pane(1.35, -2.9)],
  [30.38, 0.3, [-17.75, FLOOR + 1.1, -2.95]],
  [31.12, 0.4, pane(1.38, -2.95)],
  [CUES.bar - 0.5, 0.4, [-17.4, FLOOR + 1.02, -2.78]],
  [32.85, 0.5, pane(1.4, -2.9)],
  [CUES.break + 0.45, 0.35, [-15.6, FLOOR + 0.5, -2.3]],
  [38.3, 0.5, [-15.0, FLOOR + 1.1, -3.4]],
  [39.3, 0.4, [-15.9, FLOOR + 0.6, -2.3]],
  [CUES.turn - 0.05, 0.55, [-19.66, FLOOR + 1.3, -1.02]],
  [CUES.glance - 0.16, 0.62, [-16.9, FLOOR + 1.15, -0.68]],
  [42.56, 0.64, [-19.9, FLOOR + 1.2, -1.1]],
  [43.3, 0.34, [-20.5, FLOOR + 0.35, -0.95]],
  [CUES.slam - 0.5, 0.56, [-20.2, FLOOR + 1.2, -0.72]],
  [CUES.slam + 0.3, 0.45, [-19.66, FLOOR + 1.25, -1.2]],
  [CUES.run - 0.15, 0.4, [-20.75, FLOOR + 1.0, -4.1]],
  [CUES.run + 0.3, 0.55, [-23.0, FLOOR + 0.95, -3.3]],
  [47.2, 0.55, [-24.3, FLOOR + 1.35, -1.9]],
  [CUES.found, 0.5, [-24.35, FLOOR + 1.56, -1.6]],
  [CUES.push - 0.45, 0.35, [-24.3, FLOOR + 1.12, -1.38]],
  [CUES.push + 0.35, 0.5, [-27.5, FLOOR + 1.45, -1.5]],
  [CUES.brake - 0.12, 0.3, trappedHead],
  [55.6, 0.6, [-26.4, FLOOR + 0.3, -0.9]],
  [56.35, 0.4, trappedHead],
  [
    CUES.label + 0.1,
    0.45,
    [trappedHead[0], trappedHead[1] + 0.2, trappedHead[2]],
  ],
  [61.3, 0.5, trappedHead],
  [61.8, 0.48, [-22, FLOOR + 1.35, -1.3]],
  [62.4, 0.4, [-25.5, FLOOR + 0.25, -1.1]],
  [CUES.grab - 0.06, 0.2, [SNATCH[0] - 0.06, FLOOR + 0.05, SNATCH[1]]],
  [CUES.grab + 0.75, 0.5, trappedHead],
  [CUES.round + 0.1, 0.55, [-26.3, FLOOR + 0.55, -1.6]],
  [65.5, 0.55, [EXIT_X + 0.1, FLOOR + 1.08, -1.5]],
  [CUES.burst + 0.03, 0.56, [-20.1, FLOOR + 1.35, -1.1]],
  [68.08, 0.56, [EXIT_X + 0.1, FLOOR + 1.1, -1.46]],
  [CUES.shoulder + 0.35, 0.5, [-31.5, FLOOR + 1.3, -1.7]],
  [CUES.out, 0.62, [-28.1, FLOOR + 1.25, -1.72]],
  [CUES.close + 0.35, 0.6, [EXIT_X, FLOOR + 1.3, -1.35]],
  [72.75, 0.9, [-32.7, FLOOR + 0.85, 0.1]],
  [74.3, 0.75, [-31.2, FLOOR + 0.25, -2.6]],
  [75.4, 1.0, [-31.9, FLOOR + 1.15, -9]],
  [77.3, 0.8, [-31.7, FLOOR + 2.6, -12]],
  [CUES.last + 0.05, 0.5, [EXIT_X, FLOOR + 1.25, -1.5]],
];
const { look, facing } = createGaze({
  looks: LOOKS,
  pathAt,
  duration: DURATION,
  first: wrap(LAST.standing.yaw),
});
export const gazeAt = look;
export const { walkedAt, pacedAt, standing } = createWalker(
  pathAt,
  facing,
  DURATION,
  (speed) => mix(0.45, 0.85, smooth(0.8, 2.2, speed)),
);

/* ---- The bag: open on the crate, in his hand, on the stool, on his back ----- */
const BACKED = [-0.06, -0.33, -0.2];
export function bagAt(t) {
  const { take, lift, set, zip, zipped, sling, slung } = CUES;
  const body = gazeFrame({ yaw: facing(t), pitch: 0 }, pathAt(t));
  const gait = Math.sin(Math.PI * pacedAt(t));
  const moving = smooth(
    0.1,
    0.8,
    (walkedAt(t + 0.1) - walkedAt(t - 0.1)) / 0.2,
  );
  const YAW = -Math.PI / 2 + 0.06;
  const turnTo = (to) => YAW + wrap(to - YAW);
  const common = { gape: 1, zip: 1, sag: 0.91 };
  if (t < lift)
    return {
      at: ON_CRATE,
      yaw: YAW,
      swing: [0, 0.01 * pulse(t, 6.8, 0.2, 0.5)],
      ...common,
      held: 0,
    };
  if (t < sling) {
    const up1 = smoother(lift, lift + 0.5, t);
    const down = smoother(set - 0.75, set, t);
    const hang = body.point([-0.25, -0.78 + 0.02 * gait * moving, 0.2]);
    const from = lerp([ON_CRATE[0], ON_CRATE[1], ON_CRATE[2]], hang, up1);
    from[1] += 0.16 * Math.sin(Math.PI * up1);
    const at = lerp(from, ON_STOOL, down);
    at[1] += 0.2 * Math.sin(Math.PI * down);
    const standing = smooth(set - 0.08, set + 0.08, t);
    const k = up1 * (1 - down);
    return {
      at,
      yaw: YAW + wrap(turnTo(facing(t) - Math.PI / 2) - YAW) * k,
      swing: [
        0.07 * gait * moving * k +
          0.03 * noise(t * 1.1, 61) * k -
          0.04 * pulse(t, set, 0.08, 0.35),
        0.05 * noise(t * 0.9, 62) * k + 0.03 * pulse(t, zip, 0.15, 0.8),
      ],
      zip: 1 - smoother(zip, zipped, t),
      gape: clamp(
        mix(1, 0.55, k) * (1 - smooth(zip - 0.1, zipped - 0.1, t)) - 0.0,
        0,
        1,
      ),
      sag: mix(0.91, 0.35, k) * mix(0.9, 1, standing),
      held: k,
    };
  }
  // Up by its handle, round his left side, and onto his shoulder.
  const u = smoother(sling + 0.15, slung, t);
  const arc = [
    [-0.2, -0.45, 0.34],
    [-0.56, -0.3, 0.12],
    [-0.44, -0.26, -0.18],
    BACKED,
  ];
  const s = u * 3;
  const i = Math.min(2, Math.floor(s));
  const offset = lerp(arc[i], arc[i + 1], s - i);
  const worn = body.point([
    offset[0] + 0.012 * gait * moving * u,
    offset[1] + 0.022 * Math.abs(gait) * moving * u,
    offset[2],
  ]);
  const k = smoother(sling, sling + 0.35, t);
  return {
    at: lerp(ON_STOOL, worn, k),
    yaw: turnTo(YAW) + wrap(facing(t) + Math.PI - YAW) * u,
    swing: [
      0.05 * gait * moving * u - 0.3 * Math.sin(Math.PI * u),
      0.05 * gait * moving * u,
    ],
    zip: 0,
    gape: 0,
    sag: 0.5,
    held: 1 - u,
  };
}

/* ---- The bar ------------------------------------------------------------------ */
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
const RUN = [
  [0.29, -0.44, 0.28],
  [-0.1, 0.25, 0.95],
];
const CARRY = [
  [0, [0.25, -0.33, 0.36], [-0.2, 0.72, 0.66]],
  [1.4, [0.25, -0.33, 0.36], [-0.2, 0.72, 0.66]],
  [CUES.back, ...READY],
  [6.5, ...HUNG],
  [CUES.call, ...HUNG],
  [CUES.call + 0.4, ...READY],
  [10.9, ...HUNG],
  [13.8, ...HUNG],
  [CUES.lay - 0.35, [0.2, -0.4, 0.42], [-0.9, 0.1, 0.35]],
  [CUES.bar + 0.35, [0.2, -0.4, 0.42], [-0.9, 0.1, 0.35]],
  [33.3, ...READY],
  [CUES.step + 0.3, ...READY],
  [36.3, [0.24, -0.27, 0.42], [-0.38, 0.75, 0.52]],
  [CUES.break + 0.2, [0.26, -0.24, 0.34], [-0.5, 0.8, 0.3]],
  [39.5, [0.24, -0.3, 0.4], [-0.38, 0.7, 0.6]],
  [41, ...RUN],
  [51.5, ...RUN],
  [CUES.raise + 0.35, ...GUARD],
  [56, [0.21, -0.24, 0.43], [-0.42, 0.82, 0.34]],
  [62.3, [0.22, -0.28, 0.42], [-0.4, 0.78, 0.44]],
  [CUES.grab + 0.3, ...GUARD],
  [CUES.round + 0.6, ...READY],
  [66, ...RUN],
  [CUES.shoulder, [0.3, -0.5, 0.2], [0, 0.0, 1]],
  [CUES.out, ...RUN],
  [CUES.closed, [0.28, -0.52, 0.22], [0.05, -0.35, 0.94]],
  [CUES.yard, ...HUNG],
  [CUES.last, ...HUNG],
  [CUES.last + 0.3, ...READY],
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
/** Flat on the edge of the counter, its far end to his left. */
const LAID = { at: up([-17.368, 1.0115, -2.7]), dir: [0, 0, -1] };
const PALM_DOWN = [0.12, -1, 0];
function barAt(t, camera) {
  const frame = chestFrame(t, camera);
  const hold = carried(t);
  const shake =
    0.002 +
    0.004 * pulse(t, CUES.break, 0.3, 3) +
    0.003 * pulse(t, CUES.raise, 0.4, 8);
  const shiver = [0, 1, 2].map((i) => shake * noise(t * 8, 300 + i));
  const own = {
    at: frame.point(hold.at).map((v, i) => v + shiver[i]),
    dir: frame.vector(hold.dir).map((v, i) => v + 2.2 * shiver[i]),
    palm: frame.vector([-1, -0.25, 0.25]),
  };
  const first = smoother(0, 0.7, t);
  const from = {
    at: lerp(LAST.bar.at, own.at, first),
    dir: unit(lerp(LAST.bar.dir, own.dir, first)),
    palm: own.palm,
  };
  const laid =
    smoother(CUES.lay - 0.3, CUES.lay + 0.08, t) *
    (1 - smoother(CUES.bar + 0.05, CUES.bar + 0.4, t));
  return {
    at: lerp(from.at, LAID.at, laid),
    dir: unit(lerp(from.dir, LAID.dir, laid)),
    palm: unit(lerp(from.palm, PALM_DOWN, laid)),
    laid,
  };
}

/* ---- The whole image ------------------------------------------------------------ */
export function sampleEpisode(time) {
  const t = clamp(time, 0, DURATION);
  const C = CUES;
  const fear = track(
    [
      [0, LAST.fear],
      [C.hit + 0.2, 1],
      [4.5, 0.6],
      [8.5, 0.38],
      [C.call + 0.15, 0.75],
      [12.5, 0.5],
      [18.5, 0.38],
      [24, 0.5],
      [28.6, 0.68],
      [33, 0.66],
      [C.break + 0.2, 1],
      [47, 0.9],
      [50, 0.75],
      [C.brake + 0.3, 1],
      [57, 0.6],
      [61.5, 0.55],
      [C.grab + 0.1, 1],
      [C.out, 1],
      [C.blow, 1],
      [75, 0.55],
      [C.last - 0.1, 0.4],
      [C.last + 0.2, 0.9],
    ],
    t,
  );
  const breath = mix(
    Math.sin((t * 2 * Math.PI) / 3.4),
    Math.sin((t * 2 * Math.PI) / 1.25),
    smooth(0.3, 0.9, fear),
  );
  const jolt =
    1.0 * pulse(t, C.hit + 0.04, 0.05, 0.4) +
    0.5 * pulse(t, C.call + 0.04, 0.06, 0.4) +
    0.25 * pulse(t, 24.34, 0.06, 0.35) +
    0.4 * pulse(t, 28.54, 0.06, 0.35) +
    1.4 * pulse(t, C.break + 0.03, 0.05, 0.6) +
    0.5 * pulse(t, C.trip + 0.06, 0.06, 0.4) +
    0.6 * pulse(t, 45.93, 0.05, 0.35) +
    0.6 * pulse(t, C.brake, 0.08, 0.5) +
    1.1 * pulse(t, C.grab - 0.02, 0.06, 0.45) +
    0.5 * pulse(t, C.panic + 0.08, 0.05, 0.35) +
    0.8 * pulse(t, C.burst + 0.04, 0.05, 0.4) +
    1.1 * pulse(t, C.shoulder - 0.02, 0.05, 0.4) +
    1.0 * pulse(t, C.blow + 0.02, 0.05, 0.45) +
    0.8 * pulse(t, C.last + 0.02, 0.05, 0.4);
  const body = standing(t, breath);
  const speed = (walkedAt(t + 0.08) - walkedAt(t - 0.08)) / 0.16;
  const running = smooth(1.1, 2.4, speed);
  const gaze = look(t);
  const still = smooth(0, 0.8, t);
  const shake = 1 + 1.1 * fear;
  const path = pathAt(t);
  const camera = {
    yaw:
      gaze.yaw + (0.007 * shake * noise(t * 0.9, 211) + dart(221, t)) * still,
    pitch:
      gaze.pitch +
      (0.007 * shake * noise(t * 1.1, 212) + dart(222, t)) * still +
      (0.004 + 0.006 * fear) * breath * still +
      0.045 * jolt +
      (0.007 + 0.013 * running) * body.gait * Math.cos(body.phase * 2),
    roll:
      START.roll * (1 - still) +
      (0.011 + 0.012 * running) * body.gait * Math.sin(body.phase) +
      0.009 * shake * noise(t * 0.6, 213) * still +
      0.05 * pulse(t, C.shoulder - 0.1, 0.12, 0.5),
    lift:
      START.lift * (1 - still) +
      0.006 * breath * still +
      (0.013 + 0.022 * running) * body.gait * Math.abs(Math.sin(body.phase)),
    fov:
      3.5 * jolt +
      track(
        [
          [0, START.fov],
          [C.hit + 0.1, START.fov],
          [2.3, 30],
          [4.6, 33],
          [C.back + 0.6, 60],
          [8, 58],
          [C.call + 0.5, 50],
          [C.take, 62],
          [12.9, 64],
          [13.5, 56],
          [C.lay, 62],
          [C.pull + 0.5, 60],
          [C.open, 54],
          [C.shut, 54],
          [23.6, 62],
          [32.4, 62],
          [33.6, 52],
          [C.break - 0.3, 47],
          [C.break + 0.4, 66],
          [39.2, 60],
          [C.turn + 0.6, 68],
          [47.5, 66],
          [C.found + 0.8, 52],
          [C.push, 62],
          [C.brake + 0.2, 66],
          [55, 56],
          [57.5, 52],
          [61, 54],
          [C.grab, 64],
          [66, 64],
          [C.burst + 0.45, 44],
          [68.6, 62],
          [C.out, 68],
          [72, 64],
          [75, 62],
          [77.6, 58],
        ],
        t,
      ),
    path,
    free: 1,
    near: 0.14,
  };
  if (t < 0.001) {
    camera.yaw = START.yaw;
    camera.pitch = START.pitch;
  }
  const lids = Math.max(
    blinks(
      t,
      [
        1.25, 3.5, 5.3, 7.4, 9.5, 10.9, 13.75, 16.1, 18.3, 21.9, 24.0, 26.9,
        29.9, 32.1, 35.3, 39.25, 42.75, 45.45, 48.4, 50.9, 54.3, 56.2, 59.4,
        62.3, 65.4, 68.42, 70.2, 72.7, 74.5, 76.9,
      ],
      0.06,
      0.12,
    ),
    // Glass: nobody keeps his eyes open.
    0.97 * pulse(t, C.break + 0.04, 0.06, 0.3),
    t >= C.end ? 1 : 0,
  );

  /* Hands */
  const between = (a, b, c, d) => smoother(a, b, t) * (1 - smoother(c, d, t));
  const frame = chestFrame(t, camera);
  const bar = barAt(t, camera);
  const bag = bagAt(t);
  const kit = kitAt(t);
  const items = {
    torch: passage("torch", t, C.first, C.first + 1.0),
    batteries: passage("batteries", t, C.first + 0.1, C.first + 1.12),
    knife: passage("knife", t, C.second, C.second + 0.98),
    lighter: passage("lighter", t, C.second + 0.1, C.second + 1.1),
    bars: passage("bars", t, C.third, C.third + 1.0),
  };
  const [by, bx] = [Math.sin(bag.yaw), Math.cos(bag.yaw)];
  const inBag = ([x, y, z]) => [
    bag.at[0] + x * bx + z * by,
    bag.at[1] + y,
    bag.at[2] - x * by + z * bx,
  ];
  const handle = [-bx, 0, by];
  const loop = fist(
    "L",
    inBag([0.022, 0, -0.05]),
    handle.map((v) => -v),
    lerp([0.55, -0.75, 0], frame.vector([0.8, -0.45, 0.2]), bag.held),
  );
  const gripped = fist("R", bar.at, bar.dir, bar.palm);
  const free = bar.laid > 0.98; // His right hand let go of it.
  const holding = free
    ? 1 - between(C.lay + 0.12, C.lay + 0.5, C.bar - 0.45, C.bar + 0.02)
    : 1;
  /** Thumb and fingers on a small thing, from above. */
  const pick = (side, item, take, drop) => {
    const out = side === "L" ? 1 : -1;
    return {
      ...pinch(
        side,
        item.at.map((v, i) => v + 0.008 * (i === 1)),
        [0.705, -0.7, -0.08 * out],
        [0.126, -0.62, 0.771 * out],
      ),
      weight: between(take - 0.42, take - 0.02, drop - 0.06, drop + 0.3),
      curl: 0.6,
      pinch: between(take - 0.12, take, drop - 0.1, drop),
      elbow: [-0.4, -0.7, -0.55 * out],
    };
  };
  const pulled = [
    DRAWER_AT[0] - drawerAt(t) - 0.036,
    DRAWER_AT[1],
    DRAWER_AT[2],
  ];
  const pull = fist("L", pulled, [0, 0, 1], [0.1, -1, 0]);
  // The kit in its own frame, as it turns.
  const kitPoint = ([x, y, z]) => {
    const [c, s] = [Math.cos(kit.tilt), Math.sin(kit.tilt)];
    const [y1, z1] = [y * c - z * s, y * s + z * c];
    const [cy, sy] = [Math.cos(kit.yaw), Math.sin(kit.yaw)];
    return [
      kit.at[0] + x * cy + z1 * sy,
      kit.at[1] + y1,
      kit.at[2] - x * sy + z1 * cy,
    ];
  };
  const kitWay = (v) => {
    const o = kitPoint([0, 0, 0]);
    return unit(kitPoint(v).map((p, i) => p - o[i]));
  };
  const lidEdge = (() => {
    const a = 1.95 * kit.open;
    const [d, h] = [0.145, 0.012];
    return kitPoint([
      0.0,
      0.045 + h * Math.cos(a) + d * Math.sin(a),
      -0.07 + d * Math.cos(a) - h * Math.sin(a),
    ]);
  })();
  /* Doors under his hand */
  const inner = innerDoorAt(t, OPENED);
  const leafPoint = (r, y, out) => [
    INNER.x - r * Math.sin(inner) - out * Math.cos(inner),
    FLOOR + y,
    INNER.z - r * Math.cos(inner) + out * Math.sin(inner),
  ];
  const service = serviceDoorAt(t);
  const servicePoint = (r, y, out) => [
    SERVICE_HINGE[0] - r * Math.sin(service) + out * Math.cos(service),
    FLOOR + y,
    SERVICE_HINGE[1] + r * Math.cos(service) + out * Math.sin(service),
  ];
  const exit = exitDoorAt(t);
  const hinge = [EXIT_X, EXIT.z - EXIT.half + 0.01];
  const exitPoint = (r, y, out) => [
    hinge[0] - r * Math.sin(exit) + out * Math.cos(exit),
    FLOOR + y,
    hinge[1] + r * Math.cos(exit) + out * Math.sin(exit),
  ];
  const lever = servicePoint(0.68, SERVICE.height / 2 + 0.03, 0.067);
  const pushing = exitPoint(0.5, EXIT.bar, 0.116 - panicBarAt(t));
  const shut = exitPoint(0.42, 1.22, -0.062);

  const hands = {
    L: [
      ...LAST.hands.L.filter(({ weight }) => weight > 0.01).map((goal) => ({
        ...goal,
        weight: goal.weight * (1 - smoother(0, 0.6, t)),
      })),
      // Half a guard when it cracks.
      {
        weight: 0.85 * between(C.hit + 0.02, C.hit + 0.28, 2.6, 3.4),
        target: [-0.19, -0.16, 0.42],
        fingers: [0.25, 0.9, 0.3],
        palm: [0.15, -0.3, 0.95],
        curl: 0.35,
        elbow: [-0.7, -0.7, 0],
      },
      // Opens the bag wider: the bottle is there.
      {
        world: true,
        weight: between(C.check - 0.5, C.check, 9.6, 10.1),
        target: inBag([0.125 - 0.02 * smoother(C.check, 7.3, t), 0.02, 0.1]),
        fingers: [0.72, -0.66, 0.2],
        palm: [0.35, -0.6, 0.7],
        curl: 0.55,
        elbow: [-0.3, -0.8, -0.5],
      },
      {
        ...loop,
        weight: between(C.take - 0.35, C.take + 0.1, C.set + 0.08, C.set + 0.4),
        curl:
          0.35 +
          0.75 *
            between(C.take - 0.05, C.take + 0.16, C.set + 0.04, C.set + 0.2),
        grasp: between(
          C.take - 0.02,
          C.take + 0.15,
          C.set + 0.04,
          C.set + 0.16,
        ),
        elbow: lerp(
          [-0.2, -0.9, -0.5],
          frame.vector([-0.5, -0.6, -0.6]),
          bag.held,
        ),
      },
      {
        ...pull,
        weight: between(
          C.pull - 0.42,
          C.pull - 0.02,
          C.pull + 0.62,
          C.pull + 0.95,
        ),
        curl:
          0.3 +
          0.7 * between(C.pull - 0.14, C.pull, C.pull + 0.6, C.pull + 0.72),
        grasp: between(C.pull - 0.12, C.pull, C.pull + 0.6, C.pull + 0.7),
        elbow: [-0.5, -0.7, -0.5],
      },
      // Under the kit, like a tray.
      {
        world: true,
        weight: between(18.15, 18.6, C.shut + 0.35, C.shut + 0.75),
        target: kitPoint([-0.05, -0.052, 0.1]),
        fingers: kitWay([0.32, 0, -1]),
        palm: kitWay([0, 1, 0]),
        curl: 0.04,
        elbow: [-0.4, -0.9, -0.5],
      },
      pick("L", items.torch, C.first, C.first + 1.0),
      pick("L", items.knife, C.second, C.second + 0.98),
      pick("L", items.bars, C.third, C.third + 1.0),
      // The zip, from one end to the other.
      {
        world: true,
        weight: between(
          C.zip - 0.3,
          C.zip - 0.02,
          C.zipped + 0.02,
          C.zipped + 0.3,
        ),
        ...pinch(
          "L",
          inBag(sliderAt(bag.zip)),
          [0.705, -0.7, -0.08],
          [0.126, -0.62, 0.771],
        ),
        curl: 0.6,
        pinch: 1,
        elbow: [-0.3, -0.8, -0.5],
      },
      {
        ...loop,
        weight: between(
          C.sling - 0.35,
          C.sling,
          C.sling + 0.75,
          C.sling + 1.05,
        ),
        curl: 1.1,
        grasp: between(
          C.sling - 0.12,
          C.sling + 0.05,
          C.sling + 0.8,
          C.sling + 0.95,
        ),
        elbow: frame.vector([-0.9, -0.3, 0.1]),
      },
      // Forearm across his face.
      {
        weight: between(C.break + 0.0, C.break + 0.2, 38.1, 38.9),
        target: [0.1, 0.015 + 0.01 * noise(t * 7, 41), 0.31],
        fingers: [0.93, 0.34, 0.12],
        palm: [0.1, -0.35, 1],
        curl: 0.75,
        elbow: [-0.85, -0.55, 0.25],
      },
      // The storeroom's door: caught by its edge, then pushed shut and held.
      {
        ...fist(
          "L",
          leafPoint(0.85, 1.22, 0),
          [0, 1, 0],
          [Math.sin(inner), 0, Math.cos(inner)],
        ),
        weight: between(
          C.slam - 0.35,
          C.slam - 0.02,
          C.slam + 0.42,
          C.slam + 0.62,
        ),
        curl: 0.9,
        elbow: [-0.6, -0.75, -0.3],
      },
      {
        world: true,
        weight:
          smooth(0.85, 0.5, inner) *
          between(C.slam, C.slam + 0.2, C.run - 0.36, C.run - 0.08),
        target: leafPoint(0.68, 1.22, 0.05),
        fingers: [0.1 * Math.cos(inner), 0.97, 0.2],
        palm: [Math.cos(inner), 0.05, -Math.sin(inner)],
        curl: 0.1,
        elbow: [-0.5, -0.75, 0.3],
      },
      // The lever of the plain door, then the leaf.
      {
        ...fist(
          "L",
          lever,
          [Math.sin(service), 0, -Math.cos(service)],
          [-0.35, -0.9, 0],
        ),
        weight: between(
          C.push - 0.5,
          C.push - 0.04,
          C.push + 0.28,
          C.push + 0.6,
        ),
        curl: 1.0,
        grasp: between(C.push - 0.16, C.push, C.push + 0.22, C.push + 0.36),
        elbow: [0.5, -0.7, 0.5],
      },
      // Backwards, palm out: do not.
      {
        weight: 0.8 * between(C.brake, C.brake + 0.3, 53.7, 54.8),
        target: [-0.22, -0.2, 0.42],
        fingers: [0.15, 0.9, 0.35],
        palm: [0.1, -0.3, 0.95],
        curl: 0.3,
        elbow: [-0.7, -0.7, 0],
      },
      {
        weight:
          0.7 *
          between(C.grab - 0.02, C.grab + 0.24, C.grab + 0.8, C.grab + 1.4),
        target: [-0.26, -0.2, 0.38],
        fingers: [0.1, 0.8, 0.5],
        palm: [0.1, -0.5, 0.85],
        curl: 0.3,
        elbow: [-0.8, -0.6, 0],
      },
      // The red bar: once with the hand, once with all of him.
      {
        ...fist("L", pushing, [0, 0, -1], [-1, -0.18, 0], [0.075, 0.03]),
        weight:
          between(C.panic - 0.45, C.panic - 0.05, 67.05, 67.35) +
          between(
            C.shoulder - 0.42,
            C.shoulder - 0.12,
            C.out - 0.72,
            C.out - 0.42,
          ),
        curl: 0.45,
        elbow: [0.5, -0.5, 0.75],
      },
      // Outside: the back of the door, pushed home.
      {
        world: true,
        weight: between(C.close + 0.12, C.close + 0.36, 72.12, 72.45),
        target: shut,
        fingers: lerp(
          [0.1, 0.95, 0.1],
          [0.05, 1, 0.1],
          smooth(C.close, C.closed, t),
        ),
        palm: [Math.cos(exit), 0.03, Math.sin(exit)],
        curl: 0.1,
        elbow: [-0.6, -0.8, -0.3],
      },
    ],
    R: [
      ...LAST.hands.R.filter(
        ({ weight, world }) => weight > 0.01 && !world,
      ).map((goal) => ({
        ...goal,
        weight: goal.weight * (1 - smoother(0, 0.5, t)),
      })),
      {
        ...gripped,
        weight: holding,
        curl: mix(0.3, 1.15, smooth(0.9, 1, holding)),
        grasp: smooth(0.9, 1, holding),
        elbow: lerp(
          frame.vector([0.75, -0.65, -0.1]),
          [-0.3, -0.5, 0.7],
          bar.laid,
        ),
      },
      // The kit: taken by its edge, carried, and put away.
      {
        world: true,
        weight:
          between(C.kit - 0.4, C.kit - 0.02, C.open - 0.35, C.open - 0.1) +
          between(C.shut + 0.05, C.shut + 0.3, C.stow - 0.02, C.stow + 0.35),
        target: kitPoint([0.135, 0.075, 0.075]),
        fingers: kitWay([-0.55, -0.45, -0.7]),
        palm: kitWay([-0.35, -0.9, -0.1]),
        curl: 0.5,
        elbow: [-0.4, -0.6, 0.6],
      },
      // Thumb under the clasp.
      {
        world: true,
        weight:
          between(C.open - 0.35, C.open - 0.04, C.open + 0.62, C.open + 1.0) +
          between(C.shut - 0.55, C.shut - 0.28, C.shut + 0.05, C.shut + 0.25),
        ...pinch(
          "R",
          lidEdge,
          unit([0.8, -0.35, -0.45]),
          unit([0.1, -0.5, -0.85]),
        ),
        curl: 0.6,
        pinch: 1,
        elbow: [-0.4, -0.7, 0.55],
      },
      pick("R", items.batteries, C.first + 0.1, C.first + 1.12),
      pick("R", items.lighter, C.second + 0.1, C.second + 1.1),
      // On the edge of the bag while he closes it.
      {
        world: true,
        weight: between(C.zip - 0.35, C.zip, C.zipped, C.zipped + 0.35),
        target: inBag([0.17, 0.0, 0.06]),
        fingers: [0.8, -0.45, -0.3],
        palm: [0.1, -0.6, -0.8],
        curl: 0.6,
        elbow: [-0.3, -0.8, 0.5],
      },
    ],
  };

  const shown = (a, b) =>
    smoother(a, a + 0.35, t) * (1 - smoother(b, b + 0.3, t));
  const quest = shown(C.quest, 25.3);
  const named = shown(C.label, 61.4);
  return {
    pose: body.pose,
    standing: { yaw: body.yaw },
    camera,
    lids,
    inner: false,
    blur: 0.12 * pulse(t, C.break + 0.25, 0.2, 0.6),
    acute: 0.75,
    surge: 0,
    hands,
    page: t < 40 ? "aid" : "infected",
    countdown: 0,
    system: quest + named,
    pulse:
      0.7 * pulse(t, C.quest + 0.1, 0.1, 0.6) +
      0.7 * pulse(t, C.label + 0.1, 0.1, 0.5),
    panel:
      named > 0
        ? {
            at: [trappedHead[0] + 0.1, FLOOR + 0.86, trappedHead[2] - 0.1],
            size: 1.05,
          }
        : null,
    anchor: { yaw: Math.PI / 2 - 0.02, pitch: 0.035 },
    sheet: null,
    fear,
    adapt:
      LAST.adapt *
      track(
        [
          [0, 1],
          [CUES.glance, 1],
          [42.15, 0.72],
          [42.6, 0.72],
          [43.3, 1],
          [51.2, 1],
          [53.2, 1.3],
          [67, 1.3],
          [67.5, 1],
          [68.9, 1],
          [69.7, 0.92],
          [71.3, 0.66],
          [80, 0.62],
        ],
        t,
      ),
    outdoors: smooth(C.shoulder + 0.1, C.out, t),
    bar: { at: bar.at, dir: bar.dir, across: gripped.across },
    bag,
    bottle: bottleIn(bag),
    kit,
    items,
    drawer: drawerAt(t),
    stray: strayAt(t, STRAY),
    doors: { inner, service, exit, panic: panicBarAt(t) },
    woman: womanAt(t),
    man: manAt(t),
    third: thirdAt(t),
    trapped: trappedAt(t),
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
export { LAST };
