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
import { CUES as BEFORE } from "../ep3/cues.js";
import { sampleEpisode as lastEpisode } from "../ep3/timeline.js";
import { SHOP } from "../environments/shop-plan.js";
import { CORNER } from "../environments/staff-corner.js";
import { BOTTLE, sliderAt } from "../environments/backpack.js";
import { createGaze, wrap } from "../pov/gaze.js";
import { fist, gazeFrame, lerp, unit } from "../pov/held.js";
import { rowHeight } from "../pov/sheet-plan.js";
import { createWalker, timeWords } from "../pov/take.js";
import { CAPTIONS, CUES, DURATION } from "./cues.js";
import { menuAt } from "./menu.js";
import { manAt, womanAt } from "./people.js";
import {
  bagAt,
  bottleAt,
  bottleAxis,
  draughtAt,
  dripAt,
  FLOOR,
  glassAt,
  smallAt,
} from "./props.js";
export { CAPTIONS, CUES, DURATION, SHOTS } from "./cues.js";

// Épisode 4, through Adam's eyes: one take, from the very last image of
// episode 3. Every value is an absolute function of time.
const LAST = lastEpisode(BEFORE.end - 0.001);
const START = LAST.camera;

/* ---- Where he stands ----------------------------------------------------- */
const AT = {
  x: [
    [CUES.slip + 0.9, START.path[0]],
    [CUES.thud + 0.4, -20.02],
    [CUES.back, -20.05],
    [CUES.back + 1.3, -20.38],
    [CUES.back + 2.5, -20.5],
    [49.2, -20.5],
    [50.2, -20.46],
    [58.9, -20.48],
    [62.5, -20.5],
    // A step towards each thing: an arm is only so long.
    [CUES.grab - 0.1, -20.24],
    [CUES.lift + 0.2, -20.25],
    [CUES.set - 0.35, -20.34],
    [CUES.zip, -20.35],
    [CUES.zipped, -20.34],
    [CUES.bottle - 0.05, -20.22],
    [CUES.bottle + 0.15, -20.22],
    [CUES.inside - 0.4, -20.25],
    [CUES.inside + 0.1, -20.26],
    [CUES.rub, -20.44],
    [CUES.rub + 0.8, -20.5],
    [CUES.leave, -20.5],
    [CUES.leave + 0.75, -20.36],
    [CUES.cover, -19.97],
    [CUES.shock + 0.02, -19.95],
    [CUES.shock + 0.45, -20.06],
    [CUES.last, -20.07],
    [CUES.last + 0.1, -20.11],
  ],
  y: [
    [0, START.path[1] - FLOOR],
    [CUES.thud, 1.57],
    [CUES.back, 1.58],
    [CUES.back + 2.5, 1.61],
    [62.4, 1.61],
    [CUES.grab, 1.55],
    [CUES.set + 0.1, 1.46],
    [CUES.zip + 0.3, 1.43],
    [CUES.bottle - 0.1, 1.47],
    [CUES.inside - 0.1, 1.45],
    [CUES.rub + 1.0, 1.5],
    [CUES.leave + 0.6, 1.52],
    [CUES.cover, 1.47],
    [CUES.last, 1.46],
  ],
  z: [
    [CUES.slip + 0.9, START.path[2]],
    [CUES.thud + 0.4, -1.34],
    [CUES.back, -1.4],
    [CUES.back + 1.3, -1.95],
    [CUES.back + 2.5, -2.33],
    [58.9, -2.35],
    [61.2, -2.5],
    [CUES.grab - 0.1, -2.92],
    [CUES.lift + 0.2, -2.88],
    [CUES.set - 0.35, -2.56],
    [CUES.zip, -2.58],
    [CUES.zipped, -2.5],
    [CUES.bottle - 0.05, -3.12],
    [CUES.bottle + 0.15, -3.1],
    [CUES.inside - 0.4, -2.56],
    [CUES.inside + 0.1, -2.54],
    [CUES.rub, -2.66],
    [CUES.leave, -2.7],
    [CUES.leave + 0.75, -2.15],
    [CUES.cover, -1.12],
    [CUES.shock + 0.02, -1.11],
    [CUES.shock + 0.45, -1.14],
  ],
};
export const pathAt = (t) => [
  track(AT.x, t),
  FLOOR + track(AT.y, t),
  track(AT.z, t),
];

/* ---- What he looks at ---------------------------------------------------- */
const up = ([x, y, z]) => [x, y + FLOOR, z];
/** The sheet hangs in the air where it opened: this way, at this distance. */
export const PANE = { yaw: -0.74, pitch: 0.02, reach: 0.68, up: 0.086 };
const paneAt = (t) =>
  gazeFrame(PANE, pathAt(t)).point([0, PANE.up, PANE.reach]);
/** His eyes go towards a line without losing the rest of the pane. */
const row = (id) => ({
  yaw: PANE.yaw + 0.012,
  pitch: PANE.pitch + 0.02 + 0.28 * Math.atan(rowHeight(id) / PANE.reach),
});
const handSpot = (t) => {
  const [x, y, z] = pathAt(t);
  return [x - 0.33, y - 0.17, z + 0.3];
};
const corpse = [-20.95, FLOOR + 0.1, -0.92];
const window = { x: SHOP.front, y: FLOOR + 1.42 };
const LOOKS = [
  [0, 0, { yaw: START.yaw, pitch: START.pitch }],
  [0.1, 0.9, corpse],
  // Something falls. Only a box.
  [CUES.thud + 0.02, 0.32, [-21.15, FLOOR + 0.2, -2.15]],
  [
    CUES.raise - 0.1,
    0.8,
    (t) => {
      const [x, y, z] = pathAt(t);
      return [x - 0.45, y - 0.2, z + 0.02];
    },
  ],
  [4.7, 0.7, [-21.1, FLOOR + 0.4, -1.0]],
  [CUES.back + 0.5, 0.9, [-19.75, FLOOR + 1.3, -1.0]],
  [7.2, 1.0, [-21.4, FLOOR + 1.3, -0.9]],
  [8.9, 0.7, { yaw: PANE.yaw, pitch: 0.03 }],
  [CUES.gains - 0.1, 0.5, row("strength")],
  [CUES.gains + 0.6, 1.0, row("perception")],
  [15.2, 1.1, row("vitality")],
  [17.2, 0.7, { yaw: PANE.yaw, pitch: PANE.pitch - 0.045 }],
  [CUES.strength - 0.35, 0.5, row("strength")],
  // The bar in his hand, then the one he beat without it.
  [
    CUES.bar,
    0.5,
    (t) => {
      const [x, y, z] = pathAt(t);
      return [x - 0.52, y - 0.34, z + 0.14];
    },
  ],
  [CUES.bar + 1.2, 0.5, row("strength")],
  [CUES.body, 0.6, corpse],
  [27.5, 0.65, row("strength")],
  [CUES.outside + 0.12, 0.45, { yaw: PANE.yaw + 0.3, pitch: 0.02 }],
  [CUES.agility - 0.35, 0.6, row("agility")],
  [CUES.perception - 0.3, 0.55, row("perception")],
  [CUES.door, 0.7, [-19.66, FLOOR + 1.35, -1.0]],
  [CUES.again - 0.75, 0.75, row("perception")],
  [CUES.second + 0.75, 0.45, { yaw: PANE.yaw, pitch: PANE.pitch - 0.03 }],
  [CUES.third - 0.95, 0.45, row("agility")],
  [CUES.ask - 0.1, 0.5, { yaw: PANE.yaw, pitch: PANE.pitch - 0.05 }],
  [CUES.confirm + 0.25, 0.7, { yaw: PANE.yaw, pitch: 0.0 }],
  // One sound after the other, each from where it is.
  [CUES.neon - 0.35, 0.65, [-21.75, FLOOR + 2.3, -0.95]],
  [CUES.drop - 1.2, 0.7, [CORNER.leak.x, FLOOR + 0.2, CORNER.leak.z]],
  [CUES.slipOfPaper + 0.08, 0.6, [-21.1, FLOOR + 1.34, 0]],
  [CUES.metal + 0.08, 0.4, [-21.55, FLOOR + 0.75, -0.9]],
  [CUES.hand + 0.05, 0.6, handSpot],
  [57.3, 0.9, [-21.5, FLOOR + 1.5, -1.1]],
  [59.1, 0.8, [-21.3, FLOOR + 1.2, -2.7]],
  [59.95, 0.8, up([-19.9, 1.0, -3.3])],
  [CUES.spot + 0.35, 0.5, up([-19.9, 1.28, -3.04])],
  [61.5, 0.45, up(CORNER.bottle).map((v, i) => v + 0.12 * (i === 1))],
  [62.2, 0.55, (t) => bagAt(t).at.map((v, i) => v - 0.1 * (i === 1))],
  [CUES.set - 0.1, 0.6, up([-20.02, 1.0, -2.5])],
  [
    CUES.zipped + 0.05,
    0.5,
    (t) => bottleAt(t).at.map((v, i) => v + 0.16 * (i === 1)),
  ],
  [CUES.inside - 0.35, 0.5, up([-20.02, 0.98, -2.52])],
  // He hears it. His eyes first, then his head, slowly.
  [CUES.rub + 0.4, 0.8, up([-19.9, 1.16, -2.3])],
  [CUES.clink + 0.06, 0.75, [-19.66, FLOOR + 1.35, -1.0]],
  // Through the gap of the door all the way, and only then to the window.
  [CUES.leave + 0.45, 0.8, [-19.5, FLOOR + 1.36, -1.04]],
  [CUES.cover - 0.4, 0.5, [window.x, window.y - 0.05, -2.5]],
  [CUES.palm - 0.02, 0.4, [window.x, window.y + 0.02, -2.72]],
  [CUES.other + 0.02, 0.4, [window.x, window.y + 0.06, -3.15]],
  [CUES.face + 0.15, 0.5, [window.x, window.y + 0.06, -2.98]],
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
  () => 0.45,
);

/* ---- The bar, always in his right hand ----------------------------------- */
const LOW = [
  [0.25, -0.42, 0.36],
  [-0.3, 0.42, 0.85],
];
const HUNG = [
  [0.29, -0.6, 0.16],
  [0.02, -0.6, 0.8],
];
const CARRY = [
  [0, [0.24, -0.41, 0.41], [-0.5, 0.26, 0.85]],
  [1.5, ...LOW],
  [1.75, [0.22, -0.34, 0.4], [-0.45, 0.6, 0.66]],
  [2.9, ...LOW],
  [6.2, ...HUNG],
  [CUES.bar - 0.2, ...HUNG],
  [CUES.bar + 0.45, [0.17, -0.3, 0.44], [-0.66, 0.5, 0.45]],
  [CUES.bar + 1.15, [0.17, -0.3, 0.44], [-0.6, 0.55, 0.5]],
  [CUES.bar + 2.1, ...HUNG],
  [CUES.rub + 0.3, ...HUNG],
  // His fingers close again before he knows why.
  [CUES.clink + 1.6, [0.24, -0.36, 0.4], [-0.35, 0.55, 0.76]],
  [CUES.cover, [0.27, -0.42, 0.34], [-0.12, 0.5, 0.86]],
  [CUES.shock, [0.27, -0.42, 0.34], [-0.12, 0.5, 0.86]],
  [CUES.shock + 0.3, [0.25, -0.33, 0.36], [-0.2, 0.72, 0.66]],
];
function carried(t) {
  let i = CARRY.findIndex(([at]) => at > t);
  if (i < 0) i = CARRY.length;
  const [t0, a0, d0] = CARRY[Math.max(0, i - 1)];
  const [t1, a1, d1] = CARRY[Math.min(CARRY.length - 1, i)];
  const w = t1 > t0 ? smoother(t0, t1, t) : 0;
  return { at: lerp(a0, a1, w), dir: unit(lerp(d0, d1, w)) };
}
/** Frame of his chest: turns with him, far less up and down. */
const chestFrame = (t, camera) =>
  gazeFrame(
    {
      yaw: camera.yaw + 0.6 * wrap(facing(t) - camera.yaw),
      pitch: camera.pitch * mix(0.5, 0.12, smooth(0.2, 1.4, t)),
    },
    camera.path,
  );
// The very first image is the last one of the episode before.
function barAt(t, camera) {
  const frame = chestFrame(t, camera);
  const hold = carried(t);
  const shake =
    0.004 * (1 - smooth(4, 12, t)) +
    0.0018 +
    0.005 * smooth(CUES.palm, CUES.shock, t);
  const shiver = [0, 1, 2].map((i) => shake * noise(t * 8, 300 + i));
  const own = {
    at: frame.point(hold.at).map((v, i) => v + shiver[i]),
    dir: frame.vector(hold.dir).map((v, i) => v + 2.2 * shiver[i]),
  };
  const k = smoother(0, 0.9, t);
  return {
    at: lerp(LAST.bar.at, own.at, k),
    dir: unit(lerp(LAST.bar.dir, own.dir, k)),
  };
}

/* ---- The whole image ----------------------------------------------------- */
export function sampleEpisode(time) {
  const t = clamp(time, 0, DURATION);
  const fear = track(
    [
      [0, LAST.fear],
      [1.5, 0.45],
      [CUES.thud + 0.2, 0.7],
      [5, 0.45],
      [12, 0.24],
      [CUES.outside, 0.2],
      [CUES.outside + 0.3, 0.4],
      [33, 0.22],
      [48, 0.2],
      [CUES.surge + 0.2, 0.45],
      [52, 0.15],
      [66, 0.16],
      [CUES.rub + 0.6, 0.4],
      [CUES.clink + 0.2, 0.65],
      [CUES.palm, 0.8],
      [CUES.shock, 1],
    ],
    t,
  );
  // Breath held twice: when it changes in him, and when he listens.
  const held =
    1 -
    0.95 *
      smooth(CUES.surge - 0.05, CUES.surge + 0.2, t) *
      (1 - smooth(CUES.neon - 0.4, CUES.neon + 0.3, t)) -
    0.85 *
      smooth(CUES.rub + 0.3, CUES.rub + 0.9, t) *
      (1 - smooth(CUES.shock, CUES.shock + 0.2, t));
  const breath =
    held *
      mix(
        Math.sin((t * 2 * Math.PI) / 3.6),
        Math.sin((t * 2 * Math.PI) / 1.7),
        smooth(0.2, 0.9, fear),
      ) -
    0.9 * pulse(t, 26.6, 0.3, 0.7) -
    1.1 * pulse(t, CUES.neon - 0.3, 0.4, 0.8);
  const jolt =
    0.7 * pulse(t, CUES.thud + 0.05, 0.07, 0.4) +
    0.25 * pulse(t, CUES.outside + 0.07, 0.07, 0.4) +
    0.35 * pulse(t, CUES.surge, 0.06, 0.5) +
    0.3 * pulse(t, CUES.clink + 0.06, 0.07, 0.4) +
    1.0 * pulse(t, CUES.shock + 0.05, 0.06, 0.45) +
    1.1 * pulse(t, CUES.last + 0.02, 0.04, 0.4);
  const body = standing(t, breath);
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
      0.007 * body.gait * Math.cos(body.phase * 2),
    roll:
      START.roll * (1 - still) +
      0.011 * body.gait * Math.sin(body.phase) +
      0.009 * shake * noise(t * 0.6, 213) * still,
    lift:
      START.lift * (1 - still) +
      0.006 * breath * still +
      0.013 * body.gait * Math.abs(Math.sin(body.phase)),
    fov:
      3.5 * jolt +
      track(
        [
          [0, START.fov],
          [1.4, 62],
          [3.2, 58],
          [6, 63],
          [CUES.menu, 60],
          [48.6, 60],
          [CUES.neon, 58],
          [CUES.neon + 0.9, 46],
          [CUES.drop - 0.3, 30],
          [CUES.slipOfPaper + 0.5, 36],
          [CUES.metal + 0.3, 44],
          [56.2, 50],
          [58.6, 58],
          [CUES.spot + 0.9, 54],
          [CUES.grab, 62],
          [CUES.rub, 62],
          [CUES.clink + 0.4, 54],
          [CUES.leave + 0.7, 56],
          [CUES.palm - 0.1, 30],
          [CUES.face, 27],
          [CUES.shock + 0.5, 25],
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
        0.75, 4.1, 6.0, 9.3, 13.9, 17.1, 21.5, 24.3, 28.1, 31.6, 36.5, 39.1,
        43.1, 47.2, 50.55, 57.35, 60.0, 62.9, 65.3, 69.0, 74.1,
      ],
      0.06,
      0.12,
    ),
    // It goes through him: he shuts his eyes for a moment.
    0.96 * pulse(t, CUES.surge + 0.08, 0.1, 0.34),
    t >= CUES.end ? 1 : 0,
  );
  const acute = smoother(CUES.surge + 0.35, CUES.neon + 0.6, t);
  const blur = clamp(
    0.2 * pulse(t, CUES.surge, 0.12, 0.9) +
      0.06 * pulse(t, CUES.neon - 0.35, 0.3, 0.6),
    0,
    1,
  );

  /* Hands */
  const between = (a, b, c, d) => smoother(a, b, t) * (1 - smoother(c, d, t));
  const tremble = (seed, size) => size * noise(t * 6.5, seed);
  const frame = chestFrame(t, camera);
  const bar = barAt(t, camera);
  const bag = bagAt(t);
  const water = bottleAt(t);
  const nerves = 1 - 0.75 * smooth(4, 5, t);
  // The bag in the room: its handle, and the slider of its zip.
  const [by, bx] = [Math.sin(bag.yaw), Math.cos(bag.yaw)];
  const inBag = ([x, y, z]) => [
    bag.at[0] + x * bx + z * by,
    bag.at[1] + y,
    bag.at[2] - x * by + z * bx,
  ];
  const along = [-bx, 0, by];
  const loop = fist(
    "L",
    inBag([0.022, 0, -0.05]),
    along.map((v) => -v),
    [0.55, -0.75, 0],
  );
  const slider = inBag(sliderAt(bag.zip));
  const standsUp = bottleAxis(water.tilt);
  const grip = water.at.map((v, i) => v + BOTTLE.grip * standsUp[i]);
  const round = fist("L", grip, standsUp, [0.72, -0.1, -0.68], [0.08, 0.077]);
  const gripped = fist("R", bar.at, bar.dir, frame.vector([-1, -0.25, 0.25]));
  const letGo = CUES.inside - 0.12;
  const hands = {
    L: [
      // The last image of the episode before: whatever that hand was doing.
      ...LAST.hands.L.filter(({ weight }) => weight > 0.01).map((goal) => ({
        ...goal,
        weight: goal.weight * (1 - smoother(0, 0.7, t)),
      })),
      // A start: half a guard.
      {
        weight: 0.8 * between(CUES.thud + 0.02, CUES.thud + 0.26, 2.1, 2.7),
        target: [-0.2, -0.17, 0.4],
        fingers: [0.25, 0.9, 0.3],
        palm: [0.15, -0.3, 0.95],
        curl: 0.35,
        elbow: [-0.7, -0.7, 0],
      },
      // It trembles; he closes it.
      {
        weight: between(CUES.raise - 0.35, CUES.raise + 0.5, 4.75, 5.5),
        target: [
          -0.06 + tremble(33, 0.01 * nerves),
          -0.09 + tremble(34, 0.009 * nerves),
          0.42,
        ],
        fingers: [0.3, 0.86, 0.36],
        palm: [0.14, 0.38, -0.9],
        curl:
          0.24 +
          0.07 * nerves * noise(t * 7, 35) +
          1.25 * smoother(3.75, 4.35, t) * (1 - smoother(4.8, 5.3, t)),
        elbow: [-0.7, -0.7, 0],
      },
      // The same hand, seen better: its back, its palm, his sleeve.
      {
        weight: between(CUES.hand - 0.15, CUES.hand + 0.7, 58.3, 59.2),
        target: [
          -0.09 + 0.004 * noise(t * 1.5, 36),
          -0.1 + 0.004 * noise(t * 1.4, 37),
          0.4,
        ],
        fingers: [0.34, 0.86, 0.3],
        palm: turned(smoother(55.9, 57.0, t)),
        curl:
          0.2 + 0.22 * pulse(t, 56.9, 0.35, 0.5) + 0.05 * noise(t * 2.2, 38),
        elbow: [-0.7, -0.7, 0],
      },
      {
        ...loop,
        weight: between(
          CUES.grab - 0.6,
          CUES.grab,
          CUES.set + 0.16,
          CUES.set + 0.5,
        ),
        curl:
          0.3 +
          0.8 *
            between(
              CUES.grab - 0.15,
              CUES.grab + 0.1,
              CUES.set + 0.1,
              CUES.set + 0.3,
            ),
        grasp: between(
          CUES.grab - 0.12,
          CUES.grab + 0.08,
          CUES.set + 0.08,
          CUES.set + 0.22,
        ),
        elbow: [-0.2, -0.9, -0.5],
      },
      // Thumb and finger on the little tab.
      {
        world: true,
        weight: between(
          CUES.zip - 0.45,
          CUES.zip - 0.02,
          CUES.zipped + 0.02,
          CUES.zipped + 0.4,
        ),
        // From his side: behind the slider there is the handle.
        target: [slider[0] - 0.083, slider[1] + 0.083, slider[2] - 0.071],
        fingers: [0.705, -0.7, -0.08],
        palm: [0.126, -0.62, 0.771],
        curl: 0.8,
        grasp: 0.55,
        elbow: [-0.3, -0.8, -0.5],
      },
      {
        ...round,
        wide: true,
        weight: between(
          CUES.bottle - 0.5,
          CUES.bottle - 0.03,
          letGo,
          letGo + 0.45,
        ),
        curl:
          0.2 +
          0.48 *
            between(
              CUES.bottle - 0.14,
              CUES.bottle + 0.05,
              letGo - 0.04,
              letGo + 0.1,
            ),
        grasp: between(
          CUES.bottle - 0.12,
          CUES.bottle + 0.04,
          letGo - 0.04,
          letGo + 0.06,
        ),
        elbow: [-0.2, -0.85, -0.5],
      },
      // On the edge of the bag, where it stops moving.
      {
        world: true,
        weight: between(
          CUES.inside + 0.2,
          CUES.inside + 0.65,
          CUES.clink + 0.9,
          CUES.leave,
        ),
        target: [bag.at[0] - 0.12, bag.at[1] + 0.03, bag.at[2] - 0.1],
        fingers: [0.9, -0.3, 0.3],
        palm: [0.15, -0.95, 0.1],
        curl: 0.45 + 0.25 * smooth(CUES.rub, CUES.rub + 0.5, t),
        elbow: [-0.3, -0.8, -0.5],
      },
      // The door frame, that he keeps in front of him.
      {
        world: true,
        weight: between(
          CUES.cover - 0.55,
          CUES.cover - 0.05,
          CUES.shock + 0.02,
          CUES.shock + 0.3,
        ),
        target: [SHOP.back - 0.17, FLOOR + 1.3 + tremble(39, 0.002), -1.405],
        fingers: [0.42, 0.9, 0.0],
        palm: [0.1, 0, -1],
        curl: 0.2,
        elbow: [-0.5, -0.8, 0.3],
      },
    ],
    R: [
      ...LAST.hands.R.filter(({ weight }) => weight > 0.01).map((goal) => ({
        ...goal,
        weight: goal.weight * (1 - smoother(0, 0.5, t)),
      })),
      {
        ...gripped,
        weight: 1,
        curl: 1.15 + 0.06 * smooth(CUES.clink, CUES.clink + 1, t),
        grasp: 1,
        elbow: frame.vector([0.75, -0.65, -0.1]),
      },
    ],
  };

  const menu = menuAt(t);
  return {
    pose: body.pose,
    standing: { yaw: body.yaw },
    camera,
    lids,
    inner: false,
    blur,
    acute,
    surge: pulse(t, CUES.surge, 0.12, 0.6),
    hands,
    page: "level",
    countdown: 0,
    system: 0,
    pulse: 0,
    panel: null,
    anchor: gaze,
    sheet: menu && { ...menu, at: paneAt(t), facing: PANE },
    fear,
    adapt: LAST.adapt * (1 + 0.1 * acute),
    bar: { ...bar, across: gripped.across },
    bag,
    bottle: water,
    small: smallAt(t),
    drip: dripAt(t),
    draught: draughtAt(t),
    glass: glassAt(t),
    woman: womanAt(t),
    man: manAt(t),
  };
}
/** Even at rest his eyes jump from one detail to the next. */
function dart(seed, t) {
  const at = (u) => {
    const k = Math.floor(u * 1.9);
    return 0.006 * noise(k * 1.7 + 0.5, seed);
  };
  const u = t * 1.9;
  const k = Math.floor(u);
  return mix(at((k - 0.5) / 1.9), at(t), smooth(0, 0.14, u - k));
}
/** Back of the hand, then the palm. */
function turned(k) {
  const a = Math.PI * 0.86 * k;
  return [0.25 + 0.7 * Math.sin(a), 0.25 * Math.cos(a), 0.85 * Math.cos(a)];
}
export const captionAt = (t) => timeWords(CAPTIONS, t);
export { LAST };
