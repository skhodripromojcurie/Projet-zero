import {
  clamp,
  mix,
  noise,
  pulse,
  smooth,
  smoother,
  track,
} from "../animations/curves.js";
import { createActor, infected, living, lookAt } from "../actors/acting.js";
import { CUES as BEFORE } from "../ep2/cues.js";
import { firstAt as lastFirst, hordeAt } from "../ep2/people.js";
import { CUES } from "./cues.js";
import { FLOOR, leanAt } from "./props.js";

// Those who come after him, those he sees in the street, and the one who
// worked here. The first four start where the second episode left them.
const DOWN = [
  [2.75, 8.2],
  [4.5, 8.1],
  [5.1, 8.55],
  [4.5, 9.15],
  [2.5, 9.15],
  [2.05, 8.6],
  [2.7, 8.1],
  [4.5, 8.1],
  [5.1, 8.55],
  [4.5, 9.15],
  [2.5, 9.15],
  [1.2, 8.75],
  [-2.4, 8.55],
  [-4.6, 8.45],
  [-4.7, 6.4],
  [-8.2, 3.4],
  [-11.8, 0.6],
  [-13.55, -0.6],
  [-13.8, -2.2],
  [-13.8, -3.4],
  [-13.8, -9],
  [-13.6, -17],
];
const DOOR = 13; // Rank of the street door, and of the shop window, on that way.
const WINDOW = 18;

function pursuer({
  from,
  shift,
  along = shift * 1.4,
  seed,
  lame,
  hang,
  keys,
  stops,
}) {
  // Everybody keeps a little to one side, or they would walk in each other.
  const points = [
    ...from,
    ...DOWN.map(([x, z], i) => [
      x + (i >= WINDOW ? along : 0),
      z + (i < DOOR ? shift * 0.35 : i < WINDOW ? shift : 0),
    ]),
  ];
  const far = [0];
  for (let i = 1; i < points.length; i++)
    far.push(
      far[i - 1] +
        Math.hypot(
          points[i][0] - points[i - 1][0],
          points[i][1] - points[i - 1][1],
        ),
    );
  const at = (rank) => {
    const k = Math.floor(rank);
    const [a, b] = [k, k + 1].map(
      (n) => far[Math.min(from.length + n, far.length - 1)],
    );
    return mix(a, b, rank - k);
  };
  return createActor({
    points,
    pace: [
      [-0.4, 0],
      ...keys.map(([t, rank]) => [t, at(rank)]),
      [90, far.at(-1)],
    ],
    step: 0.56,
    width: 0.11,
    splay: 0.2,
    lift: 0.06,
    crouch: 0.05,
    lame,
    lurch: 0.6,
    sway: 0.04,
    play(t, walk) {
      const near = stops ? pulse(t, stops[0] - 0.3, 0.7, 1) || 0 : 0;
      const held = stops
        ? smooth(stops[0] - 0.4, stops[0] + 0.3, t) *
          (1 - smooth(stops[1] - 0.3, stops[1] + 0.5, t))
        : 0;
      const hunt = mix(1, 0.3, smooth(18, 27, t));
      const pose = infected(t, { ...walk, hunt, seed, lame, hang });
      const eye = [walk.x, walk.y + 1.6, walk.z];
      if (t < 18)
        lookAt(pose, {
          eye,
          yaw: walk.yaw,
          target: [
            eye[0] + 2 * Math.sin(walk.yaw),
            eye[1] - 0.2,
            eye[2] + 2 * Math.cos(walk.yaw),
          ],
          weight: 0.7,
          chest: 0.05,
        });
      // The one who stops has heard something, or thinks so.
      if (held > 0)
        lookAt(pose, {
          eye,
          yaw: walk.yaw,
          target: [-17.4, FLOOR + 1.25, -3.3 + 0.7 * noise(t * 0.8, 91)],
          weight: held,
          chest: 0.5,
        });
      return { pose, curl: { L: 0.4, R: 0.3 + 0.1 * near } };
    },
  });
}

// `keys`: [time, rank on the way down]. 13: the street door; 18: the window.
const pack = [
  pursuer({
    from: [
      [1.86, 8.7],
      [2.0, 8.55],
    ],
    shift: -0.05,
    seed: 34,
    lame: 1,
    hang: 0.7,
    keys: [
      [1.7, -1.9],
      [2.6, -0.6],
      [4.7, 2],
      [6.6, 5],
      [9, 7.6],
      [12.4, 10],
      [16.2, 12.9],
      [18.6, 14.1],
      [25.8, 16.2],
      [27.6, 17],
      [28.9, 18],
      [31.4, 19.7],
      [35, 21],
    ],
  }),
  pursuer({
    from: [
      [2.2, 9.4],
      [2.2, 8.8],
    ],
    shift: 0.3,
    along: -0.3, // Up against the glass.
    seed: 21,
    lame: -1,
    hang: 1,
    keys: [
      [1.7, -1],
      [3.2, 0],
      [5.4, 2],
      [8, 5],
      [10.6, 7.6],
      [13.6, 10],
      [16.7, 12.9],
      [20, 14.3],
      [27, 16.8],
      [CUES.pause - 0.2, 18.75],
      [CUES.pause + 0.3, 18.9],
      [CUES.leave, 18.95],
      [CUES.leave + 0.8, 19.3],
      [38, 20.8],
    ],
    stops: [CUES.pause, CUES.leave],
  }),
  pursuer({
    from: [
      [3.0, 9.42],
      [2.4, 9.05],
    ],
    shift: -0.32,
    along: 0.35,
    seed: 47,
    lame: -1,
    hang: 1.2,
    keys: [
      [1.2, -1],
      [3.8, 0],
      [7, 2],
      [10, 5],
      [13, 7.6],
      [16, 10.4],
      [19, 13],
      [24, 15],
      [29.9, 18],
      [32.2, 19.8],
      [38, 21],
    ],
  }),
  pursuer({
    from: [
      [3.45, 8.95],
      [2.35, 8.9],
    ],
    shift: 0.12,
    seed: 58,
    lame: 1,
    hang: 1,
    keys: [
      [1.6, -1],
      [4.6, 0],
      [8, 2],
      [11.4, 5],
      [14.6, 7.6],
      [17.6, 10.6],
      [21, 13.4],
      [27, 15.6],
      [32.6, 18],
      [34.6, 19.4],
      [39, 21],
    ],
  }),
];
/** From one state to another of the same shape; angles by the short way. */
function blend(a, b, w, key) {
  if (typeof a === "number" && typeof b === "number")
    return key === "yaw"
      ? a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * w
      : mix(a, b, w);
  if (!a || !b || typeof b !== "object") return b;
  if (Array.isArray(b)) return b.map((v, i) => blend(a[i], v, w));
  return Object.fromEntries(
    Object.entries(b).map(([k, v]) => [k, blend(a[k], v, w, k)]),
  );
}
// The one within reach of him comes first; in the second episode, second.
const ORDER = [1, 0, 2, 3];
const left = hordeAt(BEFORE.end);
export const packAt = (t) =>
  pack.map((one, i) => {
    if (t > 35.5) return null;
    const w = smooth(0, 0.9 + 0.2 * i, t);
    const state = one.at(t);
    return w < 1 ? blend(left[ORDER[i]], state, w) : state;
  });

/** Still on the steps: tries for his sleeve as he goes by, and misses. */
export function firstAt(t) {
  if (t > 12) return null;
  const state = lastFirst(BEFORE.end + t);
  const w = pulse(t, CUES.grab - 0.45, 0.5, 0.9);
  if (w <= 0) return state;
  return {
    ...state,
    hands: {
      L: [],
      R: [
        {
          weight: 0.9 * w,
          target: [mix(2.75, 3.15, smooth(0.9, 2, t)), -0.02, 8.06],
          fingers: [0.35, 0.45, 0.8],
          palm: [0.2, -0.7, 0.6],
          curl: mix(0.15, 0.85, smooth(CUES.grab, CUES.grab + 0.35, t)),
          elbow: [0, -1, -0.3],
        },
      ],
    },
  };
}

/* ---- In the street ------------------------------------------------------ */
const runner = createActor({
  points: [
    [-4.4, -7.4],
    [-8.6, -11.6],
    [-13.9, -13.6],
  ],
  near: -6.2,
  pace: [
    [13.1, 0],
    [16.3, 11.4],
  ],
  step: 0.95,
  width: 0.07,
  play: (t, walk) => ({ pose: living(t, { ...walk, fear: 1, seed: 5 }) }),
});
export const runnerAt = (t) => (t > 13 && t < 16.4 ? runner.at(t) : null);

/** Bent over something behind the parked car. */
export function stoopedAt(t) {
  if (t < 11 || t > 24) return null;
  const pose = infected(t, {
    phase: 0.4,
    speed: 0,
    hunt: 0.1,
    seed: 71,
    lame: 1,
  });
  const j = pose.joints;
  j.hips[0] += 0.55;
  j.spine[0] += 0.4;
  j.chest[0] += 0.25;
  j.thighL[0] = -0.75;
  j.thighR[0] = -0.6;
  j.shinL[0] = 0.8;
  j.shinR[0] = 0.75;
  j.upperArmL[0] = -0.9 + 0.12 * noise(t * 2.2, 72);
  j.upperArmR[0] = -1.05 + 0.12 * noise(t * 1.9, 73);
  // He has heard the street door.
  const up = smoother(18.2, 19.1, t);
  for (const name of ["hips", "spine", "chest"]) j[name][0] *= 1 - 0.55 * up;
  if (up)
    lookAt(pose, {
      eye: [-10.6, -4.6, 5.5],
      yaw: -1.35,
      target: [-9, -4.6, 2.4],
      weight: up,
      chest: 0.25,
    });
  return {
    pose,
    position: [-10.7, -6.38, 5.4],
    yaw: -1.35,
    curl: { L: 0.6, R: 0.6 },
  };
}

/* ---- The one who worked here -------------------------------------------- */
const worker = createActor({
  points: [
    [-23.8, -0.5],
    [-23.6, -1.4],
    [-22.9, -1.3],
    [-21.3, -1.02],
  ],
  near: FLOOR,
  pace: [
    [CUES.surge - 0.25, 0],
    [CUES.surge + 0.6, 0.85],
    [CUES.shove - 0.1, 2.32],
    [CUES.shove + 0.06, 2.4],
    [CUES.shove + 0.85, 1.12],
    [CUES.shove + 1.5, 1.05],
    [CUES.shoulder + 0.6, 1.3],
    [CUES.pull - 0.2, 1.85],
    [CUES.strike, 2.12],
    [90, 2.81],
  ],
  step: 0.5,
  width: 0.12,
  splay: 0.2,
  lift: 0.05,
  crouch: 0.05,
  play(t, walk) {
    const hunt = smooth(CUES.surge - 0.1, CUES.surge + 0.35, t);
    const pose = infected(t, { ...walk, hunt, seed: 83, lame: -1, hang: 0.9 });
    const j = pose.joints;
    // Crouched behind the boxes until something moves in the shop.
    const low = 1 - smoother(CUES.surge - 0.25, CUES.surge + 0.4, t);
    j.hips[0] += 0.6 * low;
    j.spine[0] += 0.5 * low;
    j.chest[0] += 0.35 * low;
    j.thighL[0] -= 1.1 * low;
    j.thighR[0] -= 1.0 * low;
    j.shinL[0] += 1.5 * low;
    j.shinR[0] += 1.4 * low;
    lookAt(pose, {
      eye: [walk.x, walk.y + 1.6, walk.z],
      yaw: walk.yaw,
      target: [-20.6, FLOOR + 1.6, -1.2],
      weight: hunt,
      chest: 0.12,
    });
    // The bar in his chest: he folds over it, thrown back, arms open.
    const hit = pulse(t, CUES.shove, 0.12, 0.85);
    j.chest[0] += 0.42 * hit;
    j.neck[0] -= 0.3 * hit;
    j.spine[0] -= 0.42 * pulse(t, CUES.shove + 0.18, 0.25, 0.8);
    j.hips[0] -= 0.2 * hit;
    j.upperArmL[2] += 0.4 * hit;
    j.upperArmR[2] -= 0.4 * hit;
    const reel = pulse(t, CUES.shove + 0.6, 0.35, 0.9);
    j.hips[2] += 0.14 * reel;
    j.spine[2] -= 0.22 * reel;
    pose.face.jawOpen = clamp(
      pose.face.jawOpen + 0.5 * pulse(t, CUES.surge, 0.15, 0.9) + 0.4 * hit,
      0,
      1,
    );
    pose.face.eyeWideLeft = pose.face.eyeWideRight = 0.5 * hunt;
    return {
      pose,
      position: [walk.x, walk.y - 0.05 - 0.62 * low - 0.05 * reel, walk.z],
      curl: { L: 0.35, R: 0.25 },
    };
  },
});

/** Taken down by the shelf, face to the floor, one arm out in front. */
function crushed(t) {
  const { strike, crash, still } = CUES;
  const state = worker.at(strike);
  const f = smooth(strike, crash + 0.06, t) ** 1.25;
  const pose = infected(Math.min(t, still), {
    phase: 0.2,
    speed: 0,
    hunt: 1 - f,
    seed: 83,
    lame: -1,
  });
  const j = pose.joints;
  for (const name of ["hips", "spine", "chest"])
    j[name] = j[name].map((v) => v * (1 - 0.9 * f));
  const life = 1 - smooth(crash + 1.6, still, t);
  const claw =
    life *
    smooth(crash + 0.7, crash + 1.2, t) *
    noise(Math.min(t, still) * 3.1, 84);
  j.upperArmL = [mix(j.upperArmL[0], -2.55, f), 0, mix(j.upperArmL[2], 0.2, f)];
  j.upperArmR = [mix(j.upperArmR[0], -0.6, f), 0, mix(j.upperArmR[2], -0.7, f)];
  j.forearmL = [mix(j.forearmL[0], -0.45 + 0.1 * claw, f), 0, 0];
  j.forearmR[0] = mix(j.forearmR[0], -0.9, f);
  j.handL = [mix(0, 0.1 + 0.25 * claw, f), 0, 0.1 * claw];
  j.neck = [mix(j.neck[0], 0.1, f), 0.35 * f, 0];
  j.head = [mix(j.head[0], 0.05, f), 0.6 * f, 0];
  j.thighL[0] = mix(j.thighL[0], 0.05, f);
  j.thighR[0] = mix(j.thighR[0], -0.15, f);
  j.shinL[0] = 0.15 * f;
  j.shinR[0] = 0.35 * f;
  j.footL[0] = j.footR[0] = 0.8 * f;
  pose.face.jawOpen = mix(pose.face.jawOpen, 0.2, f);
  const [x, , z] = state.position;
  const jolt = pulse(t, crash, 0.03, 0.25);
  return {
    ...state,
    pose,
    position: [
      mix(x, -22.5, smooth(0, 1, f)),
      FLOOR +
        mix(-0.05, 0.11, f) -
        0.3 * Math.sin(Math.PI * f) * 0.5 +
        0.02 * jolt,
      mix(z, -1.08, f),
    ],
    yaw: mix(state.yaw, Math.PI / 2 - 0.04, f),
    tilt: [1.5 * f, 0],
    grip: 1 - smooth(0, 0.25, f),
    curl: { L: 0.5 + 0.3 * claw + 0.1 * (1 - life), R: 0.5 },
  };
}
export function workerAt(t) {
  if (t < CUES.noise - 1) return null;
  return t < CUES.strike ? worker.at(t) : crushed(t);
}
export const workerHead = (t) => {
  const s = workerAt(clamp(t, CUES.surge, CUES.strike));
  const low = 1 - smoother(CUES.surge - 0.25, CUES.surge + 0.4, t);
  return [s.position[0] + 0.1, FLOOR + 1.6 - 0.6 * low, s.position[2]];
};
/** What still shows of him. */
export const DEAD_HAND = [-20.9, FLOOR + 0.05, -0.9];
export { leanAt, track };
