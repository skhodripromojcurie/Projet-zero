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
  createActor,
  infected,
  living,
  lookAt,
  weighty,
} from "../actors/acting.js";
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
const between = (a, b, c, d, t) => smoother(a, b, t) * (1 - smoother(c, d, t));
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
  start = -from.length,
  facing,
  act,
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
      [-0.4, at(start)],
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
    facing,
    play(t, walk) {
      const near = stops ? pulse(t, stops[0] - 0.3, 0.7, 1) || 0 : 0;
      const held = stops
        ? smoother(stops[0] - 0.1, stops[0] + 0.95, t) *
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
          chest: 0.5 * smoother(stops[0] + 0.5, stops[0] + 1.3, t),
        });
      pose.gaze.skew = 0.2 * noise(t * 0.9, seed + 60);
      return {
        pose,
        curl: { L: 0.4, R: 0.3 + 0.1 * near },
        ...act?.(t, walk, pose),
      };
    },
  });
}

// `keys`: [time, rank on the way down]. 13: the street door; 18: the window.
const pack = [
  pursuer({
    // Against him already; pushed away, he goes back further than he would.
    from: [
      [2.2, 9.24],
      [1.62, 8.5],
    ],
    start: -1.28,
    shift: -0.05,
    seed: 34,
    lame: 1,
    hang: 0.7,
    act(t, walk, pose) {
      const j = pose.joints;
      const sent = pulse(t, 0.22, 0.34, 0.9);
      const late = pulse(t, 0.4, 0.34, 0.9);
      j.hips[0] -= 0.12 * sent - 0.25 * late;
      j.spine[0] -= 0.4 * sent;
      j.chest[0] -= 0.2 * sent;
      j.neck[0] += 0.4 * late - 0.25 * sent;
      j.hips[2] += 0.12 * late;
      j.spine[2] -= 0.2 * late;
      j.upperArmL[2] += 0.6 * late;
      j.upperArmR[2] -= 0.7 * late;
      j.upperArmR[0] += 0.5 * late;
      return {};
    },
    keys: [
      [0.14, -1.2],
      [0.34, -1.3],
      [0.62, -1.7],
      [0.8, -1.74],
      [1.05, -1.96],
      [1.6, -1.95],
      [2.5, -1.2],
      [3.1, -0.4],
      [5.0, 2],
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
    // While he pushes the first one she goes by: now she stands at his door.
    from: [
      [2.2, 9.4],
      [2.5, 8.9],
      [2.25, 8.05],
      [0.95, 7.9],
      [1.3, 8.05],
    ],
    facing(t, here) {
      const w = smoother(0.7, CUES.blocked, t) * (1 - smoother(2.3, 2.9, t));
      // Her shoulder to the door, then all of her towards him.
      const to = mix(-2.5, -0.55, smoother(CUES.seen + 0.05, 1.7, t));
      const turn = Math.atan2(Math.sin(to - here.yaw), Math.cos(to - here.yaw));
      return here.yaw + turn * w;
    },
    act(t, walk, pose) {
      const w = between(0.5, 0.9, 2.2, 2.8, t);
      if (!w) return {};
      const j = pose.joints;
      const seen = smooth(CUES.seen, CUES.seen + 0.12, t);
      const low = w * (1 - seen);
      j.neck[0] += 0.35 * low;
      j.head[0] += 0.3 * low;
      j.head[2] += 0.25 * low;
      j.head[1] += 0.3 * low;
      pose.face.jawOpen = mix(pose.face.jawOpen, 0.9, w * seen);
      if (seen)
        lookAt(pose, {
          eye: [walk.x, walk.y + 1.6, walk.z],
          yaw: walk.yaw,
          target: [0.6, 1.56, 8.62],
          weight: seen * w,
          chest: 0.1,
        });
      return {
        // One palm on the door she does not know how to open.
        hands: {
          L: [
            {
              weight: 0.95 * between(0.75, 1.0, 1.4, 1.65, t),
              target: [0.8, 1.32, 7.6],
              fingers: [0.2, 0.95, 0],
              palm: [0, 0, -1],
              curl: 0.25,
              elbow: [0.3, -0.9, 0.3],
            },
          ],
          R: [],
        },
      };
    },
    shift: 0.3,
    along: -0.3, // Up against the glass.
    seed: 21,
    lame: -1,
    hang: 1,
    keys: [
      [0.1, -4.9],
      [0.95, -2.3],
      [1.3, -2.26],
      [1.6, -2.22],
      [2.1, -1.95],
      [2.9, -0.8],
      [4.1, 0.2],
      [5.9, 2],
      [8, 5],
      [10.6, 7.6],
      [13.6, 10],
      [16.7, 12.9],
      [20, 14.3],
      // Behind the first one, never in him.
      [22, 14.7],
      [25.4, 15.9],
      [27.3, 16.5],
      [29, 17.6],
      [CUES.pause - 0.2, 18.75],
      [CUES.pause + 0.3, 18.9],
      // Starts again badly: one foot, a doubt, then the other.
      [CUES.leave, 18.95],
      [CUES.leave + 0.35, 19.06],
      [CUES.leave + 0.6, 19.05],
      [CUES.leave + 1.2, 19.42],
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
    const w = smooth(0, i === 1 ? 0.5 : i ? 1.3 + 0.1 * i : 0.35, t);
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
          target: [mix(2.75, 3.15, smooth(1.7, 2.7, t)), -0.02, 8.06],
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
    [CUES.surge + 0.6, 0.72],
    [CUES.surge + 1.05, 1.1],
    [CUES.shove - 0.12, 2.4],
    [CUES.shove + 0.02, 2.56],
    [CUES.shove + 0.15, 2.64],
    // Pushed: one step back, a second one he does not control.
    [CUES.shove + 0.35, 2.56],
    [CUES.shove + 0.62, 2.1],
    [CUES.shove + 0.76, 2.04],
    [CUES.shove + 1.08, 1.56],
    [CUES.shove + 1.5, 1.44],
    // Then he comes back, one foot after the other, never for long.
    [CUES.shoulder, 1.56],
    [CUES.shoulder + 0.6, 1.64],
    [CUES.shoulder + 1.2, 1.86],
    [CUES.pull - 0.1, 1.95],
    [CUES.strike - 0.2, 2.1],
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
    // His head does not do the same thing twice: it hangs, comes up at once
    // when he finds him again, and lags behind the shoulders.
    const nod =
      between(CUES.shove + 1.0, CUES.shove + 1.3, 57.75, 57.9, t) +
      0.7 * between(59.0, 59.35, 59.75, 59.88, t);
    // `infected` hangs every head to the same side. Not this one, not now: it
    // comes up straight when he sees him, then goes where the chest throws it.
    const seen = pulse(t, CUES.surge + 0.18, 0.12, 0.5);
    j.head[2] *= 1 - 0.8 * hunt;
    j.head[2] += 0.1 * noise(t * 1.9, 91) * hunt;
    j.neck[0] -= 0.3 * seen;
    j.head[0] -= 0.22 * seen;
    const lunge = between(55.05, 55.4, CUES.shove - 0.1, CUES.shove + 0.1, t);
    j.neck[0] -= 0.28 * lunge;
    j.head[1] += 0.28 * pulse(t, 55.35, 0.12, 0.22);
    j.head[1] -= 0.24 * pulse(t, 55.75, 0.1, 0.2);
    // Shoulders that argue: one goes, the other holds.
    j.clavicleL[2] += 0.14 * noise(t * 2.3, 92) * hunt;
    j.clavicleR[2] -= 0.12 * noise(t * 1.7, 93) * hunt;
    j.chest[1] += 0.16 * noise(t * 1.4, 94) * hunt;
    j.spine[0] += 0.09;
    j.chest[0] += 0.1 * hunt;
    j.neck[0] += 0.4 * nod;
    j.head[0] += 0.3 * nod;
    j.head[2] += 0.1 * nod - 0.16 * between(58.2, 58.7, 59.0, 59.3, t);
    // One shoulder carries nothing, one elbow never opens.
    j.clavicleR[2] += 0.16;
    j.spine[2] -= 0.06;
    j.forearmR[0] -= 0.5 * (1 - 0.6 * smooth(55.2, 55.8, t));
    // The bar across his chest: it stops first, then the rest of him arrives.
    const { shove } = CUES;
    const hit = pulse(t, shove, 0.14, 0.5);
    const whip = pulse(t, shove + 0.06, 0.12, 0.3);
    j.chest[0] -= 0.16 * hit;
    j.spine[0] += 0.3 * hit;
    j.neck[0] += 0.5 * whip;
    j.head[0] += 0.35 * whip;
    // Pushed away: the chest leaves, hips and head are late.
    const sent = pulse(t, shove + 0.24, 0.3, 0.75);
    const late = pulse(t, shove + 0.42, 0.28, 0.7);
    j.chest[0] -= 0.22 * sent;
    j.spine[0] -= 0.42 * sent;
    j.hips[0] -= 0.14 * sent - 0.3 * late;
    j.neck[0] -= 0.3 * sent - 0.45 * late;
    j.head[0] += 0.25 * late;
    const reel =
      pulse(t, shove + 0.5, 0.22, 0.35) - pulse(t, shove + 0.85, 0.25, 0.6);
    j.hips[2] += 0.16 * reel;
    j.spine[2] -= 0.26 * reel;
    j.chest[1] += 0.3 * reel;
    j.head[2] -= 0.25 * reel;
    // Arms thrown out for a balance they do not find.
    j.upperArmL[2] += 0.75 * sent + 0.3 * late;
    j.upperArmR[2] -= 0.5 * sent + 0.45 * late;
    j.upperArmL[0] += 0.5 * late;
    j.upperArmR[0] += 0.75 * late;
    // Something moves above him: he looks up, much too late.
    const up = smoother(CUES.pull + 0.6, CUES.pull + 0.9, t);
    if (up > 0)
      lookAt(pose, {
        eye: [walk.x, walk.y + 1.6, walk.z],
        yaw: walk.yaw,
        target: [walk.x + 0.5, FLOOR + 2.0, -1.75],
        weight: 0.75 * up,
        chest: 0.2,
      });
    const give = smooth(CUES.strike - 0.22, CUES.strike, t);
    pose.face.jawOpen = clamp(
      // Little by little, until it cannot open further.
      pose.face.jawOpen *
        (0.45 +
          0.9 * smooth(CUES.surge + 0.1, CUES.shove - 0.15, t) -
          0.5 * between(CUES.shove + 0.5, 57.0, 58.6, 59.3, t)) +
        0.35 * lunge +
        0.35 * hit,
      0,
      1,
    );
    pose.face.eyeWideLeft = 0.6 * hunt;
    pose.face.eyeWideRight = 0;
    pose.face.eyeBlinkRight = 0.34;
    pose.face.mouthFrownLeft = 0.9;
    pose.face.mouthFrownRight = 0.1;
    pose.gaze.skew = 0.13 + 0.12 * noise(t * 1.3, 88);
    return {
      pose,
      position: [
        walk.x,
        walk.y -
          0.05 -
          0.62 * low -
          0.05 * Math.abs(reel) -
          0.06 * late -
          0.1 * give,
        walk.z,
      ],
      hands: {
        L: [
          // Over the bar, for whatever he can reach of him.
          {
            weight:
              0.95 *
              between(shove - 0.42, shove - 0.1, shove + 0.3, shove + 0.55, t),
            target: [-20.86, FLOOR + 1.43, -1.5],
            fingers: [0.95, 0.15, 0.1],
            palm: [0.1, -0.7, 0.6],
            curl: mix(0.15, 0.8, smooth(shove, shove + 0.15, t)),
            elbow: [-0.2, -0.5, -0.8],
          },
          // He comes back for him, one arm far ahead of the rest.
          {
            weight: 0.7 * between(59.0, 59.6, 60.5, 60.9, t),
            target: [
              walk.x + 0.52,
              FLOOR + 1.36 + 0.05 * noise(t * 2.2, 95),
              walk.z - 0.12,
            ],
            fingers: [0.95, 0.2, 0],
            palm: [0.1, -0.9, 0.2],
            curl: 0.35 + 0.3 * noise(t * 3.1, 96),
            elbow: [-0.1, -0.7, -0.7],
          },
          // In front of his face, against what is coming down.
          {
            weight: 0.9 * up,
            target: [walk.x + 0.2, FLOOR + 1.68, walk.z - 0.3],
            fingers: [0.1, 0.9, 0.2],
            palm: [0.1, 0.35, -0.9],
            curl: 0.3,
            elbow: [0.2, -0.7, -0.6],
          },
        ],
        R: [
          {
            weight:
              0.92 *
              between(shove - 0.3, shove - 0.04, shove + 0.34, shove + 0.6, t),
            target: [-20.95, FLOOR + 1.3, -0.84],
            fingers: [0.9, 0.1, -0.3],
            palm: [-0.1, -0.8, -0.5],
            curl: 0.7,
            elbow: [-0.2, -0.6, 0.8],
          },
        ],
      },
      curl: {
        L: 0.35 + 0.3 * Math.max(0, noise(t * 2.7, 85)),
        R: 0.5 + 0.2 * noise(t * 2.1, 86),
      },
    };
  },
});

/** Taken down by the shelf, face to the floor, one arm out in front. */
function crushed(t) {
  const { strike, crash, still } = CUES;
  const state = worker.at(strike);
  const f = smooth(strike, crash + 0.06, t) ** 1.25;
  const { pose, hands } = state;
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
  j.clavicleR[2] *= 1 - f;
  j.thighL[0] = mix(j.thighL[0], 0.05, f);
  j.thighR[0] = mix(j.thighR[0], -0.15, f);
  j.shinL[0] = 0.15 * f;
  j.shinR[0] = 0.35 * f;
  j.footL[0] = j.footR[0] = 0.8 * f;
  pose.face.jawOpen = mix(pose.face.jawOpen, 0.2, f);
  const [x, y, z] = state.position;
  const jolt = pulse(t, crash, 0.03, 0.25);
  return {
    ...state,
    pose,
    // The arm he had raised gives way under the load.
    hands: {
      L: hands.L.map((goal) => ({
        ...goal,
        weight: goal.weight * (1 - smooth(0.15, 0.6, f)),
      })),
      R: [],
    },
    position: [
      mix(x, -22.5, smooth(0, 1, f)),
      mix(y, FLOOR + 0.11, f) - 0.15 * Math.sin(Math.PI * f) + 0.02 * jolt,
      mix(z, -1.08, f),
    ],
    yaw: mix(state.yaw, Math.PI / 2 - 0.04, f),
    tilt: [1.5 * f, 0],
    grip: 1 - smooth(0, 0.25, f),
    curl: { L: 0.5 + 0.3 * claw + 0.1 * (1 - life), R: 0.5 },
    // On the floor, not in it: as soon as he is nearly down.
    walls:
      f > 0.7
        ? [[[0, 1, 0], mix(FLOOR - 0.3, FLOOR, smooth(0.7, 0.95, f))]]
        : undefined,
  };
}
const workerRaw = (t) => (t < CUES.strike ? worker.at(t) : crushed(t));
const heavyWorker = weighty(workerRaw, 0.035);
export function workerAt(t) {
  if (t < CUES.noise - 1) return null;
  return t < CUES.surge ? workerRaw(t) : heavyWorker(t);
}
export const workerHead = (t) => {
  const s = workerAt(clamp(t, CUES.surge, CUES.strike));
  const low = 1 - smoother(CUES.surge - 0.25, CUES.surge + 0.4, t);
  return [s.position[0] + 0.1, FLOOR + 1.6 - 0.6 * low, s.position[2]];
};
/** What still shows of him. */
export const DEAD_HAND = [-20.9, FLOOR + 0.05, -0.9];
export { leanAt, track };
