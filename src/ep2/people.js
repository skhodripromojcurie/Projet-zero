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
import { timeWords } from "../pov/take.js";
import { CAPTIONS, CUES } from "./cues.js";
import { doorAt } from "./props.js";
import { onLeaf } from "./set.js";

const between = (t, a, b, d = 0.4) =>
  smooth(a, a + d, t) * (1 - smooth(b - d, b, t));

/** Lips follow the words on screen. */
function speech(who, t) {
  const lines = CAPTIONS.filter((c) => c.who === who);
  let open = 0;
  for (const line of timeWords(lines, t)?.lines.flat() ?? []) {
    const n = Math.max(1, Math.round(line.text.length / 3));
    const u = (t - line.start) / (line.end - line.start);
    if (u > 0 && u < 1)
      open = 0.25 + 0.75 * Math.abs(Math.sin(Math.PI * n * u));
  }
  return open;
}

/* ---- The neighbour ----------------------------------------------------- */
const NEIGHBOUR_HEIGHT = 1.62;
const door = createActor({
  points: [
    [1.27, 7.63],
    [1.4, 8.2],
    [1.8, 8.75],
    [2.28, 8.88],
  ],
  pace: [
    [CUES.leaves, 0],
    [CUES.leaves + 1.7, 1],
  ],
  step: 0.6,
  facing: (t, here) =>
    mix(
      mix(Math.PI - 0.42, here.yaw + 2 * Math.PI, 0) - 0,
      1.35,
      smoother(CUES.leaves, CUES.leaves + 0.7, t),
    ) +
    0.1 * noise(t * 0.5, 40),
  play: (t, walk) => neighbourPose(t, walk),
});
// With his son: down on one knee, then home.
const home = createActor({
  points: [
    [2.28, 8.88],
    [1.7, 9.0],
    [1.05, 9.25],
    [0.98, 9.7],
    [0.95, 10.35],
  ],
  pace: [
    [46.4, 0],
    [47.6, 0.42],
    [51.4, 0.44],
    [52.9, 1.25],
    [53.9, 1.4],
    [55.0, 2.4],
  ],
  step: 0.55,
  facing: (t, here) =>
    t < 51
      ? track(
          [
            [46.4, 1.35],
            [47.6, 1.95],
            [50.5, 1.95],
            [51, 0.9],
          ],
          t,
        )
      : mix(
          0.9,
          mix(here.yaw < -2 ? here.yaw + 2 * Math.PI : here.yaw, 0, 0),
          0,
        ) +
        track(
          [
            [51, 0],
            [51.7, -1.9],
            [52.8, -0.9 - 0.2],
            [53.2, -0.9 + 1.6],
            [54.2, 1.2],
            [54.8, -0.9],
          ],
          t,
        ),
  play: (t, walk) => neighbourPose(t, walk),
});

function neighbourPose(t, walk) {
  const pose = living(t, { ...walk, fear: 0.85, seed: 12 });
  const j = pose.joints;
  const eye = [walk.x, walk.y + NEIGHBOUR_HEIGHT, walk.z];
  const leaning = 1 - smooth(CUES.leaves - 0.2, CUES.leaves + 0.4, t);
  j.spine[0] += 0.12 * leaning;
  // He keeps checking the stairs behind him.
  const glance = [
    [7.4, 8.3],
    [12.55, 13.2],
    [16.0, 16.9],
    [19.4, 21.6],
  ].reduce((sum, [a, b]) => Math.max(sum, between(t, a, b, 0.3)), 0);
  const adam = [1.5, 1.58, 6.85];
  const down = [3.6, 0.9, 8.0];
  if (t < CUES.leaves + 0.4) {
    lookAt(pose, { eye, yaw: walk.yaw, target: adam, weight: 1 - glance });
    lookAt(pose, {
      eye,
      yaw: walk.yaw,
      target: [2.7, 1.3, 9.2],
      weight: glance,
      chest: 0.12,
    });
  } else if (t < 47.4)
    lookAt(pose, { eye, yaw: walk.yaw, target: childHead(t) ?? down });
  else if (t < 51.6) {
    lookAt(pose, { eye, yaw: walk.yaw, target: childHead(t), weight: 0.8 });
    lookAt(pose, {
      eye,
      yaw: walk.yaw,
      target: [3.4, 0.4, 7.9],
      weight: 0.6 * between(t, 48.9, 51),
    });
  } else
    lookAt(pose, {
      eye,
      yaw: walk.yaw,
      target: [1.6, 1.6, 8.25],
      weight: between(t, 52.7, 54.4),
    });
  pose.face.jawOpen = Math.max(pose.face.jawOpen, 0.5 * speech("voisin", t));
  const hands = { L: [], R: [] };
  const curl = { L: 0.35, R: 0.35 };
  // His fingers come round the leaf before his face does.
  const grab =
    smoother(CUES.fingers, CUES.fingers + 0.55, t) *
    (1 - smoother(CUES.leaves - 0.35, CUES.leaves + 0.1, t));
  if (grab > 0) {
    const a = doorAt(t);
    const [x, y, z] = onLeaf(a, [0.94, 1.27 + 0.008 * noise(t * 2, 3), 0.115]);
    hands.R.push({
      weight: grab,
      target: [x, y, z],
      fingers: [-0.25, 0.12, -1],
      palm: [-1, 0, 0.25],
      curl: 0.75 + 0.2 * smooth(CUES.fingers + 0.3, CUES.fingers + 0.7, t),
      elbow: [0.4, -1, 0.5],
    });
  }
  // Both hands on the rail, then held out to his son.
  const rail = between(t, CUES.leaves + 1.5, 46.7, 0.4);
  if (rail > 0)
    for (const [side, x] of [
      ["L", 2.55],
      ["R", 2.55],
    ])
      hands[side].push({
        weight: rail * (side === "R" ? 1 : 1 - 0.95 * between(t, 44.6, 47.4)),
        target: [x - 0.05, 1.02, side === "L" ? 8.52 : 8.72],
        fingers: [0.95, -0.1, side === "L" ? 0.3 : -0.3],
        palm: [0, -1, 0],
        curl: 0.8,
        elbow: [0, -1, side === "L" ? -0.4 : 0.4],
      });
  const call = between(t, 44.6, 47.0, 0.4);
  if (call > 0)
    hands.L.push({
      weight: call,
      target: [2.75, 1.12, 8.35],
      fingers: [0.9, 0.1, -0.35],
      palm: [0, 0.8, -0.5],
      curl: 0.2,
      elbow: [0, -1, -0.3],
    });
  const child = childAt(t);
  const kneel = kneelAt(t);
  if (kneel > 0 && child) {
    const [cx, cy, cz] = child.position;
    for (const [side, s] of [
      ["L", -1],
      ["R", 1],
    ])
      hands[side].push({
        weight: smooth(0.3, 0.9, kneel),
        target: [cx + 0.02, cy + 0.88, cz + 0.17 * s],
        fingers: [0.7, 0.1, -0.5 * s],
        palm: [0.1, 0, -s],
        curl: 0.3,
        elbow: [0, -0.8, s],
      });
  }
  // A hand on his son's back all the way to the door.
  const lead = between(t, 51.3, 54.9, 0.35);
  if (lead > 0 && child)
    hands.R.push({
      weight: lead,
      target: [
        child.position[0] + 0.04,
        child.position[1] + 1.0,
        child.position[2] - 0.1,
      ],
      fingers: [-0.4, 0.1, 0.9],
      palm: [0, -0.3, 0.9],
      curl: 0.25,
      elbow: [0.3, -1, -0.3],
    });
  j.hips[0] += 0.25 * kneel;
  j.spine[0] += 0.18 * kneel;
  return { pose, hands, curl };
}
const kneelAt = (t) => between(t, 47.9, 51.4, 0.55);
export function neighbourAt(t) {
  if (t > 55.9) return null;
  const state = (t < 46.4 ? door : home).at(t);
  const kneel = kneelAt(t);
  state.position[1] -= 0.36 * kneel;
  return state;
}

/* ---- His son ----------------------------------------------------------- */
const CHILD_HEIGHT = 1.17;
const up = createActor({
  points: [
    [3.6, 9.15],
    [4.7, 9.1],
    [5.25, 8.75],
    [5.1, 8.2],
    [4.5, 8.2],
    [2.8, 8.3],
    [2.26, 8.76],
  ],
  near: -2.1,
  pace: [
    [CUES.child - 1.2, 0],
    [CUES.child, 1.3],
    [CUES.child + 1.5, 2.75],
    [CUES.child + 2.9, 4.3],
    [CUES.child + 4.6, 5.25],
    [CUES.flee, 5.35],
    [CUES.flee + 1.25, 6.45],
    [CUES.flee + 1.95, 7.0],
  ],
  step: 0.42,
  width: 0.065,
  lift: 0.06,
  // Halfway up he turns round: he has to look.
  facing: (t, here) =>
    here.yaw + 1.35 * between(t, CUES.child + 3.3, CUES.flee + 0.1, 0.6),
  play: childPose,
});
// Round his father, not through him, and in first.
const inside = createActor({
  points: [
    [2.26, 8.76],
    [2.34, 9.12],
    [1.9, 9.43],
    [1.35, 9.52],
    [1.0, 9.85],
    [0.9, 10.5],
  ],
  pace: [
    [50.6, 0],
    [51.6, 0.85],
    [52.6, 1.85],
    [53.7, 2.75],
  ],
  step: 0.4,
  width: 0.065,
  facing: (t, here) =>
    mix(1.2, here.yaw + (here.yaw < 0 ? 0 : 0), smoother(50.6, 51.2, t)),
  play: childPose,
});
function childPose(t, walk) {
  const pose = living(t, { ...walk, fear: 1, seed: 31 });
  const j = pose.joints;
  const eye = [walk.x, walk.y + CHILD_HEIGHT, walk.z];
  const frozen = between(t, CUES.child + 3.3, CUES.flee + 0.1, 0.5);
  if (frozen > 0)
    lookAt(pose, {
      eye,
      yaw: walk.yaw,
      target: [4.9, -0.1, 8.1],
      weight: frozen,
    });
  const huddle = kneelAt(t);
  // Arms gathered against him, shoulders up.
  for (const [side, s] of [
    ["L", 1],
    ["R", -1],
  ]) {
    const w = Math.max(frozen, 0.8 * huddle);
    j[`upperArm${side}`][0] = mix(j[`upperArm${side}`][0], -0.55, w);
    j[`upperArm${side}`][2] = mix(j[`upperArm${side}`][2], -0.12 * s, w);
    j[`forearm${side}`][0] = mix(j[`forearm${side}`][0], -1.75, w);
    j[`clavicle${side}`][2] += 0.12 * s * w;
  }
  j.spine[0] += 0.12 * frozen + 0.2 * huddle;
  j.head[0] += 0.2 * huddle;
  pose.face.jawOpen = Math.max(0.25, 0.8 * speech("enfant", t));
  return { pose, curl: { L: 0.6, R: 0.6 } };
}
export function childAt(t) {
  if (t < CUES.child - 1.2 || t > 55.6) return null;
  return (t < 50.6 ? up : inside).at(t);
}
function childHead(t) {
  const child = childAt(t);
  return (
    child && [
      child.position[0],
      child.position[1] + CHILD_HEIGHT,
      child.position[2],
    ]
  );
}

/* ---- The first one ----------------------------------------------------- */
const RISE_START = CUES.rising;
const first = createActor({
  points: [
    [3.7, 9.1],
    [4.7, 9.1],
    [5.3, 8.75],
    [5.1, 8.05],
    [4.5, 7.8],
    [3.1, 7.76],
  ],
  near: -2.1,
  pace: [
    [CUES.follower - 1.4, 0],
    [CUES.follower, 0.7],
    [CUES.trip, 1.95],
    [CUES.trip + 0.5, 2.2],
    [CUES.stare + 0.6, 2.24],
    [CUES.hunt, 2.6],
    [45.6, 2.95],
    [46.3, 3.03],
    [47.4, 3.4],
    [CUES.hit, 4.35],
    [CUES.hit + 0.4, 4.42],
  ],
  step: 0.5,
  width: 0.11,
  splay: 0.2,
  lift: 0.06,
  crouch: 0.07,
  lame: 1,
  lurch: 0.8,
  sway: 0.05,
  play(t, walk) {
    const hunt = track(
      [
        [CUES.follower, 0.45],
        [CUES.trip + 0.7, 0.05],
        [CUES.stare, 0.02],
        [CUES.stare + 0.35, 0.4],
        [CUES.hunt - 0.2, 0.45],
        [CUES.hunt + 0.6, 1],
      ],
      t,
    );
    const pose = infected(t, { ...walk, hunt, seed: 3, lame: 1 });
    const j = pose.joints;
    const eye = [walk.x, walk.y + 1.6, walk.z];
    // On his hands, up again as if pulled by a string; then the head snaps.
    const down = between(t, CUES.trip, CUES.stare - 0.35, 0.55);
    const slip = between(t, 45.5, 46.9, 0.35);
    const stoop = Math.max(down, 0.6 * slip);
    j.hips[0] += 0.75 * stoop;
    j.spine[0] += 0.5 * stoop;
    j.chest[0] += 0.3 * stoop;
    j.upperArmL[0] = mix(j.upperArmL[0], -1.5, stoop);
    j.upperArmR[0] = mix(j.upperArmR[0], -1.75, stoop);
    j.forearmL[0] = mix(j.forearmL[0], -0.25, stoop);
    j.forearmR[0] = mix(j.forearmR[0], -0.15, stoop);
    const before = 1 - smooth(CUES.stare, CUES.stare + 0.13, t);
    j.neck[0] += 0.35 * before * smooth(CUES.trip, CUES.trip + 1, t);
    const seen = smooth(CUES.stare, CUES.stare + 0.13, t);
    if (seen > 0) {
      j.neck[0] *= 1 - seen;
      j.head[0] *= 1 - seen;
      lookAt(pose, {
        eye,
        yaw: walk.yaw,
        target: [1.6, 1.6, 8.25],
        weight: seen,
        chest: 0.1,
      });
      pose.face.eyeBlinkLeft *= 1 - seen;
      pose.face.eyeWideLeft = pose.face.eyeWideRight = 0.7 * seen;
    }
    const drop = 0.42 * down + 0.2 * slip;
    return {
      pose,
      position: [walk.x, walk.y - 0.07 - drop, walk.z],
      curl: { L: 0.55, R: mix(0.45, 0.25, hunt) },
    };
  },
});

/** Face down on the steps once the trolley has taken his legs away. */
function fallen(t) {
  const state = first.at(Math.min(t, CUES.hit + 0.12));
  const u = t - CUES.hit;
  const f = smooth(0.02, 0.62, u) ** 1.4;
  const wake = smooth(53.2, 55.5, t);
  const push = track(
    [
      [RISE_START, 0],
      [RISE_START + 1.6, 0.45],
      [RISE_START + 2.4, 0.42],
      [CUES.end, 0.72],
    ],
    t,
  );
  const lie = f * (1 - push);
  const pose = infected(t, {
    phase: 0.3,
    speed: 0,
    hunt: 0.8 * (1 - f) + 0.9 * push,
    seed: 3,
    lame: 1,
  });
  const j = pose.joints;
  const k = f * (1 - push);
  for (const name of ["hips", "spine", "chest"])
    j[name] = j[name].map((v) => v * (1 - 0.85 * k));
  // Thrown out in front of him, then hauling.
  const struck = pulse(u, 0.1, 0.09, 0.45);
  const fold = pulse(u, 0.3, 0.26, 0.45);
  j.hips[1] -= 0.45 * struck;
  j.chest[1] -= 0.35 * struck;
  j.spine[2] += 0.12 * struck;
  j.head[2] -= 0.35 * struck;
  j.hips[0] += 0.35 * fold;
  const twitch = 0.12 * wake * noise(t * 2.6, 60);
  j.upperArmL = [
    mix(j.upperArmL[0], -2.5 + twitch, k),
    0,
    mix(j.upperArmL[2], 0.35, k),
  ];
  j.upperArmR = [
    mix(j.upperArmR[0], -1.9 - twitch, k),
    0,
    mix(j.upperArmR[2], -0.7, k),
  ];
  j.forearmL[0] = mix(j.forearmL[0], -0.35 - 0.3 * wake, k);
  j.forearmR[0] = mix(j.forearmR[0], -1.1, k);
  j.neck = [mix(j.neck[0], 0.1 - 0.35 * wake, k), 0.25 * k, 0];
  j.head = [mix(j.head[0], 0.05 - 0.3 * wake, k), 0.5 * k, j.head[2] * (1 - k)];
  j.thighL[0] = -0.12 * k - 0.9 * push - 0.75 * fold;
  j.thighR[0] = 0.1 * k - 1.2 * push - 0.5 * fold;
  j.shinL[0] = 0.35 * k + 1.1 * push + 1.3 * fold;
  j.shinR[0] = 0.2 * k + 1.4 * push + 1.1 * fold;
  j.footL[0] = j.footR[0] = 0.7 * k;
  if (push > 0.05)
    lookAt(pose, {
      eye: [2.6, 0.4, 7.9],
      yaw: state.yaw,
      target: [1.3, 1.6, 8.3],
      weight: smooth(0.05, 0.3, push),
      chest: 0.05,
    });
  const [x, y, z] = state.position;
  const impact = pulse(t, CUES.hit + 0.62, 0.04, 0.3);
  return {
    ...state,
    pose,
    position: [
      x + 0.62 * f - 0.35 * push,
      y - 0.3 * f + 0.12 * lie + 0.03 * impact + 0.1 * push - 0.16 * fold,
      z + 0.05 * f,
    ],
    tilt: [1.02 * lie + 0.12 * push, 0.1 * lie],
    grip: 1 - smooth(0, 0.12, u),
    curl: { L: 0.4, R: 0.5 },
  };
}
export function firstAt(t) {
  if (t < CUES.follower - 1.4) return null;
  return t < CUES.hit ? first.at(t) : fallen(t);
}
export const firstHead = (t) => {
  const s = firstAt(clamp(t, CUES.follower, CUES.hit));
  return [s.position[0], s.position[1] + 1.6, s.position[2]];
};

/* ---- The others -------------------------------------------------------- */
// Two lanes per flight, by the wall or by the rail, so that nobody walks
// through anybody.
const WALL = 9.4;
const RAIL = 8.92;
const above = (down, turn, up, lastX, lastZ) => [
  [2.3, down],
  [4.6, down],
  [turn, 8.6],
  [4.65, up],
  ...(lastX < 2.6 ? [[2.7, up]] : []),
  [lastX, lastZ],
];
/** One of those upstairs: when, how lame, how fast, and what he does last. */
function follower({
  seed,
  lame,
  points,
  pace,
  hang = 1,
  lunge,
  crouch = 0.05,
  step = 0.5,
  trips = [],
}) {
  return createActor({
    points,
    near: 2.8,
    pace,
    step,
    width: 0.11,
    splay: 0.22,
    lift: 0.06,
    crouch,
    lame,
    lurch: 0.75,
    sway: 0.045,
    play(t, walk) {
      const alert = CUES.cry + 0.3 * Math.abs(noise(seed, 5));
      const hunt = mix(0.12, 1, smoother(alert, alert + 0.7, t));
      const pose = infected(t, { ...walk, hunt, seed, lame, hang });
      const j = pose.joints;
      const seen = smooth(alert, alert + 0.14, t);
      if (seen > 0) {
        j.neck[0] *= 1 - seen;
        j.head[0] *= 1 - seen;
        lookAt(pose, {
          eye: [walk.x, walk.y + 1.6, walk.z],
          yaw: walk.yaw,
          target: [1.3, 1.6, 8.3],
          weight: seen,
          chest: 0.12,
        });
        pose.face.eyeWideLeft = pose.face.eyeWideRight = 0.6 * seen;
      }
      let drop = 0;
      for (const at of trips) {
        const s = between(t, at, at + 1.2, 0.4);
        drop += 0.22 * s;
        j.hips[0] += 0.45 * s;
        j.spine[0] += 0.3 * s;
      }
      const leap = lunge ? smoother(CUES.lunge, CUES.lunge + 0.9, t) : 0;
      if (leap) {
        j.hips[0] += 0.15 * leap;
        pose.face.jawOpen = mix(pose.face.jawOpen, 1, leap);
        j.upperArmL[0] = mix(j.upperArmL[0], -1.5, leap);
        j.upperArmR[0] = mix(j.upperArmR[0], -1.62, leap);
        j.forearmL[0] = mix(j.forearmL[0], -0.2, leap);
        j.forearmR[0] = mix(j.forearmR[0], -0.12, leap);
      }
      return {
        pose,
        position: [walk.x, walk.y - crouch - drop, walk.z],
        curl: { L: 0.45, R: mix(0.45, 0.2, hunt) },
      };
    },
  });
}
const H = CUES.horde;
const horde = [
  // The one whose hand is seen first: she trails it along the rail.
  follower({
    seed: 21,
    lame: -1,
    points: above(8.32, 5.05, WALL, 2.2, 9.4),
    pace: [
      [H - 3.6, 0],
      [H - 1.1, 2.52],
      [H + 0.8, 2.64],
      [H + 2, 3.1],
      [CUES.cry, 4.0],
      [CUES.cry + 1.2, 4.3],
      [74, 6.1],
      [75.4, 6.95],
      [CUES.end, 7.2],
    ],
    trips: [71.6],
  }),
  follower({
    seed: 34,
    lame: 1,
    lunge: true,
    points: above(7.85, 5.35, RAIL, 1.86, 8.7),
    pace: [
      [H - 1.2, 0],
      [H + 1.2, 1.6],
      [CUES.cry - 0.4, 2.95],
      [CUES.cry + 0.9, 3.3],
      [72.4, 4.5],
      [74.6, 5.7],
      [CUES.lunge, 6.3],
      [CUES.end, 7.85],
    ],
    hang: 0.7,
  }),
  follower({
    seed: 47,
    lame: -1,
    points: above(8.3, 5.55, WALL, 3.0, 9.42),
    pace: [
      [H, 0],
      [H + 2.6, 1.05],
      [CUES.cry + 0.6, 1.75],
      [71.4, 2.05],
      [73, 3.45],
      [75.4, 4.85],
      [CUES.end, 5.9],
    ],
    trips: [68.0, 73.2],
    hang: 1.2,
  }),
  follower({
    seed: 58,
    lame: 1,
    points: above(7.85, 5.65, RAIL, 3.45, 8.95),
    pace: [
      [H + 1.4, 0],
      [H + 4.2, 0.9],
      [71.6, 1.45],
      [73.4, 2.6],
      [75.4, 3.95],
      [CUES.end, 5.2],
    ],
    hang: 1,
  }),
];
export const hordeAt = (t) =>
  horde.map((actor, i) =>
    t < H - 3.6 + [0, 2.4, 3.6, 5][i] ? null : actor.at(t),
  );
/** The post at the turn of the stairs, where her hand is seen first. */
export const POST = [4.6, 2.36, 8.6];
export function railHand(t, state) {
  const w =
    smoother(CUES.hand - 0.3, CUES.hand + 0.15, t) *
    (1 - smoother(H + 1.0, H + 1.5, t));
  if (!state || w <= 0) return state;
  const [x, y, z] = POST;
  return {
    ...state,
    hands: {
      L: [
        {
          weight: w,
          target: [x - 0.02, y + 0.085 + 0.006 * noise(t * 7, 80), z + 0.08],
          fingers: [0.45, -0.55, 0.7],
          palm: [-0.3, -0.8, -0.5],
          curl: 0.35 + 0.6 * smooth(CUES.hand + 0.1, CUES.hand + 0.6, t),
          elbow: [-0.2, -1, -0.5],
        },
      ],
      R: [],
    },
  };
}
