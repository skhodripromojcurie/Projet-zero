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
import { samplePov as lastEpisode } from "../pov/timeline.js";
import { createWalker, timeWords } from "../pov/take.js";
import { CAPTIONS, CUES, DURATION } from "./cues.js";
import { childAt, firstHead, POST, hordeAt, neighbourAt } from "./people.js";
import {
  cartAt,
  chainAt,
  chainLineAt,
  doorAt,
  gripAt,
  latchAt,
  rattleAt,
} from "./props.js";
import { onLeaf } from "./set.js";
import { pinch } from "../pov/held.js";
export { CAPTIONS, CUES, DURATION, SHOTS } from "./cues.js";

// Épisode 2, through Adam's eyes: one take, picked up on the very last image
// of episode 1. Every value is an absolute function of time.
const START = lastEpisode(80).camera;

/* ---- Where he stands --------------------------------------------------- */
const PATH = {
  x: [
    [CUES.snap, START.path[0]],
    [CUES.snap + 0.9, 0.92],
    [CUES.approach, 0.95],
    [CUES.approach + 2.5, 1.51],
    [22.3, 1.51],
    [24.6, 1.3],
    [27.6, 1.27],
    [29.6, 1.18],
    [30.6, 1.1],
    [32.4, 1.0],
    [34.6, 1.62],
    [CUES.flee + 0.2, 1.66],
    [CUES.grab + 0.1, 1.24],
    [CUES.shove - 0.35, 1.17],
    [CUES.shove, 1.24],
    [CUES.hit, 1.76],
    [CUES.topple, 1.72],
    [51.3, 1.7],
    [53, 1.36],
    [60.8, 1.36],
    [62, 1.24],
    [63.6, 1.34],
    [69.6, 1.36],
    [70.8, 1.16],
    [CUES.lunge, 1.18],
    [CUES.end, 0.98],
  ],
  y: [
    [CUES.snap, START.path[1]],
    [CUES.snap + 0.5, 1.62],
    [CUES.approach + 1, 1.62],
    [CUES.approach + 2.5, 1.58],
    [24, 1.6],
    [CUES.shove - 0.5, 1.62],
    // His whole weight goes into it, shoulders first.
    [CUES.shove + 0.1, 1.51],
    [CUES.hit + 0.15, 1.52],
    [CUES.topple + 0.4, 1.62],
    [CUES.lunge, 1.62],
    [CUES.end, 1.56],
  ],
  z: [
    [CUES.snap - 0.05, START.path[2]],
    [CUES.snap + 0.9, 5.78],
    [CUES.approach, 5.8],
    [CUES.approach + 2.5, 6.8],
    [22.3, 6.8],
    [24.4, 6.74],
    [CUES.free + 0.5, 6.74],
    [CUES.handle + 0.1, 6.85],
    [CUES.open + 0.2, 6.83],
    [CUES.open + 1.0, 6.25],
    [CUES.open + 1.9, 5.98],
    [30.1, 6.05],
    [31.6, 7.1],
    [32.6, 7.5],
    [34.6, 8.26],
    [CUES.flee + 0.2, 8.26],
    [CUES.grab + 0.1, 7.87],
    [CUES.topple + 0.5, 7.87],
    [53, 8.55],
    [60.8, 8.6],
    [62, 8.62],
    [63.6, 8.98],
    [69.6, 9.0],
    [70.8, 8.36],
    [CUES.end, 8.14],
  ],
};
export const pathAt = (t) =>
  ["x", "y", "z"].map((axis) => track(PATH[axis], t));

/** Which way his body faces: +z is out of his flat, +x down the stairs. */
const TURNS = [
  [CUES.snap, 0],
  [CUES.approach + 2.5, -0.32],
  [22.3, -0.3],
  [24.4, 0.12],
  [31, 0],
  [32.6, 0.4],
  [34.4, 1.3],
  [CUES.grab - 0.7, 1.45],
  [CUES.grab, 1.57],
  [51.4, 1.57],
  [53.2, 0.3],
  [54.0, 0.35],
  [54.5, 1.6],
  [55.0, 1.6],
  [55.6, 0.1],
  // He turns by his right, and goes on that way round to the stairs.
  [61.5, 0.0],
  [62.4, -2.6],
  [63.1, -2.75],
  [64.6, -4.93],
  [69.7, -4.93],
  [70.5, -3.78],
  [71.1, -3.78],
  [71.9, -4.83],
  [CUES.end, -4.96],
];
export const { walkedAt, standing } = createWalker(pathAt, TURNS, DURATION);

/* ---- What he looks at --------------------------------------------------- */
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const head = (state, height) =>
  state && [state.position[0], state.position[1] + height, state.position[2]];
const neighbour = (t) => head(neighbourAt(t), 1.6) ?? [0.98, 1.4, 9.7];
const child = (t) => head(childAt(t), 1.05) ?? [4.9, -0.6, 8.4];
const horde = (i) => (t) => head(hordeAt(t)[i], 1.5) ?? [4.6, 2.4, 9.0];
const LOOKS = [
  [0, 0, () => START],
  [CUES.burst + 0.05, 0.3, [1.36, 1.42, 7.1]],
  [CUES.snap + 0.5, 0.7, () => [...chainAt(CUES.snap + 0.6)]],
  [CUES.fingers + 0.2, 0.4, [1.38, 1.27, 7.06]],
  [4.7, 0.6, [1.38, 1.5, 7.1]],
  [CUES.approach + 0.6, 1.5, [1.24, 1.56, 7.7]],
  [10.55, 0.45, neighbour],
  [12.8, 0.45, [1.39, 1.27, 7.08]],
  [13.55, 0.6, [1.16, 1.12, 7.75]],
  [14.55, 0.45, neighbour],
  [19.5, 0.3, [1.12, 1.5, 7.9]],
  [20.4, 0.5, neighbour],
  [CUES.leaves + 0.5, 0.7, [1.3, 1.5, 7.9]],
  [22.75, 0.6, [1.33, 1.3, 7.16]],
  [CUES.free + 0.35, 0.45, [1.43, 1.2, 7.24]],
  [CUES.handle - 0.15, 0.4, [1.3, 1.08, 7.2]],
  [CUES.open + 0.5, 1.1, [1.1, 1.42, 8.6]],
  [30.6, 1.0, [0.2, 1.25, 9.4]],
  [31.9, 0.9, [2.2, 1.4, 8.9]],
  [33.6, 0.7, [4.4, -0.2, 8.4]],
  [CUES.child + 0.35, 0.5, child],
  [CUES.follower + 0.1, 0.5, firstHead],
  [38.95, 0.6, firstHead],
  [CUES.flee - 0.42, 0.4, neighbour],
  [CUES.flee + 0.35, 0.45, child],
  // Not before the boy is safe.
  [CUES.safe - 0.02, 0.4, [1.95, 0.75, 7.9]],
  [CUES.grab + 0.62, 0.4, firstHead],
  [CUES.topple + 0.1, 0.5, [3.85, -0.6, 7.9]],
  [51.5, 0.6, neighbour],
  [CUES.thanks + 0.7, 0.72, [3.0, 0.0, 7.9]],
  [CUES.shut - 0.4, 0.6, [0.98, 1.35, 9.7]],
  // The mat, the scattered shoes; then up, to what lights up before him.
  [56.5, 0.55, [1.16, 1.0, 9.68]],
  [CUES.reward + 0.05, 0.4, [1.04, 1.5, 9.7]],
  [61.7, 0.75, [1.05, 1.3, 7.3]],
  [CUES.thud + 0.3, 0.7, [2.6, 2.3, 8.35]],
  [CUES.thud2 + 0.3, 0.8, [4.9, 2.55, 8.9]],
  [CUES.hand - 0.1, 0.5, POST],
  [CUES.horde + 1.5, 0.8, horde(0)],
  [CUES.horde + 3.2, 0.6, horde(1)],
  // Each look lands, and stays long enough to be understood.
  [CUES.cry + 0.65, 0.65, [1.0, 1.25, 7.0]],
  [CUES.rising + 0.45, 0.65, [3.3, 0.0, 7.95]],
  [72.75, 0.65, horde(0)],
  [73.95, 0.6, horde(1)],
];
const angles = (target, t) => {
  const at = typeof target === "function" ? target(t) : target;
  if (!Array.isArray(at)) return at;
  const [x, y, z] = pathAt(t);
  return {
    yaw: Math.atan2(at[0] - x, at[2] - z),
    pitch: Math.atan2(at[1] - y, Math.hypot(at[0] - x, at[2] - z)),
  };
};

/** Where he looks. yaw < 0: his right; pitch > 0: up. Radians. */
export function gazeAt(t) {
  let last = LOOKS.findLastIndex(([at]) => at <= t);
  if (last < 0) last = 0;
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

/* ---- The whole image ---------------------------------------------------- */
export function sampleEpisode(time) {
  const t = clamp(time, 0, DURATION);
  const panic = track(
    [
      [0, 1],
      [CUES.snap, 1],
      [8, 0.65],
      [18, 0.5],
      [CUES.scream, 0.55],
      [CUES.scream + 0.4, 1],
      [24, 0.7],
      [33, 0.6],
      [CUES.stare, 0.7],
      [CUES.stare + 0.4, 1],
      [52, 1],
      [58, 0.5],
      [CUES.thud, 0.4],
      [CUES.thud + 0.3, 0.8],
      [CUES.cry, 0.85],
      [CUES.cry + 0.3, 1],
    ],
    t,
  );
  // The breath he was holding goes on being held until the door gives.
  const held = 1 - 0.9 * (1 - smooth(CUES.burst, CUES.burst + 0.5, t));
  const breath =
    held *
    mix(
      Math.sin((t * 2 * Math.PI) / 3.4),
      Math.sin((t * 2 * Math.PI) / 1.55),
      panic,
    );
  const jolt =
    pulse(t, CUES.snap - 0.03, 0.07, 0.5) +
    0.5 * pulse(t, CUES.scream + 0.08, 0.1, 0.5) +
    0.35 * pulse(t, CUES.stare + 0.05, 0.07, 0.45) +
    0.55 * pulse(t, CUES.hit, 0.05, 0.4) +
    0.25 * pulse(t, CUES.topple + 0.75, 0.05, 0.3) +
    0.35 * pulse(t, CUES.thud, 0.07, 0.5) +
    0.5 * pulse(t, CUES.cry, 0.08, 0.5) +
    0.9 * pulse(t, CUES.lunge + 0.25, 0.3, 1.4);
  const body = standing(t, breath);
  const gaze = gazeAt(t);
  const shake = smooth(0.2, 1.2, t) * (1 + 1.5 * panic);
  const start = 1 - smooth(CUES.burst, CUES.burst + 0.3, t);
  const camera = {
    yaw: gaze.yaw + 0.008 * shake * noise(t * 1.1, 111),
    pitch:
      gaze.pitch +
      0.008 * shake * noise(t * 1.3, 112) +
      (0.005 + 0.01 * panic) * breath +
      0.07 * jolt +
      0.006 * body.gait * Math.cos(body.phase * 2),
    roll:
      START.roll * start +
      0.011 * body.gait * Math.sin(body.phase) +
      0.01 * shake * noise(t * 0.8, 113) +
      // His head tilts to see past the edge of the door.
      -0.17 *
        smoother(CUES.approach + 1, CUES.approach + 2.6, t) *
        (1 - smoother(22, 23.2, t)) +
      0.05 * pulse(t, CUES.shove, 0.3, 0.8) -
      0.06 * pulse(t, CUES.lunge + 0.3, 0.5, 1.5),
    lift:
      START.lift * start +
      0.006 * breath +
      0.016 * body.gait * Math.abs(Math.sin(body.phase)),
    fov:
      5 * jolt +
      track(
        [
          [CUES.burst - 0.05, START.fov],
          [CUES.snap + 0.35, 72],
          [CUES.fingers, 70],
          [CUES.fingers + 1.6, 48],
          [CUES.approach, 54],
          [CUES.approach + 2.6, 62],
          [24.4, 72],
          [CUES.open, 72],
          [CUES.open + 2, 74],
          [CUES.follower, 70],
          [CUES.stare, 56],
          [CUES.identify + 1, 46],
          [CUES.hunt + 0.1, 50],
          [CUES.flee, 68],
          [CUES.shut, 72],
          [CUES.hand - 0.1, 72],
          [CUES.hand + 0.7, 44],
          [CUES.horde + 1.2, 44],
          [CUES.horde + 2.4, 54],
          [CUES.cry, 52],
          [CUES.cry + 1.2, 72],
          [74.2, 66],
          [CUES.end, 74],
        ],
        t,
      ),
    path: pathAt(t),
    free: 1,
    // Up against the door, his face is closer to it than his collar allows.
    near:
      0.26 -
      0.17 *
        smooth(CUES.approach + 1, CUES.approach + 2, t) *
        (1 - smooth(29.4, 30.4, t)),
  };
  if (t < 0.001) {
    camera.yaw = START.yaw;
    camera.pitch = START.pitch;
  }

  const lids = Math.max(
    blinks(
      t,
      [
        3.3, 7.4, 12.6, 16.3, 22.5, 24.5, 30.5, 34.0, 39.6, 47.0, 52.0, 57.0,
        62.0, 65.2, 68.4, 72.7,
      ],
    ),
    0.35 * pulse(t, CUES.snap, 0.06, 0.25),
    t >= CUES.end ? 1 : 0,
  );
  const blur = clamp(
    0.3 * pulse(t, CUES.snap, 0.05, 0.5) +
      0.08 * pulse(t, CUES.hit, 0.05, 0.25) +
      0.35 * smooth(CUES.end - 0.35, CUES.end, t),
    0,
    1,
  );

  /* Hands: in his gaze, or in the world when he touches something. */
  const tremble = (seed) => 0.005 * noise(t * 5, seed);
  const door = doorAt(t);
  const chain = chainAt(Math.min(t, CUES.free + 0.15));
  // Thumb and finger close on the end of the chain, then let it go.
  const closing =
    smooth(CUES.unhook - 0.4, CUES.unhook - 0.12, t) *
    (1 - smooth(CUES.free + 0.12, CUES.free + 0.28, t));
  const push = onLeaf(door, [0.55, 1.22, -0.03]);
  const lever = onLeaf(door, [0.765, 1.075, -0.067]);
  const inward = [Math.sin(door), 0, Math.cos(door)];
  const grip = gripAt(t);
  const onDoor =
    smoother(CUES.approach + 2.0, CUES.approach + 2.9, t) *
    // Out of the way as soon as the door is shut and the chain is held.
    (1 - smoother(CUES.unhook - 0.35, CUES.unhook + 0.2, t));
  const holding =
    smoother(CUES.grab - 0.05, CUES.grab + 0.45, t) *
    (1 - smoother(CUES.hit + 0.08, CUES.hit + 0.4, t));
  const { yaw: askew } = cartAt(t);
  const wheel = (z) => ({
    world: true,
    weight: holding,
    target: [
      grip[0] - 0.085 + z * Math.sin(askew),
      grip[1] + 0.05,
      grip[2] + z * Math.cos(askew),
    ],
    fingers: [0.93, -0.3, 0],
    palm: [-0.2, -1, 0],
    curl: 0.35 + 0.75 * smoother(CUES.grab + 0.3, CUES.grab + 0.5, t),
    grasp: 0.8 * smoother(CUES.grab + 0.3, CUES.grab + 0.5, t),
    elbow: [-0.3, -0.9, z * 2],
  });
  // A hand between them and his face.
  const shield = smoother(CUES.lunge + 0.15, CUES.lunge + 0.6, t);
  const hands = {
    L: [
      {
        weight: 0.8 * pulse(t, CUES.snap + 0.08, 0.35, 1.5),
        target: [-0.21 + tremble(1), -0.25, 0.4],
        fingers: [0.15, 0.8, 0.55],
        palm: [0.15, -0.5, 0.85],
        curl: 0.35,
        elbow: [-0.7, -0.7, 0],
      },
      {
        world: true,
        weight:
          smoother(CUES.slack + 0.7, CUES.unhook - 0.35, t) *
          (1 - smoother(CUES.free + 0.25, CUES.free + 0.7, t)),
        ...pinch(
          "L",
          [
            chain[0] + 0.4 * tremble(2),
            chain[1] + 0.4 * tremble(3),
            chain[2] - 0.006,
          ],
          [-0.32, 0.28, 0.9],
          [-0.75, -0.55, 0],
        ),
        curl: 0.5,
        pinch: 0.55 + 0.45 * closing,
        elbow: [0.6, -0.8, -0.1],
      },
      {
        world: true,
        weight:
          smoother(CUES.handle - 0.25, CUES.handle + 0.15, t) *
          (1 - smoother(CUES.open + 0.4, CUES.open + 0.85, t)),
        target: [
          lever[0] - 0.045 - 0.075 * inward[0],
          lever[1] + 0.047 - 0.045 * latchAt(t),
          lever[2] - 0.078 * inward[2],
        ],
        fingers: [inward[0], -0.2, inward[2]],
        palm: [0, -1, -0.2],
        curl: 0.35 + 0.8 * smoother(CUES.handle + 0.05, CUES.handle + 0.25, t),
        grasp: 0.8 * smoother(CUES.handle + 0.05, CUES.handle + 0.25, t),
        elbow: [0.7, -0.7, 0],
      },
      wheel(-0.17),
      {
        weight: 0.85 * shield,
        target: [-0.24, -0.2, 0.42],
        fingers: [0.2, 0.9, 0.35],
        palm: [0.1, -0.35, 0.95],
        curl: 0.15,
        elbow: [-0.7, -0.7, 0],
      },
    ],
    R: [
      // The right hand comes up by itself when the chain snaps.
      {
        weight:
          smoother(CUES.snap + 0.05, CUES.snap + 0.45, t) *
          (1 - smoother(CUES.snap + 2.4, CUES.snap + 3.4, t)),
        target: [0.17 + tremble(4), -0.17 + tremble(5), 0.42],
        fingers: [-0.12, 0.86, 0.48],
        palm: [-0.12, -0.45, 0.88],
        curl: 0.22,
        elbow: [0.7, -0.7, 0],
      },
      // Flat on the leaf: he can shut it again if he has to.
      {
        world: true,
        weight: onDoor,
        target: [
          push[0] - 0.02 * inward[0],
          push[1] + tremble(6),
          push[2] - 0.035,
        ],
        fingers: [0.45 * Math.cos(door), 0.9, -0.45 * Math.sin(door)],
        palm: [inward[0], 0, inward[2]],
        curl: 0.12,
        elbow: [-0.6, -0.8, -0.2],
      },
      // A hand on the wall as he looks out.
      wheel(0.17),
      {
        weight: shield,
        target: [0.25, -0.2, 0.43],
        fingers: [-0.2, 0.9, 0.35],
        palm: [-0.1, -0.35, 0.95],
        curl: 0.12,
        elbow: [0.7, -0.7, 0],
      },
    ],
  };

  const shown =
    smooth(CUES.identify + 0.25, CUES.identify + 0.6, t) *
    (1 - smooth(CUES.hunt + 0.3, CUES.hunt + 0.45, t));
  const flicker =
    t < CUES.identify + 0.75 ? 0.7 + 0.3 * Math.sign(Math.sin(t * 90)) : 1;
  // Then, once the door is shut: somebody noticed what he has just done.
  const { reward } = CUES;
  const rewarded = t > reward - 0.1;
  const lit =
    smooth(reward, reward + 0.35, t) *
    (1 - smooth(61.75, 61.95, t)) *
    (t < reward + 0.45 ? 0.7 + 0.3 * Math.sign(Math.sin(t * 90)) : 1);
  const gained = 0.5 * smoother(reward + 0.9, reward + 1.9, t);
  const [fx, fy, fz] = firstHead(t);
  const [ax, ay, az] = camera.path;
  // The label floats beside his head, a third of the way to him.
  const k = 0.42;
  const panel = rewarded
    ? { at: [1.18, 1.62, 9.18], size: 1.08 }
    : {
        at: [mix(ax, fx, k), mix(ay, fy, k) + 0.24, mix(az, fz, k) + 0.02],
        size: 1.55,
      };

  return {
    pose: body.pose,
    standing: { yaw: body.yaw },
    // Looking over his shoulder, he would see the inside of his own collar.
    unseen: t > 54.5 && t < 55.8,
    camera,
    lids,
    inner: false,
    blur,
    hands,
    page: rewarded ? "rescue" : "infected",
    // Hundredths: the pane is only painted again when the bar moves.
    countdown: rewarded ? Math.round(gained * 200) / 200 : 0,
    system: rewarded ? lit : shown * flicker,
    pulse: rewarded
      ? 0.8 * pulse(t, reward + 0.1, 0.1, 0.5) +
        0.25 * pulse(t, reward + 1.9, 0.08, 0.5)
      : 0,
    panel,
    anchor: gaze,
    fear: panic,
    // His eyes were wide open in the dark corridor: the landing is brighter.
    adapt: 1.45 - 0.3 * smooth(CUES.open + 0.4, CUES.open + 3.5, t),
    door,
    latch: latchAt(t),
    rattle: rattleAt(t),
    chain: chainLineAt(t),
  };
}

export const captionAt = (t) => timeWords(CAPTIONS, t);
