import {
  clamp,
  mix,
  noise,
  pulse,
  smooth,
  smoother,
} from "../animations/curves.js";
import { createActor, infected, lookAt, weighty } from "../actors/acting.js";
import { flow } from "../actors/route.js";
import { createPose } from "../animations/humanoid.js";
import { SHOP } from "../environments/shop-plan.js";
import { CUES as BEFORE } from "../ep4/cues.js";
import { MAN, visitor, WOMAN } from "../ep4/people.js";
import { BLOWS, CUES } from "./cues.js";
import { FLOOR, INNER } from "./props.js";

// Those at the window, what the glass does to them when it goes, and the one
// behind the storeroom who will never get up. Absolute functions of time.
const SILL = SHOP.window.low;
const WALL = SHOP.front;

/* ---- Leaning on the glass --------------------------------------------------- */
// The two of the last episode, on its clock, with the blows of this one.
const shifted = (blows) => blows.map(([at, force]) => [BEFORE.end + at, force]);
const first = visitor({
  ...WOMAN,
  blows: [...WOMAN.blows, ...shifted(BLOWS.filter((_, i) => i % 2 === 0))],
});
const second = visitor({
  ...MAN,
  blows: [...MAN.blows, ...shifted(BLOWS.filter((_, i) => i % 3 === 0))],
});

/**
 * While he packs they push harder, side by side. `z`: where; `hands`: [height,
 * z] of each; `beat`: which blows are his.
 */
function presser({ z, hands, seed, lame, mine, sway = 0.03 }) {
  const blows = BLOWS.filter((_, i) => mine(i));
  return (t) => {
    const pose = infected(t, {
      phase: 0,
      speed: 0,
      hunt: 0.45,
      seed,
      lame,
      hang: 0.5,
    });
    const j = pose.joints;
    const pressed = smooth(CUES.step - 1, CUES.break - 0.2, t);
    const blow = blows.reduce(
      (sum, [at, force]) =>
        sum +
        force *
          (pulse(t, at, 0.03, 0.3) - 0.9 * pulse(t, at - 0.34, 0.26, 0.1)),
      0,
    );
    const x = WALL + 0.5 + 0.03 * pressed + 0.02 * noise(t * 0.9, seed);
    const side = z + sway * noise(t * 0.5, seed + 2);
    j.spine[0] += 0.14 + 0.16 * blow + 0.1 * pressed;
    j.neck[0] += 0.06 + 0.1 * blow;
    j.head[0] -= 0.4;
    lookAt(pose, {
      eye: [x, FLOOR + 1.6, side],
      yaw: -Math.PI / 2,
      target: [-18, FLOOR + 1.45, -3.1],
      weight: 0.7,
      chest: 0.1,
    });
    pose.face.jawOpen = 0.35 + 0.3 * noise(t * 1.7, seed) + 0.25 * pressed;
    const goals = { L: [], R: [] };
    for (const [limb, [y, hz]] of Object.entries(hands)) {
      const out = limb === "L" ? 1 : -1;
      const own = limb === "L" ? blow : blow * 0.8;
      goals[limb].push({
        weight: 1,
        target: [
          WALL + 0.042 + 0.17 * Math.max(0, -own),
          FLOOR + y - 0.08 + 0.03 * noise(t * 0.35, seed + out),
          hz + 0.03 * noise(t * 0.3, seed + 5 + out),
        ],
        fingers: [-0.06, 0.95, -0.2 * out],
        palm: [-1, 0, 0],
        curl: 0.14 + 0.12 * noise(t * 1.8, seed + 3),
        elbow: [0.4, -0.8, 0.5 * out],
      });
    }
    return {
      pose,
      position: [x, FLOOR - 0.05, side],
      yaw: -Math.PI / 2 + 0.06 * lame,
      feet: {
        L: {
          x: x + 0.05,
          y: FLOOR,
          z: side + 0.13,
          yaw: -1.4,
          pitch: 0,
          swing: 0,
        },
        R: {
          x: x + 0.22,
          y: FLOOR,
          z: side - 0.12,
          yaw: -1.75,
          pitch: 0.1,
          swing: 0,
        },
      },
      grip: 1,
      hands: goals,
      curl: { L: 0.35, R: 0.35 },
    };
  };
}
const pressing = {
  woman: presser({
    z: -2.28,
    hands: { L: [1.5, -2.06], R: [1.34, -2.55] },
    seed: 5,
    lame: -1,
    mine: (i) => i % 2 === 0,
  }),
  man: presser({
    z: -3.86,
    hands: { L: [1.58, -3.62], R: [1.3, -4.1] },
    seed: 2,
    lame: 1,
    mine: (i) => i % 3 !== 1,
  }),
  third: presser({
    z: -2.95,
    hands: { L: [1.28, -2.8], R: [1.62, -3.03] },
    seed: 9,
    lame: 1,
    mine: (i) => i % 2 === 1,
  }),
};

/* ---- Through the window ------------------------------------------------------ */
const keyed = (keys) => {
  const columns = keys[0]
    .slice(1)
    .map((_, i) => flow(keys.map((k) => [k[0], k[i + 1]])));
  return (t) => columns.map((read) => read(t));
};
const B = CUES.break;
/**
 * The woman loses the glass she leaned on and goes over the sill. Her feet,
 * how far she has tipped (0 upright, 1.57 flat on her face), her heading.
 */
const falling = keyed([
  // t, x, height, z, tip, yaw
  [B, WALL + 0.45, -0.03, -2.28, 0.1, -Math.PI / 2],
  [B + 0.28, WALL + 0.45, 0.08, -2.28, 0.5, -Math.PI / 2 + 0.05],
  [B + 0.55, WALL + 0.42, 0.5, -2.26, 1.12, -Math.PI / 2 + 0.14],
  [B + 0.8, WALL + 0.12, 0.64, -2.22, 1.58, -Math.PI / 2 + 0.24],
  [B + 1.02, WALL - 0.12, 0.38, -2.18, 1.66, -Math.PI / 2 + 0.3],
  [B + 1.16, WALL - 0.24, 0.18, -2.16, 1.57, -Math.PI / 2 + 0.33],
  [B + 1.32, WALL - 0.28, 0.21, -2.15, 1.54, -Math.PI / 2 + 0.33],
  [B + 1.5, WALL - 0.3, 0.18, -2.15, 1.57, -Math.PI / 2 + 0.33],
  // Her arms find the floor; the chest comes up first.
  [B + 2.3, WALL - 0.32, 0.2, -2.14, 1.5, -Math.PI / 2 + 0.33],
  [B + 3.2, WALL - 0.38, 0.19, -2.1, 1.22, -Math.PI / 2 + 0.36],
  [B + 4.2, WALL - 0.72, 0.02, -2.03, 0.75, -Math.PI / 2 + 0.42],
]);
function falls(t) {
  const [x, y, z, tip, yaw] = falling(t);
  const flat = smooth(B + 0.5, B + 1.1, t);
  const rises = smoother(B + 1.9, B + 4.1, t);
  const wild = smooth(B, B + 0.15, t) * (1 - smooth(B + 1.0, B + 1.5, t));
  const pose = infected(t, {
    phase: 0,
    speed: 0,
    hunt: 0.9,
    seed: 5,
    lame: -1,
    hang: 0.2,
  });
  const j = pose.joints;
  // In the air everything folds; on the floor only what he can still use works.
  const shock = pulse(t, B + 1.13, 0.05, 0.35);
  j.hips[0] = 0;
  j.hips[2] *= 1 - flat;
  j.spine[0] =
    mix(j.spine[0], -0.05 - 0.28 * rises, flat) + 0.45 * wild * (1 - flat);
  j.chest[0] = mix(j.chest[0], -0.06 - 0.3 * rises, flat) + 0.12 * shock;
  j.neck[0] = mix(0.1, -0.3 - 0.35 * rises, flat) + 0.35 * shock;
  j.head[0] = mix(-0.1, -0.25 - 0.25 * rises, flat) + 0.2 * shock;
  j.thighL[0] = -0.5 * wild - 0.25 * rises * Math.max(0, Math.sin(t * 4));
  j.thighR[0] = -0.2 * wild - 0.9 * rises;
  j.shinL[0] = 0.7 * wild + 0.25 * flat * (0.5 + 0.5 * Math.sin(t * 5));
  j.shinR[0] = 0.4 * wild + 1.3 * rises;
  pose.face.jawOpen = 0.55 + 0.3 * shock;
  const dir = [Math.sin(yaw), Math.cos(yaw)];
  const across = [Math.cos(yaw), -Math.sin(yaw)]; // Towards her left.
  const shoulder = [
    x + dir[0] * 1.36 * Math.sin(tip),
    y + 1.36 * Math.cos(tip),
    z + dir[1] * 1.36 * Math.sin(tip),
  ];
  const hand = (s, lead) => {
    // Thrown forward, then flat on the tiles, one after the other.
    const on = smoother(B + 0.55 + lead, B + 0.95 + lead, t);
    const pull =
      0.13 *
      Math.sin(t * 3.1 + (s > 0 ? 0 : 2.4)) *
      smooth(B + 1.7, B + 2.4, t) *
      (1 - rises);
    const reach = mix(0.44, 0.24, smooth(B + 1.5, B + 2.4, t)) + pull;
    return {
      weight: on * (1 - smoother(B + 3.5, B + 4.1, t)),
      target: [
        shoulder[0] + dir[0] * reach + across[0] * s * 0.29,
        FLOOR + 0.055,
        shoulder[2] + dir[1] * reach + across[1] * s * 0.29,
      ],
      fingers: [
        dir[0] + 0.25 * across[0] * s,
        -0.06,
        dir[1] + 0.25 * across[1] * s,
      ],
      palm: [0, -1, 0],
      curl: 0.15 + 0.25 * Math.max(0, pull * 7),
      elbow: [across[0] * s, 0.75, across[1] * s],
    };
  };
  // The sweets are right beside her: that arm goes straight ahead.
  const thrown = {
    weight: smooth(B - 0.1, B + 0.12, t) * (1 - smoother(B + 0.6, B + 0.95, t)),
    target: [
      shoulder[0] + dir[0] * 0.42 - across[0] * 0.02,
      shoulder[1] + FLOOR - 0.06,
      shoulder[2] + dir[1] * 0.42 - across[1] * 0.02,
    ],
    fingers: [dir[0], 0.1, dir[1]],
    palm: [0, -1, 0],
    curl: 0.3,
    elbow: [-0.2 * across[0], -1, -0.2 * across[1]],
  };
  return {
    pose,
    position: [x, FLOOR + y, z],
    yaw,
    tilt: [tip, 0.08 * wild],
    hands: { L: [hand(1, 0.05)], R: [thrown, hand(-1, 0)] },
    curl: { L: 0.3, R: 0.3 },
  };
}

/** A runner: what the series already has, faster and less in control. */
const runner = ({ points, pace, seed, lame, step = 0.74, hunt = 1, look }) =>
  createActor({
    points,
    pace,
    near: FLOOR,
    step,
    width: 0.1,
    splay: 0.16,
    lift: 0.1,
    crouch: 0.06,
    lame,
    lurch: 0.35,
    sway: 0.045,
    play(t, walk) {
      const pose = infected(t, { ...walk, hunt, seed, lame, hang: 0.3 });
      const target = look?.(t);
      if (target)
        lookAt(pose, {
          eye: [walk.x, FLOOR + 1.6, walk.z],
          yaw: walk.yaw,
          target,
          weight: 0.8,
        });
      return { pose, curl: { L: 0.25, R: 0.2 } };
    },
  });
const RUN = B + 4.05;
// From the floor straight into the magazines along the wall, then the door.
const womanRuns = runner({
  points: [
    [WALL - 0.75, -2.02],
    [-16.2, -1.2],
    [-16.75, -0.66],
    [-17.2, -1.02],
    [-18.4, -1.0],
    [INNER.x + 0.42, -1.02],
  ],
  pace: [
    [RUN, 0],
    [CUES.rack - 0.05, 2.3],
    [CUES.rack + 0.35, 2.42],
    [44.0, 3.4],
    [45.8, 4.7],
    [50, 4.75],
  ],
  seed: 5,
  lame: -1,
  look: () => [-19.9, FLOOR + 1.5, -1.0],
});
const hitRack = (state, t) => {
  if (!state) return state;
  // Her shoulder takes it: she bounces and goes on.
  const k = pulse(t, CUES.rack, 0.05, 0.55);
  state.pose.joints.chest[1] += 0.5 * k;
  state.pose.joints.spine[2] += 0.28 * k;
  state.pose.joints.head[2] -= 0.35 * k;
  return state;
};

/** Over the sill with one foot on it: the way anybody would, without grace. */
function climbs(t, { at, z, seed, lame, lead }) {
  const u = (t - at) / lead;
  const K = keyed([
    [0, WALL + 0.45, -0.05, 0.2],
    [0.18, WALL + 0.42, -0.04, 0.62],
    [0.42, WALL + 0.3, 0.16, 0.95],
    [0.62, WALL - 0.08, 0.3, 1.0],
    [0.82, WALL - 0.42, 0.06, 0.75],
    [1, WALL - 0.62, -0.06, 0.25],
  ]);
  const [x, y, bend] = K(clamp(u, 0, 1));
  const pose = infected(t, {
    phase: 0,
    speed: 0,
    hunt: 1,
    seed,
    lame,
    hang: 0.2,
  });
  const j = pose.joints;
  j.hips[0] = 0.45 * bend;
  j.spine[0] = 0.35 * bend + 0.05 * noise(t * 3, seed);
  j.chest[0] = 0.25 * bend;
  j.neck[0] = -0.45 * bend;
  j.head[0] = -0.4 * bend;
  const foot = (from, up, over) => {
    const a = smoother(from, from + 0.2, u);
    const b = smoother(over, over + 0.24, u);
    const lift = 0.14 * Math.sin(Math.PI * a) + 0.2 * Math.sin(Math.PI * b);
    const on = up ? SILL + 0.01 : 0;
    return {
      x: mix(mix(WALL + 0.38, up ? WALL + 0.0 : WALL + 0.3, a), WALL - 0.56, b),
      y:
        FLOOR +
        mix(on * a, 0, b) +
        lift * (up || b > 0 ? 1 : 0.3) +
        (b > 0 && b < 1 ? 0.45 * Math.sin(Math.PI * b) * (up ? 0.2 : 1) : 0),
      yaw: -Math.PI / 2,
      pitch: 0.35 * Math.sin(Math.PI * a) + 0.3 * Math.sin(Math.PI * b),
      swing: a * (1 - b) > 0 ? 0.5 : 0,
    };
  };
  const held = smoother(0.08, 0.22, u) * (1 - smoother(0.66, 0.84, u));
  const grasp = (s) => ({
    weight: held,
    target: [WALL - 0.02, FLOOR + SILL + 0.075, z + s * 0.33],
    fingers: [-0.9, -0.4, 0],
    palm: [0.1, -1, 0],
    curl: 0.35,
    elbow: [0.5, 0.2, s],
  });
  return {
    pose,
    position: [x, FLOOR + y, z],
    yaw: -Math.PI / 2,
    feet: {
      L: { ...foot(0.2, true, 0.66), z: z + 0.11 },
      R: { ...foot(0.1, false, 0.46), z: z - 0.12 },
    },
    grip: 1,
    hands: { L: [grasp(1)], R: [grasp(-1)] },
    curl: { L: 0.3, R: 0.3 },
  };
}
const MAN_IN = { at: 37.9, z: -3.86, seed: 2, lame: 1, lead: 3.1 };
const THIRD_IN = { at: 39.4, z: -3.02, seed: 9, lame: 1, lead: 3.4 };
const manRuns = runner({
  points: [
    [WALL - 0.62, -3.86],
    [-16.2, -3.45],
    [-16.95, -2.2],
    [-17.9, -1.35],
    [INNER.x + 1.05, -1.0],
  ],
  pace: [
    [41.0, 0],
    [42.6, 1.5],
    [44.6, 3.6],
    [46.6, 4.7],
    [60, 4.75],
  ],
  seed: 2,
  lame: 1,
});

/* ---- Later: the door of the storeroom gives ----------------------------------- */
const later = (points, pace, seed, lame) =>
  runner({ points, pace, seed, lame, look: () => [-26, FLOOR + 1.5, -1.6] });
const womanAfter = later(
  [
    (({ position: [x, , z] }) => [x, z])(womanRuns.at(CUES.burst)),
    [-20.15, -1.15],
    [-20.55, -2.3],
    [-22.2, -2.75],
    [-23.5, -2.2],
    [-24.4, -1.66],
    [-25.5, -1.78],
    [-26.75, -1.6],
  ],
  [
    [CUES.burst - 0.1, 0],
    [CUES.burst + 0.5, 0.75],
    [CUES.burst + 1.5, 2.3],
    [CUES.burst + 2.9, 5.4],
    [CUES.closed, 8.1],
  ],
  5,
  -1,
);
const manAfter = later(
  [
    (({ position: [x, , z] }) => [x, z])(manRuns.at(CUES.burst)),
    [-20.1, -1.1],
    [-20.5, -2.25],
    [-22.3, -2.35],
    [-23.3, -1.95],
  ],
  [
    [CUES.burst + 0.15, 0],
    [CUES.burst + 1.1, 1.3],
    [CUES.burst + 3.4, 4.6],
  ],
  2,
  1,
);

const SWAP = 11.25; // He has his back to them.
const switched =
  (...stages) =>
  (t) =>
    stages.find(([until]) => t < until)?.[1](t) ?? null;
const onDoor = (actor, t) => {
  const state = actor.at(t);
  // Both fists on the door that will not open.
  const j = state.pose.joints;
  const beat = pulse(((t % 1.3) + 1.3) % 1.3, 0.2, 0.08, 0.4);
  j.spine[0] += 0.16 * beat;
  return state;
};
export const womanAt = switched(
  [SWAP, (t) => first.at(BEFORE.end + t)],
  [B, weighty(pressing.woman, 0.03)],
  [RUN, falls],
  [
    CUES.latched + 0.2,
    weighty((t) => hitRack(womanRuns.at(Math.max(t, RUN)), t), 0.03),
  ],
  [CUES.burst - 0.1, (t) => onDoor(womanRuns, t)],
  [CUES.closed + 0.2, (t) => womanAfter.at(t)],
);
export const manAt = switched(
  [SWAP, (t) => second.at(BEFORE.end + t)],
  [MAN_IN.at, weighty(pressing.man, 0.03)],
  [MAN_IN.at + MAN_IN.lead, (t) => climbs(t, MAN_IN)],
  [CUES.burst + 0.15, (t) => manRuns.at(t)],
  [CUES.closed + 0.2, (t) => manAfter.at(t)],
);
export const thirdAt = switched(
  [SWAP, () => null],
  [THIRD_IN.at, weighty(pressing.third, 0.03)],
  [
    CUES.latched + 0.2,
    (t) => climbs(Math.min(t, THIRD_IN.at + THIRD_IN.lead * 0.9), THIRD_IN),
  ],
);

/* ---- The one in the passage ---------------------------------------------------- */
export const TRAPPED = { x: -27.02, z: -0.93, yaw: Math.PI / 2 - 0.1 };
/** What he tries to catch: the floor just where Adam's foot was. */
export const SNATCH = [-25.14, -1.3];
export function trappedAt(t) {
  if (t < CUES.push - 0.5) return null;
  const { brake, grab, round } = CUES;
  const seen = smoother(brake + 1.0, brake + 2.1, t);
  const up = 0.5 + 0.5 * seen;
  const weak = 0.5 + 0.5 * noise(t * 0.8, 71);
  const lunge =
    smoother(grab - 0.35, grab, t) * (1 - smoother(grab + 0.35, grab + 1.2, t));
  const pose = createPose();
  const j = pose.joints;
  const pant = Math.sin(t * 2.6 + 0.6 * noise(t, 72));
  // On his belly: only the back, the neck and the arms still answer.
  j.spine[0] = -0.16 - 0.2 * up + 0.05 * weak - 0.06 * lunge;
  j.chest[0] = -0.2 - 0.16 * up + 0.03 * pant - 0.05 * lunge;
  j.spine[1] = 0.1 * noise(t * 0.5, 73);
  j.chest[1] = 0.1 - 0.24 * lunge;
  j.neck[0] = -0.3 - 0.42 * seen + 0.05 * pant;
  j.head[0] = 0.1 * (1 - seen) - 0.66 * seen;
  j.head[2] = -0.3 * (1 - seen) - 0.1 + 0.08 * noise(t * 1.1, 74);
  j.thighL[0] = 0.06;
  j.thighR[0] = -0.05;
  j.shinL[0] = 0.08;
  // His eyes follow him round, and after him.
  const away = smoother(round, round + 1.7, t);
  j.head[1] = mix(0.42, 1.0, away) * seen + 0.05 * noise(t * 1.7, 75);
  j.neck[1] = mix(0.2, 0.5, away) * seen;
  pose.gaze.yaw = 0.25 * away;
  const f = pose.face;
  f.jawOpen = 0.28 + 0.16 * pant + 0.35 * lunge;
  f.eyeBlinkLeft =
    0.3 + 0.7 * pulse(t, 54.9, 0.1, 0.2) + 0.7 * pulse(t, 59.3, 0.1, 0.25);
  f.eyeBlinkRight = f.eyeBlinkLeft;
  f.browInnerUp = 0.4;
  const { x, z, yaw } = TRAPPED;
  // A little forward with each pull; the legs do not follow.
  const pull =
    0.018 * pulse(t, 54.2, 0.4, 0.7) +
    0.022 * pulse(t, 59.0, 0.4, 0.8) +
    0.03 * lunge;
  const floorAt = FLOOR + 0.05;
  const begging =
    smoother(brake + 1.6, brake + 2.7, t) * (1 - smoother(58.5, 59.5, t));
  const tremble = (s) => 0.008 * noise(t * 7, s);
  return {
    pose,
    position: [x + pull, FLOOR + 0.17, z],
    yaw,
    tilt: [1.57, 0],
    hands: {
      // His left arm is on Adam's side: it reaches, drops, then snatches.
      L: [
        {
          weight: 1,
          target: [-25.3, floorAt, -1.17],
          fingers: [0.95, -0.05, -0.3],
          palm: [0, -1, 0],
          curl: 0.3 + 0.3 * weak,
          elbow: [-0.3, 0.6, -1],
        },
        {
          weight: begging,
          target: [
            -25.13 + tremble(81),
            FLOOR + 0.34 + tremble(82),
            -1.26 + tremble(83),
          ],
          fingers: [0.9, 0.3, -0.34],
          palm: [0.1, -0.75, 0.6],
          curl: 0.3 + 0.15 * noise(t * 2, 84),
          elbow: [-0.4, -0.3, -1],
        },
        {
          weight: lunge,
          target: [SNATCH[0] - 0.1, floorAt + 0.02, SNATCH[1]],
          fingers: [0.97, -0.08, -0.2],
          palm: [0, -1, 0],
          curl: 0.25 + 0.8 * smoother(grab - 0.03, grab + 0.12, t),
          elbow: [-0.3, 0.6, -1],
        },
        {
          weight: smoother(grab + 1.3, grab + 2.1, t),
          target: [-25.45, floorAt, -1.3],
          fingers: [0.8, -0.05, -0.6],
          palm: [0, -1, 0],
          curl: 0.5,
          elbow: [-0.3, 0.6, -1],
        },
      ],
      R: [
        {
          weight: 1,
          target: [-25.52, floorAt, -0.66],
          fingers: [0.95, -0.04, 0.3],
          palm: [0, -1, 0],
          curl: 0.35 + 0.35 * weak,
          elbow: [-0.5, 0.7, 0.6],
        },
      ],
    },
    curl: { L: 0.4, R: 0.4 },
  };
}
/** Where his eyes are. */
export const trappedHead = [-25.52, FLOOR + 0.36, -1.02];
