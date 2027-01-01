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
import { timeWords } from "../pov/take.js";
import { CAPTIONS, CUES } from "./cues.js";
import { groundAt, LANDING } from "../environments/stairs-plan.js";
import { bumperAt, doorAt, onCart } from "./props.js";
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
    [1.23, 7.66],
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
const HOME = CUES.flee + 0.15;
const home = createActor({
  points: [
    [2.28, 8.88],
    [1.7, 9.0],
    [1.15, 9.22],
    [1.03, 9.7],
    [0.95, 10.75],
  ],
  pace: [
    [HOME, 0],
    [CUES.safe - 0.05, 0.42],
    [51.4, 0.44],
    [52.9, 1.22],
    [53.6, 1.4],
    [55.0, 2.56],
  ],
  step: 0.55,
  facing: (t, here) =>
    t < 51
      ? track(
          [
            [HOME, 1.35],
            [CUES.safe, 1.95],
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
  // He has run up and down these stairs: it shows in his shoulders.
  const winded = 1 - 0.5 * smooth(24, 30, t);
  const heave = Math.sin(t * 7.4) * winded;
  j.clavicleL[2] += 0.055 * heave;
  j.clavicleR[2] -= 0.055 * heave;
  j.chest[0] -= 0.035 * heave;
  j.head[0] += 0.02 * heave + 0.05 * noise(t * 2.3, 71);
  j.head[1] += 0.07 * noise(t * 1.7, 72);
  j.head[2] += 0.05 * noise(t * 1.3, 73);
  // Eyes that never rest, brows drawn together.
  pose.gaze.yaw +=
    0.16 *
    Math.sign(noise(t * 1.9, 74)) *
    smooth(0.1, 0.25, Math.abs(noise(t * 1.9, 74)));
  pose.gaze.pitch += 0.05 * noise(t * 2.7, 75);
  pose.face.browDownLeft = 0.4 + 0.2 * noise(t * 1.1, 76);
  pose.face.browDownRight = 0.35 + 0.2 * noise(t * 1.1, 77);
  pose.face.browInnerUp = 0.95;
  // He keeps checking the stairs behind him.
  const glance = [
    [7.4, 8.3],
    [12.55, 13.2],
    [16.0, 16.9],
    [18.35, 19.1],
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
  } else if (t < CUES.safe)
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
  // First in front of the gap, then through it: never across the frame.
  const ready =
    smoother(CUES.fingers - 0.5, CUES.fingers - 0.05, t) *
    (1 - smoother(CUES.leaves - 0.05, CUES.leaves + 0.4, t));
  if (ready > 0)
    hands.R.push({
      weight: ready,
      target: [1.32, 1.22, 7.46],
      fingers: [0.5, 0.1, -0.85],
      palm: [-0.85, 0, -0.5],
      curl: 0.3,
      elbow: [-0.7, -1, 0.35],
    });
  if (grab > 0) {
    const a = doorAt(t);
    const [x, y, z] = onLeaf(a, [0.878, 1.25 + 0.008 * noise(t * 2, 3), 0.18]);
    hands.R.push({
      weight: grab,
      target: [x, y, z],
      fingers: [0.5, 0.1, -0.85],
      palm: [-0.85, 0, -0.5],
      curl: 0.45 + 0.15 * smooth(CUES.fingers + 0.3, CUES.fingers + 0.7, t),
      // Tucked in: past the frame there is only wall.
      elbow: [-0.7, -1, 0.35],
    });
  }
  // Both hands on the rail, then held out to his son.
  const rail = between(t, CUES.leaves + 1.5, CUES.flee + 0.9, 0.4);
  if (rail > 0)
    for (const [side, x] of [
      ["L", 2.55],
      ["R", 2.55],
    ])
      hands[side].push({
        weight:
          rail *
          (side === "R"
            ? 1
            : 1 - 0.95 * between(t, CUES.flee - 0.7, CUES.safe + 0.3)),
        target: [x - 0.05, 1.02, side === "L" ? 8.52 : 8.72],
        fingers: [0.95, -0.1, side === "L" ? 0.3 : -0.3],
        palm: [0, -1, 0],
        curl: 0.8,
        elbow: [0, -1, side === "L" ? -0.4 : 0.4],
      });
  const child = childAt(t);
  // Bent double over the stairs, a hand down to the height of his son.
  const call = between(t, CUES.flee - 0.7, CUES.safe + 0.15, 0.45);
  // A hand on him stays on his father's side of him, never across him.
  const [cx, cy, cz] = child?.position ?? [0, 0, 0];
  const apart = Math.hypot(walk.x - cx, walk.z - cz) || 1;
  const [nx, nz] = [(walk.x - cx) / apart, (walk.z - cz) / apart];
  if (call > 0 && child) {
    hands.L.push({
      weight: call,
      target: [
        Math.min(cx + 0.17 * nx, 2.36),
        Math.max(cy + 0.93, 0.9),
        Math.max(cz + 0.17 * nz, 8.42),
      ],
      fingers: [nz, 0.15, -nx],
      palm: [-nx, -0.1, -nz],
      curl: 0.2 + 0.25 * smooth(CUES.safe - 0.3, CUES.safe, t),
      elbow: [0, -0.8, -0.6],
    });
    // He straightens as the boy gets there: heads must not meet.
    const bent = call * (1 - 0.75 * smooth(45.75, 46.3, t));
    j.hips[0] += 0.32 * bent;
    j.spine[0] += 0.28 * bent;
    j.chest[0] += 0.12 * bent;
  }
  const kneel = kneelAt(t);
  if (kneel > 0 && child) {
    // Held by both arms, one hand each side.
    for (const [side, s] of [
      ["L", 1],
      ["R", -1],
    ])
      hands[side].push({
        weight: smooth(0.3, 0.9, kneel),
        target: [
          cx + 0.08 * nx - 0.19 * s * nz,
          cy + 0.88,
          cz + 0.08 * nz + 0.19 * s * nx,
        ],
        fingers: [-nx, 0.15, -nz],
        palm: [s * nz, 0, -s * nx],
        curl: 0.25,
        elbow: [-0.7 * s * nz, -0.8, 0.7 * s * nx],
      });
  }
  // A hand on his son's back all the way to the door.
  const lead = between(t, 51.35, 52.95, 0.35);
  if (lead > 0 && child)
    hands.L.push({
      weight: lead,
      target: [cx + 0.18 * nx, cy + 0.97, cz + 0.18 * nz],
      fingers: [-nz, 0.35, nx],
      palm: [-nx, -0.1, -nz],
      curl: 0.2,
      elbow: [0.5, -1, -0.3],
    });
  j.hips[0] += 0.25 * kneel;
  j.spine[0] += 0.18 * kneel;
  return { pose, hands, curl };
}
const kneelAt = (t) => between(t, CUES.safe + 0.1, 51.4, 0.55);
export function neighbourAt(t) {
  if (t > 55.9) return null;
  const state = (t < HOME ? door : home).at(t);
  const kneel = kneelAt(t);
  state.position[1] -= 0.36 * kneel;
  // Through his own doorway: elbows in.
  if (t > 52.5)
    state.walls = [[[-1, 0, 0], -mix(1.9, 1.37, smooth(52.5, 53.2, t))]];
  return state;
}

/** Top of the handrail beside the flight going down (up: `dir` 1). */
const railAt = (x, dir = -1) =>
  dir * 1.4 * clamp((x - 2.55) / 2.06, 0, 1) + 0.97;

/* ---- His son ----------------------------------------------------------- */
const CHILD_HEIGHT = 1.17;
const up = createActor({
  points: [
    [3.6, 9.15],
    [4.7, 9.1],
    [5.25, 8.75],
    [5.1, 8.12],
    [4.5, 8.1],
    [2.9, 8.2],
    [2.32, 8.33],
    [2.18, 8.74],
  ],
  near: -2.1,
  pace: [
    [CUES.child - 1.2, 0],
    [CUES.child, 1.3],
    [CUES.child + 1.5, 2.75],
    [CUES.child + 2.9, 4.3],
    [CUES.child + 4.4, 4.95],
    // Up a step backwards, then another.
    [CUES.stare + 0.5, 5.02],
    [CUES.stare + 1.3, 5.2],
    [CUES.stare + 2.9, 5.26],
    [CUES.hunt - 0.2, 5.42],
    [CUES.flee, 5.5],
    [CUES.flee + 1.05, 6.45],
    [CUES.safe, 7.1],
  ],
  step: 0.42,
  stair: 0.28,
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
    [2.18, 8.74],
    [2.34, 9.12],
    [1.9, 9.4],
    [1.25, 9.42],
    [0.8, 9.75],
    [0.6, 10.55],
  ],
  pace: [
    [50.6, 0],
    [51.6, 1.05],
    [52.6, 2.15],
    [53.9, 3.1],
  ],
  step: 0.4,
  width: 0.065,
  facing: (t, here) =>
    mix(1.2, here.yaw + (here.yaw < 0 ? 0 : 0), smoother(50.6, 51.2, t)),
  play: childPose,
});
function childPose(t, walk) {
  // Fear is in his face; at full tilt, his breathing would shake him all over.
  const pose = living(t, { ...walk, fear: 0.3, seed: 31 });
  Object.assign(pose.face, {
    browInnerUp: 0.85,
    eyeWideLeft: 0.55,
    eyeWideRight: 0.55,
    mouthFrownLeft: 0.35,
    mouthFrownRight: 0.35,
  });
  const j = pose.joints;
  const eye = [walk.x, walk.y + CHILD_HEIGHT, walk.z];
  const frozen = between(t, CUES.child + 3.3, CUES.flee + 0.1, 0.5);
  if (frozen > 0) {
    // At it, at his father, at it again.
    const plea = Math.max(
      between(t, 41.0, 42.1, 0.25),
      between(t, 43.3, 44.2, 0.25),
      smooth(CUES.hunt + 0.2, CUES.hunt + 0.5, t),
    );
    const [fx, fy, fz] = firstHead(t);
    lookAt(pose, {
      eye,
      yaw: walk.yaw,
      target: [mix(fx, 2.35, plea), mix(fy, 1.45, plea), mix(fz, 8.75, plea)],
      weight: frozen,
    });
    // Short breaths, shoulders up: he is frozen, he does not shiver.
    j.spine[0] -= 0.1 * frozen * smooth(CUES.stare, CUES.stare + 0.3, t);
  }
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
  // One hand on top of the handrail, on his side of it, sliding along with him.
  const hands = { L: [], R: [] };
  const cling = between(t, CUES.child + 3.6, CUES.flee + 0.1, 0.45);
  if (cling > 0) {
    const x = walk.x + 0.08;
    hands.L.push({
      weight: cling,
      target: [x, railAt(x) + 0.05, 8.51],
      fingers: [-0.8, 0.56, 0.3],
      palm: [0, -1, 0.15],
      curl: 0.3,
      elbow: [0.6, -0.8, -0.3],
    });
    // The other one stays against his chest, well short of the bars.
    hands.R.push({
      weight: cling,
      target: [walk.x - 0.03, walk.y + 0.8, walk.z + 0.13],
      fingers: [0.75, 0.6, 0.05],
      palm: [0, 0.1, -1],
      curl: 0.55,
      elbow: [-0.6, -0.9, 0],
    });
  }
  return { pose, hands, curl: { L: 0.6, R: 0.6 } };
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

/** The two long walls of the stairwell: nobody's arm goes into them. */
const WALLS = [
  [[0, 0, 1], LANDING.front + 0.01],
  [[0, 0, -1], -LANDING.back],
];

/* ---- The first one ----------------------------------------------------- */
const RISE_START = CUES.rising;
const first = createActor({
  points: [
    [3.7, 9.1],
    [4.7, 9.1],
    [5.3, 8.75],
    [5.1, 8.05],
    [4.5, 7.83],
    [3.1, 7.8],
  ],
  near: -2.1,
  pace: [
    [CUES.follower - 1.4, 0],
    [CUES.follower, 0.7],
    [CUES.trip, 1.95],
    [CUES.trip + 0.5, 2.2],
    [CUES.stare + 0.6, 2.24],
    [CUES.hunt, 2.6],
    [CUES.flee - 0.1, 2.93],
    [CUES.flee + 0.6, 3.02],
    [CUES.grab, 3.4],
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
    const slip = between(t, CUES.flee - 0.2, CUES.flee + 1.1, 0.35);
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
    // The head never settles: it sinks, is caught, rolls to the other side.
    const drift = smooth(CUES.stare + 0.4, CUES.stare + 1.2, t);
    j.head[2] += drift * (0.3 * noise(t * 0.75, 90) + 0.1 * noise(t * 2.9, 91));
    j.head[1] += 0.14 * drift * noise(t * 0.6, 92);
    const spasm = (seed) => Math.max(0, noise(t * 3.4, seed)) ** 2;
    const drop = 0.42 * down + 0.2 * slip;
    return {
      pose,
      position: [walk.x, walk.y - 0.07 - drop, walk.z],
      curl: {
        L: 0.35 + 0.9 * spasm(93),
        R: mix(0.4, 0.2, hunt) + 0.8 * spasm(94),
      },
    };
  },
});

/**
 * Struck at the hips by the trolley: they go back, all the rest of him folds
 * over the basket; then a heel misses its step and he goes over backwards.
 */
const HIPS = 0.9;
const BACK = 0.5; // Metres down the stairs with the basket against him.
function struck(t) {
  const state = first.at(Math.min(t, CUES.hit));
  const [x0, y0, z0] = state.position;
  const u = t - CUES.hit;
  const v = t - CUES.topple;
  const carried = (at) => clamp(bumperAt(at)[0] + 0.15 - x0, 0, BACK);
  const pose = infected(t, {
    phase: 0.3,
    speed: 0,
    hunt: 0.8 * (1 - 0.7 * smooth(0.3, 0.8, v)),
    seed: 3,
    lame: 1,
  });
  const j = pose.joints;
  const down = smooth(0.1, 0.5, v);
  for (const name of ["hips", "spine", "chest", "neck", "head"])
    j[name] = j[name].map((a) => a * (1 - 0.8 * down));
  // The chest is still where it was when the hips have already left.
  const bent = smooth(0, 0.13, u) * (1 - smooth(-0.1, 0.22, v));
  j.hips[0] += 0.34 * bent;
  j.spine[0] += 0.34 * bent;
  j.chest[0] += 0.18 * bent;
  // Head: whipped down on to the wire, thrown up again.
  j.neck[0] += 0.5 * pulse(u, 0.13, 0.09, 0.16) - 0.25 * bent;
  j.head[0] += 0.4 * pulse(u, 0.15, 0.09, 0.16) - 0.3 * bent;
  // Going over: arms up for something to hold, back arched.
  const over = pulse(v, 0.2, 0.24, 0.3);
  j.spine[0] -= 0.25 * over;
  j.neck[0] += 0.35 * over;
  // Seat, back, head: three blows, each one shaking what is above it.
  const seat = pulse(v, 0.42, 0.04, 0.16);
  const back = pulse(v, 0.58, 0.04, 0.2);
  j.spine[0] += 0.45 * seat - 0.12 * back;
  j.neck[0] += 0.5 * seat - 0.5 * back;
  j.head[0] += 0.3 * seat - 0.35 * back;
  // Then he lies as he fell, head downstairs, and something moves again.
  const lie = smooth(0.45, 0.95, v);
  const wake = smooth(52.6, 54.4, t);
  j.spine[0] += 0.12 * lie;
  j.chest[0] += (0.2 + 0.1 * wake) * lie;
  j.neck[0] += (0.15 + 0.3 * wake) * lie;
  j.head[1] = mix(j.head[1], 0.55 - 0.4 * wake, lie);
  j.head[2] = mix(j.head[2], 0.18, lie);
  const jerk = 0.2 * wake * noise(t * 2.6, 60);
  const flung = smooth(-0.05, 0.22, v);
  const flop = smooth(0.62, 0.98, v);
  const arm = (side, s, high, rest) => {
    j[`upperArm${side}`] = [
      mix(mix(j[`upperArm${side}`][0], high, flung), rest[0] + jerk, flop),
      0,
      mix(mix(j[`upperArm${side}`][2], 0.35 * s, flung), rest[1] * s, flop),
    ];
    j[`forearm${side}`][0] = mix(
      mix(j[`forearm${side}`][0], -0.55, flung),
      rest[2] - 0.4 * wake,
      flop,
    );
  };
  arm("L", 1, -1.9, [-0.5, 1.15, -0.5]);
  arm("R", -1, -2.3, [-2.7, 0.2, -0.75]);
  // Legs come up with the fall and drop on the steps, one knee bent.
  const kick = pulse(v, 0.34, 0.26, 0.4);
  j.thighL[0] = -0.12 * lie - 0.85 * kick;
  j.thighR[0] = -0.62 * lie - 0.55 * kick - 0.12 * jerk;
  j.shinL[0] = 0.22 * lie + 0.7 * kick;
  j.shinR[0] = 1.05 * lie + 0.9 * kick;
  j.thighL[2] = 0.12 * lie;
  j.thighR[2] = -0.1 * lie;
  j.footL[0] = j.footR[0] = 0.35 * lie;
  // The hips lead, the feet follow: tilted about them, not about his heels.
  const tilt = -track(
    [
      [0.02, 0],
      [0.2, 0.42],
      [0.42, 1.45],
      [0.58, 2.12],
      [0.7, 2.02],
      [0.95, 2.1],
    ],
    v,
  );
  const start = carried(Math.min(t, CUES.topple));
  const hx =
    x0 +
    start +
    track(
      [
        [0, 0],
        [0.42, 0.3],
        [0.62, 0.42],
        [1.15, 0.58],
      ],
      v,
    );
  const slope = groundAt(hx, z0, -0.5, false);
  const standing = y0 + HIPS - 0.625 * start - 0.09 * bent;
  // Bumping down on the edges of the steps until he stops.
  const bump =
    0.035 * Math.abs(Math.sin((v - 0.42) * 15)) * (1 - smooth(0.6, 1.1, v));
  const hy = mix(standing, slope + 0.235 + bump, smooth(0.02, 0.42, v) ** 1.5);
  // Two steps back that he never decided, dragged more than walked.
  const feet = {};
  for (const [side, at] of [
    ["R", 0.05],
    ["L", 0.2],
  ]) {
    const foot = state.feet[side];
    const w = smooth(at, at + 0.22, u);
    const fx = foot.x + (BACK - 0.04) * w;
    feet[side] = {
      ...foot,
      x: fx,
      y:
        mix(foot.y, groundAt(fx, foot.z, foot.y), smooth(0.35, 1, w)) +
        0.05 * Math.sin(Math.PI * w),
      pitch: 0.35 * Math.sin(Math.PI * w),
      swing: w > 0 && w < 1 ? w : 0,
    };
  }
  // Both hands on the wire, one each side, until it leaves without him.
  const cling = smooth(0.06, 0.18, u) * (1 - smooth(-0.06, 0.1, v));
  const hold = (s) => ({
    weight: cling,
    target: onCart(t, [0.27, 0.93, 0.2 * s]),
    fingers: [-0.8, -0.5, 0.2 * s],
    palm: [-0.3, -0.9, -0.3 * s],
    curl: 0.8,
    elbow: [0.4, -0.3, s],
  });
  return {
    ...state,
    pose,
    feet,
    hands: { L: [hold(-1)], R: [hold(1)] },
    position: [
      hx + HIPS * Math.sin(tilt),
      hy - HIPS * Math.cos(tilt),
      z0 - 0.03 * lie,
    ],
    tilt: [tilt, 0],
    walls: WALLS,
    floor: slope,
    // The ground only counts once he is on it.
    give: 0.5 * (1 - smooth(0.5, 1.1, v)),
    grip: 1 - smooth(0.02, 0.2, v),
    curl: { L: 0.4, R: 0.5 },
  };
}
/** Unseen, he has rolled over and hauled himself up: he comes on his hands. */
function crawling(t) {
  const state = first.at(CUES.hit);
  const push = track(
    [
      [RISE_START, 0],
      [RISE_START + 1.6, 0.45],
      [RISE_START + 2.4, 0.42],
      [CUES.end, 0.72],
    ],
    t,
  );
  const k = 1 - push;
  const pose = infected(t, {
    phase: 0.3,
    speed: 0,
    hunt: 0.9 * push,
    seed: 3,
    lame: 1,
  });
  const j = pose.joints;
  for (const name of ["hips", "spine", "chest"])
    j[name] = j[name].map((v) => v * (1 - 0.85 * k));
  const twitch = 0.12 * noise(t * 2.6, 60);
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
  j.forearmL[0] = mix(j.forearmL[0], -0.65, k);
  j.forearmR[0] = mix(j.forearmR[0], -1.1, k);
  j.neck = [mix(j.neck[0], -0.25, k), 0.25 * k, 0];
  j.head = [mix(j.head[0], -0.25, k), 0.5 * k, j.head[2] * push];
  j.thighL[0] = -0.12 * k - 0.9 * push;
  j.thighR[0] = 0.1 * k - 1.2 * push;
  j.shinL[0] = 0.35 * k + 1.1 * push;
  j.shinR[0] = 0.2 * k + 1.4 * push;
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
  return {
    ...state,
    pose,
    position: [
      x + 0.62 - 0.35 * push,
      y - 0.3 + 0.12 * k + 0.1 * push,
      z + 0.06,
    ],
    walls: WALLS,
    floor: y,
    tilt: [1.02 * k + 0.12 * push, 0.1 * k],
    grip: 0,
    curl: { L: 0.4, R: 0.5 },
  };
}
function firstRaw(t) {
  if (t < CUES.follower - 1.4) return null;
  if (t < CUES.hit) {
    const state = first.at(t);
    // Just before the blow: the same hands as after it, not yet on the wire.
    const hands = t > CUES.hit - 0.1 ? struck(CUES.hit).hands : undefined;
    return {
      ...state,
      ...(hands && { hands }),
      walls: WALLS,
      floor: state.position[1],
    };
  }
  return t < CUES.reward ? struck(t) : crawling(t);
}
const heavyFirst = weighty(firstRaw, 0.08);
export const firstAt = (t) =>
  // Not across the moment he turns over, out of sight.
  t < CUES.follower - 1.3 || Math.abs(t - CUES.reward) < 0.1
    ? firstRaw(t)
    : heavyFirst(t);
export const firstHead = (t) => {
  const s = firstAt(clamp(t, CUES.follower, CUES.topple + 0.1));
  // Doubled up, his head comes down.
  const low = 0.4 * smooth(CUES.hit, CUES.hit + 0.2, t);
  return [s.position[0] - 0.6 * low, s.position[1] + 1.6 - low, s.position[2]];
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
  stair = 0.28,
  trips = [],
  // How far each one is from the usual sleepwalker: arms, trunk, a wall.
  reach = 1,
  dead = 0,
  stoop = 0,
  tempo = 1,
  wall = 0,
  rail = 0,
  // How little holds him together when he lands on a step.
  loose = 1,
  plunge = 1,
}) {
  return createActor({
    points,
    near: 2.8,
    pace,
    step,
    stair,
    plunge,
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
      const pose = infected(t * tempo, { ...walk, hunt, seed, lame, hang });
      const j = pose.joints;
      // Not everyone holds out both arms; one of them cannot.
      const bad = lame > 0 ? "L" : "R";
      for (const side of ["L", "R"]) {
        const slack = Math.max(1 - reach, side === bad ? dead : 0);
        const sign = side === "L" ? 1 : -1;
        const late = 0.16 * Math.sin(Math.PI * walk.phase - 2.4 + sign);
        const to = [
          [`upperArm${side}`, 0, 0.12 + late],
          [`upperArm${side}`, 2, 0.07 * sign],
          [`forearm${side}`, 0, -0.18],
          [`hand${side}`, 0, 0.25],
        ];
        for (const [name, axis, value] of to)
          j[name][axis] = mix(j[name][axis], value, slack);
      }
      // Each step down is a small fall: it runs up through him, and his arms
      // are the last to hear of it.
      const since = (walk.phase + 0.22) % 1;
      const after = (from) => {
        const w = (since - from + 1) % 1;
        return smooth(0, 0.14, w) * (1 - smooth(0.14, 0.7, w));
      };
      const leap = lunge ? smoother(CUES.lunge, CUES.lunge + 0.9, t) : 0;
      const going =
        loose * smooth(0.08, 0.45, walk.speed) * (1 - smooth(0, 0.3, leap));
      const shock = going * after(0);
      const next = going * after(0.12);
      const last = going * after(0.24);
      const lean = Math.floor(walk.phase + 0.22) % 2 ? 1 : -1;
      j.hips[0] += 0.1 * shock;
      j.hips[2] += 0.07 * lean * shock;
      j.spine[0] += 0.17 * shock;
      j.spine[2] -= 0.1 * lean * next;
      j.chest[1] += 0.12 * lean * next;
      j.neck[0] += 0.26 * next;
      j.head[0] += 0.14 * last;
      j.head[2] += 0.16 * lean * last;
      j.clavicleL[2] += 0.1 * next;
      j.clavicleR[2] -= 0.1 * next;
      for (const side of ["L", "R"]) {
        j[`upperArm${side}`][0] += 0.24 * last - 0.12 * shock;
        j[`forearm${side}`][0] -= 0.22 * last;
      }
      j.spine[0] += stoop;
      j.neck[0] -= 0.6 * stoop;
      j.chest[0] += 0.05 * Math.sin(t * 2.6 * tempo + seed);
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
      let drop = 0.055 * shock;
      for (const at of trips) {
        const s = between(t, at, at + 1.2, 0.4);
        drop += 0.22 * s;
        j.hips[0] += 0.45 * s;
        j.spine[0] += 0.3 * s;
      }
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
        // One goes down leaning on the wall, hand after hand.
        hands: {
          L: [],
          R:
            wall > 0
              ? [
                  {
                    weight: wall * smooth(9.15, 9.36, walk.z),
                    target: [
                      walk.x - 0.36 + 0.12 * Math.sin(Math.PI * walk.phase),
                      walk.y + 1.22 + 0.05 * noise(t * 0.8, seed),
                      9.68,
                    ],
                    fingers: [-0.7, 0.6, 0.2],
                    palm: [0, 0, 1],
                    curl: 0.15,
                    elbow: [0.2, -1, 0.1],
                  },
                ]
              : rail > 0
                ? [
                    {
                      // Dragged along the handrail, a step behind him.
                      weight:
                        rail *
                        smooth(4.75, 4.45, walk.x) *
                        smooth(2.5, 2.8, walk.x),
                      target: [
                        walk.x - 0.12,
                        railAt(walk.x - 0.12, 1) + 0.04,
                        8.67,
                      ],
                      fingers: [-0.85, -0.5, -0.1],
                      palm: [0, -1, 0.1],
                      curl: 0.55,
                      elbow: [0.6, -0.6, 0.3],
                    },
                  ]
                : [],
        },
        curl: {
          L: 0.35 + 0.4 * Math.max(0, noise(t * 2.9, seed + 2)),
          R:
            mix(0.45, 0.2, hunt) + 0.35 * Math.max(0, noise(t * 3.3, seed + 3)),
        },
      };
    },
  });
}
const H = CUES.horde;
const horde = [
  // The one whose hand is seen first: she trails it along the rail.
  follower({
    // Fast, arms loose, always about to fall.
    seed: 21,
    lame: -1,
    reach: 0.35,
    stoop: 0.2,
    tempo: 1.35,
    step: 0.5,
    stair: 0.56,
    loose: 1.2,
    points: above(8.26, 5.18, WALL, 2.2, 9.4),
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
    // Straight at him: the only one with both arms out.
    seed: 34,
    lame: 1,
    lunge: true,
    plunge: 0.45,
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
    // Along the wall, a hand on it, one leg dragging.
    seed: 47,
    lame: -1,
    reach: 0.5,
    wall: 1,
    tempo: 0.75,
    step: 0.4,
    points: above(8.24, 5.55, WALL, 3.0, 9.42),
    pace: [
      [H, 0],
      [H + 2.6, 1.05],
      [CUES.cry + 0.6, 1.75],
      [71.5, 1.95],
      [72.3, 2.2],
      [73.4, 3.5],
      [75.4, 4.85],
      [CUES.end, 5.9],
    ],
    trips: [68.0, 73.2],
    hang: 1.2,
  }),
  follower({
    // Upright, head on one side, an arm that no longer answers.
    seed: 58,
    lame: 1,
    reach: 0.55,
    dead: 1,
    rail: 1,
    loose: 0.7,
    stoop: -0.12,
    tempo: 0.9,
    points: above(7.85, 5.65, RAIL, 3.45, 8.95),
    pace: [
      [H + 1.4, 0],
      [H + 4.2, 0.9],
      [71.6, 1.3],
      [73.6, 2.5],
      [75.4, 3.95],
      [CUES.end, 5.2],
    ],
    hang: 1,
  }),
];
export const hordeAt = (t) =>
  horde.map((actor, i) =>
    t < H - 3.6 + [0, 2.4, 3.6, 5][i]
      ? null
      : { ...weighty(actor.at)(t), walls: WALLS },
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
