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
import { groundAt } from "../environments/stairs-plan.js";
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
const HOME = CUES.flee + 0.5;
const home = createActor({
  points: [
    [2.28, 8.88],
    [1.7, 9.0],
    [1.15, 9.22],
    [1.1, 9.7],
    [1.02, 10.35],
  ],
  pace: [
    [HOME, 0],
    [CUES.safe - 0.05, 0.42],
    [51.4, 0.44],
    [52.9, 1.22],
    [53.6, 1.4],
    [54.8, 2.15],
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
  if (call > 0 && child) {
    const [cx, cy, cz] = child.position;
    hands.L.push({
      weight: call,
      target: [
        Math.min(cx - 0.06, 2.86),
        Math.max(cy + 0.86, 0.6),
        mix(8.4, cz, 0.6),
      ],
      fingers: [0.9, -0.3, -0.2],
      palm: [-0.2, 0.3, -0.8],
      curl: 0.2 + 0.25 * smooth(CUES.safe - 0.3, CUES.safe, t),
      elbow: [0, -0.8, -0.6],
    });
    j.hips[0] += 0.32 * call;
    j.spine[0] += 0.28 * call;
    j.chest[0] += 0.12 * call;
  }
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
const kneelAt = (t) => between(t, CUES.safe + 0.1, 51.4, 0.55);
export function neighbourAt(t) {
  if (t > 55.9) return null;
  const state = (t < HOME ? door : home).at(t);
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
    [CUES.child + 4.4, 4.95],
    // Up a step backwards, then another.
    [CUES.stare + 0.5, 5.02],
    [CUES.stare + 1.3, 5.2],
    [CUES.stare + 2.9, 5.26],
    [CUES.hunt - 0.2, 5.42],
    [CUES.flee, 5.5],
    [CUES.flee + 1.05, 6.45],
    [CUES.safe, 7.0],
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
    [1.3, 9.5],
    [0.8, 9.75],
    [0.67, 10.2],
  ],
  pace: [
    [50.6, 0],
    [51.6, 1.05],
    [52.6, 2.15],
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
    // His knees give; it goes up to his shoulders.
    j.hips[2] += 0.016 * frozen * Math.sin(t * 41);
    j.spine[2] -= 0.02 * frozen * Math.sin(t * 41 + 0.7);
    j.hips[0] += 0.02 * frozen * Math.sin(t * 53);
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
  // One hand clings to a bar of the rail, and will not hold still.
  const hands = { L: [], R: [] };
  const cling = between(t, CUES.child + 3.6, CUES.flee + 0.15, 0.4);
  if (cling > 0)
    hands.L.push({
      weight: cling,
      target: [3.33, walk.y + 0.76 + 0.006 * noise(t * 9, 33), 8.5],
      fingers: [0.5, 0.35, 0.75],
      palm: [0.75, 0, -0.5],
      curl: 0.75 + 0.22 * noise(t * 3.1, 34),
      elbow: [-0.5, -0.8, 0],
    });
  return { pose, hands, curl: { L: 0.6, R: 0.6 + 0.2 * noise(t * 2.7, 35) } };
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

/** Pushed back by the trolley, bent over it, then face down on the steps. */
const BACK = 0.57; // Metres down the stairs before it slips by.
const LOW = 1.08; // How deep he folds over the basket.
function fallen(t) {
  const state = first.at(Math.min(t, CUES.hit));
  const u = t - CUES.hit;
  const v = t - CUES.topple;
  // Carried by the basket for as long as it is in front of him.
  const pushed = (at) =>
    clamp(bumperAt(at)[0] + 0.15 - state.position[0], 0, BACK);
  const carry = mix(pushed(Math.min(t, CUES.topple)), BACK, smooth(0, 0.3, v));
  const f = smooth(-0.04, 0.55, v) ** 1.4;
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
  // The blow first throws his chest back and his head after it…
  const struck = pulse(u, 0.07, 0.07, 0.22);
  j.spine[0] -= 0.55 * struck;
  j.chest[0] -= 0.35 * struck;
  j.neck[0] +=
    0.3 * pulse(u, 0.05, 0.05, 0.12) - 0.45 * pulse(u, 0.17, 0.08, 0.2);
  // …then he doubles up over the basket, and hangs on to it.
  const bent = smooth(0.16, 0.42, u) * (1 - smooth(0, 0.3, v));
  j.hips[0] += 0.3 * bent;
  j.spine[0] += 0.42 * bent * LOW;
  j.chest[0] += 0.25 * bent * LOW;
  j.head[2] += 0.25 * bent * Math.sin(u * 13);
  // It slips away under his right arm: he turns with it, and has nothing left.
  const lost = pulse(v, 0.12, 0.14, 0.4);
  j.hips[1] -= 0.4 * lost;
  j.chest[1] -= 0.3 * lost;
  j.spine[2] += 0.12 * lost;
  const fold = pulse(v, 0.24, 0.24, 0.4);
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
  const impact = pulse(v, 0.55, 0.04, 0.3);
  // Two steps back that he never decided, dragged more than walked.
  const grip = 1 - smooth(-0.02, 0.14, v);
  const feet = {};
  for (const [side, at] of [
    ["R", 0.08],
    ["L", 0.3],
  ]) {
    const foot = state.feet[side];
    const w = smooth(at, at + 0.26, u);
    const fx = foot.x + (BACK - 0.06) * w;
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
  // Both hands on the wire, one each side.
  const cling = smooth(0.1, 0.24, u) * (1 - smooth(-0.1, 0.1, v));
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
      x + carry + 0.05 * f - 0.35 * push,
      y -
        0.625 * carry -
        0.06 * bent +
        0.056 * f +
        0.12 * lie +
        0.03 * impact +
        0.1 * push +
        0.1 * fold,
      z + 0.05 * f,
    ],
    tilt: [1.02 * lie + 0.12 * push, 0.1 * lie],
    grip,
    curl: { L: 0.4, R: 0.5 },
  };
}
export function firstAt(t) {
  if (t < CUES.follower - 1.4) return null;
  return t < CUES.hit ? first.at(t) : fallen(t);
}
export const firstHead = (t) => {
  const s = firstAt(clamp(t, CUES.follower, CUES.topple + 0.1));
  // Doubled up, his head comes down.
  const low = 0.35 * smooth(CUES.hit + 0.15, CUES.hit + 0.45, t);
  return [s.position[0], s.position[1] + 1.6 - low, s.position[2]];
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
  // How far each one is from the usual sleepwalker: arms, trunk, a wall.
  reach = 1,
  dead = 0,
  stoop = 0,
  tempo = 1,
  wall = 0,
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
    step: 0.56,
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
    // Straight at him: the only one with both arms out.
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
    // Along the wall, a hand on it, one leg dragging.
    seed: 47,
    lame: -1,
    reach: 0.5,
    wall: 1,
    tempo: 0.75,
    step: 0.4,
    points: above(8.3, 5.55, WALL, 3.0, 9.42),
    pace: [
      [H, 0],
      [H + 2.6, 1.05],
      [CUES.cry + 0.6, 1.4],
      [71.6, 1.6],
      [72.4, 1.95],
      [73.5, 3.45],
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
    stoop: -0.12,
    tempo: 0.9,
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
