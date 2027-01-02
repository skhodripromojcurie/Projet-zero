import {
  clamp,
  mix,
  noise,
  pulse,
  smooth,
  smoother,
} from "../animations/curves.js";
import { createActor, infected, lookAt, weighty } from "../actors/acting.js";
import { createPose } from "../animations/humanoid.js";
import { KERB, ROAD } from "../environments/residence-plan.js";
import { CUES as C } from "./cues.js";
import { MAN } from "./props.js";

// Those of the street, the one between two cars, and a man who is only dead.
const between = (a, b, c, d, t) => smoother(a, b, t) * (1 - smoother(c, d, t));
const kerb = (x) =>
  KERB *
  (smooth(ROAD.left + 0.06, ROAD.left - 0.16, x) +
    smooth(ROAD.right - 0.06, ROAD.right + 0.16, x));
/** Actors walk on a flat ground: the pavements lift their feet, then them. */
export const onStreet = (state) => {
  if (!state) return state;
  const feet = Object.fromEntries(
    Object.entries(state.feet ?? {}).map(([side, foot]) => [
      side,
      { ...foot, y: foot.y + kerb(foot.x) },
    ]),
  );
  const [x, y, z] = state.position;
  const low = state.feet
    ? Math.min(kerb(state.feet.L.x), kerb(state.feet.R.x))
    : kerb(x);
  return {
    ...state,
    position: [x, y + mix(kerb(x), low, 0.5), z],
    ...(state.feet ? { feet } : {}),
  };
};

/* ---- Far away ---------------------------------------------------------------- */
export const wanderer = ({
  points,
  pace,
  seed,
  lame,
  hang = 1,
  hunt = 0.1,
  act,
}) =>
  createActor({
    points,
    pace,
    step: 0.5,
    width: 0.11,
    splay: 0.2,
    lift: 0.05,
    crouch: 0.05,
    lame,
    lurch: 0.55,
    sway: 0.04,
    play(t, walk) {
      const pose = infected(t, { ...walk, hunt, seed, lame, hang });
      act?.(t, pose, walk);
      return { pose, curl: { L: 0.45, R: 0.35 } };
    },
  });
// Out of the side street, a few steps, nothing, then away from him.
/** The same walk, `dx` further: the plan of the stairwell starts at x = 2.6. */
export const moved = (state, dx) => ({
  ...state,
  position: [state.position[0] + dx, ...state.position.slice(1)],
  feet: {
    L: { ...state.feet.L, x: state.feet.L.x + dx },
    R: { ...state.feet.R, x: state.feet.R.x + dx },
  },
});
const cornerWalk = wanderer({
  points: [
    [-2.8, -27.4],
    [-5.8, -26.9],
    [-7.7, -26.4],
    [-8.4, -27.6],
    [-9.2, -31],
    [-8.6, -37],
    [-6.8, -45],
  ],
  pace: [
    [8, 0],
    [C.corner, 3.2],
    [C.stops, 4.9],
    [C.leaves, 5.05],
    [C.leaves + 2, 6.1],
    [24, 9.4],
    [36, 15],
    [52, 21],
    [80, 21.4],
  ],
  seed: 131,
  lame: 1,
  act(t, pose, walk) {
    const listens = between(C.stops - 0.1, C.stops + 0.6, 15.9, 16.8, t);
    if (!listens) return;
    lookAt(pose, {
      eye: [walk.x + 8, 1.6, walk.z],
      yaw: walk.yaw,
      target: [mix(-9, -6.5, smooth(14.4, 15.4, t)), 1.3, -12],
      weight: listens,
      chest: 0.3,
    });
  },
});
export const cornerAt = (t) =>
  t > 8 && t < 56 ? onStreet(moved(cornerWalk.at(t), 8)) : null;

const farWalk = wanderer({
  points: [
    [-4.4, -47],
    [-3.2, -43],
    [-4.6, -40],
    [-6.2, -42],
    [-5.4, -47],
    [-2.4, -50],
  ],
  pace: [
    [0, 0.2],
    [14, 3.2],
    [26, 6.4],
    [40, 9.5],
    [56, 14],
    [80, 16],
  ],
  seed: 77,
  lame: -1,
});
export const farAt = (t) => (t < 56 ? onStreet(farWalk.at(t)) : null);

/* ---- The one he did not see ---------------------------------------------------- */
// What he goes for, in metres from the ground of the street.
const PREY = (t) => {
  const k = smoother(22.2, 23.4, t);
  return [mix(-8.45, -6.9, k), 1.5, mix(-12.9, -10.7, k)];
};
const hunter = createActor({
  points: [
    [-4.9, -17.5],
    [-6.5, -17.35],
    [-7.8, -16.6],
    [-8.25, -14.6],
    [-7.95, -13.0],
    [-7.85, -11.9],
    [-7.5, -11.15],
    [-7.3, -10.8],
  ],
  pace: [
    [C.surge - 0.3, 0.5],
    [C.surge + 0.25, 1.5],
    [C.surge + 0.9, 3.4],
    [C.surge + 1.5, 4.55],
    [C.seize, 5.38],
    [C.shove - 0.1, 5.62],
    // Pushed back, one step and one he did not want.
    [C.shove + 0.2, 5.3],
    [C.shove + 0.55, 4.72],
    [C.shove + 0.85, 4.6],
    [C.shove + 1.15, 4.75],
    [C.bump - 0.35, 6.5],
    [C.bump, 7.18],
    [C.bump + 0.2, 7.24],
    [C.first + 0.06, 7.3],
    // Hit on the shoulder: thrown aside, not stopped.
    [C.first + 0.4, 6.95],
    [C.first + 0.85, 6.85],
    [26.4, 7.35],
    [27.0, 8.2],
    [C.second, 8.5],
    [90, 8.9],
  ],
  step: 0.52,
  width: 0.12,
  splay: 0.2,
  lift: 0.07,
  crouch: 0.05,
  facing(t, here) {
    // At the bonnet he faces what he wants, whatever is in the way.
    const w = smoother(C.seize - 0.5, C.seize, t);
    const [x, , z] = PREY(t);
    const to = Math.atan2(x - here.x, z - here.z);
    return (
      here.yaw +
      Math.atan2(Math.sin(to - here.yaw), Math.cos(to - here.yaw)) * w
    );
  },
  play(t, walk) {
    const pose = infected(t, {
      ...walk,
      hunt: 1,
      seed: 141,
      lame: 1,
      hang: 0.5,
    });
    const j = pose.joints;
    const low = 1 - smoother(C.surge - 0.3, C.surge + 0.35, t);
    j.hips[0] += 0.5 * low;
    j.spine[0] += 0.4 * low;
    j.thighL[0] -= 0.9 * low;
    j.thighR[0] -= 0.8 * low;
    j.shinL[0] += 1.3 * low;
    j.shinR[0] += 1.2 * low;
    lookAt(pose, {
      eye: [walk.x, 1.68, walk.z],
      yaw: walk.yaw,
      target: PREY(t),
      weight: 0.9,
      chest: 0.12,
    });
    j.head[2] *= 0.35;
    // Held off by the bar across its chest, then sent back.
    const hit = pulse(t, C.shove - 0.02, 0.12, 0.45);
    const sent = pulse(t, C.shove + 0.12, 0.26, 0.7);
    const late = pulse(t, C.shove + 0.32, 0.26, 0.7);
    j.chest[0] -= 0.2 * hit + 0.2 * sent;
    j.spine[0] += 0.18 * hit - 0.4 * sent;
    j.hips[0] += 0.28 * late - 0.12 * sent;
    j.neck[0] += 0.45 * hit - 0.3 * sent + 0.4 * late;
    j.upperArmL[2] += 0.7 * sent;
    j.upperArmR[2] -= 0.55 * sent + 0.4 * late;
    // Folded over the bonnet, both arms after him.
    const bent =
      smoother(C.bump - 0.1, C.bump + 0.25, t) *
      (1 - smoother(C.first + 0.05, C.first + 0.5, t));
    const thud = pulse(t, C.bump, 0.07, 0.35);
    j.hips[0] += 0.42 * bent;
    j.spine[0] += 0.2 * bent + 0.14 * thud;
    j.neck[0] -= 0.4 * bent - 0.3 * thud;
    j.head[0] -= 0.22 * bent;
    // The first blow: a shoulder that gives, a body that turns with it.
    const blow = pulse(t, C.first, 0.08, 0.55);
    const reel = pulse(t, C.first + 0.14, 0.24, 0.8);
    j.clavicleL[2] -= 0.3 * blow;
    j.chest[1] -= 0.5 * blow + 0.25 * reel;
    j.chest[2] -= 0.28 * blow;
    j.spine[2] -= 0.3 * reel;
    j.hips[2] += 0.16 * reel;
    j.neck[2] += 0.35 * blow - 0.2 * reel;
    j.upperArmL[0] += 0.9 * reel;
    // The second one: the head leaves first.
    const last = smooth(C.second, C.second + 0.09, t);
    j.neck[2] += 0.55 * last;
    j.head[2] += 0.5 * last;
    j.head[1] -= 0.5 * last;
    pose.face.jawOpen = clamp(pose.face.jawOpen + 0.35 * low + 0.3 * hit, 0, 1);
    pose.face.eyeWideLeft = 0.5;
    const reach = between(
      C.seize - 0.45,
      C.seize,
      C.shove + 0.05,
      C.shove + 0.3,
      t,
    );
    const over = between(
      C.bump - 0.3,
      C.bump + 0.15,
      C.first + 0.02,
      C.first + 0.2,
      t,
    );
    const again = between(26.5, 27.05, C.second, C.second + 0.12, t);
    const [px, , pz] = PREY(t);
    const d = Math.hypot(px - walk.x, pz - walk.z) || 1;
    const [fx, fz] = [(px - walk.x) / d, (pz - walk.z) / d];
    const ahead = (far, y, side) => [
      walk.x + fx * far + fz * side,
      y,
      walk.z + fz * far - fx * side,
    ];
    return {
      pose,
      position: [
        walk.x,
        -0.05 - 0.45 * low - 0.06 * late - 0.05 * bent,
        walk.z,
      ],
      hands: {
        // Both on his jacket, over the bar.
        L: [
          {
            weight: 0.95 * reach,
            target: ahead(0.68, 1.4 + 0.03 * noise(t * 5, 150), 0.14),
            fingers: [fx, 0.1, fz],
            palm: [0, -0.9, 0.1],
            curl: mix(0.1, 0.9, smooth(C.seize - 0.05, C.seize + 0.15, t)),
            elbow: [fz, -0.5, -fx],
          },
          {
            weight: 0.9 * (over + again),
            target: ahead(
              0.72 + 0.05 * noise(t * 3.1, 151),
              1.3 + 0.06 * noise(t * 2.6, 152),
              0.2,
            ),
            fingers: [fx, 0.15, fz],
            palm: [0, -0.95, 0.1],
            curl: 0.3 + 0.35 * noise(t * 3.3, 153),
            elbow: [fz, -0.4, -fx],
          },
        ],
        R: [
          {
            weight:
              0.95 *
              between(
                C.seize - 0.3,
                C.seize + 0.12,
                C.shove,
                C.shove + 0.25,
                t,
              ),
            target: ahead(0.64, 1.27 + 0.03 * noise(t * 4.4, 154), -0.17),
            fingers: [fx, 0.05, fz],
            palm: [0, -0.9, 0.1],
            curl: 0.85,
            elbow: [-fz, -0.5, fx],
          },
          {
            weight: 0.9 * (over + 0.7 * again),
            target: ahead(
              0.6 + 0.06 * noise(t * 2.7, 155),
              1.14 + 0.05 * noise(t * 3, 156),
              -0.16,
            ),
            fingers: [fx, 0.0, fz],
            palm: [0, -0.95, 0.1],
            curl: 0.25 + 0.35 * noise(t * 2.9, 157),
            elbow: [-fz, -0.4, fx],
          },
        ],
      },
      curl: { L: 0.3, R: 0.3 },
    };
  },
});

/** Hit on the side of the head: the knees go, then all of it, sideways. */
function fallen(t) {
  const from = C.second + 0.05;
  const state = onStreet(hunter.at(Math.min(t, from)));
  if (t <= from) return state;
  const knees = smooth(from, from + 0.4, t);
  const f = smooth(from + 0.1, C.down, t) ** 1.35;
  const { pose } = state;
  const j = pose.joints;
  for (const name of ["hips", "spine", "chest", "neck", "head"])
    j[name] = j[name].map((v, i) => mix(v, [0.12, 0.1, 0.06][i], f));
  const bend = knees * (1 - 0.45 * f);
  j.thighL = [mix(j.thighL[0], -0.75, bend), 0, 0.05];
  j.thighR = [mix(j.thighR[0], -0.35, bend), 0, -0.05];
  j.shinL = [mix(j.shinL[0], 1.35, bend), 0, 0];
  j.shinR = [mix(j.shinR[0], 0.9, bend), 0, 0];
  j.footL[0] = j.footR[0] = 0.5 * f;
  j.upperArmL = [mix(j.upperArmL[0], -0.75, f), 0, mix(j.upperArmL[2], 0.1, f)];
  j.upperArmR = [mix(j.upperArmR[0], -1.5, f), 0, mix(j.upperArmR[2], 0.15, f)];
  j.forearmL = [mix(j.forearmL[0], -0.55, f), 0, 0];
  j.forearmR = [mix(j.forearmR[0], -0.5, f), 0, 0];
  pose.face.jawOpen = mix(pose.face.jawOpen, 0.25, f);
  pose.face.eyeBlinkLeft = pose.face.eyeBlinkRight = 0.5 * f;
  const [x, y, z] = state.position;
  const jolt = pulse(t, C.down - 0.02, 0.05, 0.25);
  const ground = kerb(x - 0.4);
  return {
    ...state,
    pose,
    position: [
      mix(x, x - 0.1, f),
      mix(y - 0.34 * knees * (1 - f), ground + 0.2, f) + 0.025 * jolt,
      mix(z, z + 0.05, f),
    ],
    tilt: [0.12 * f, 1.5 * f],
    grip: 1 - smooth(0, 0.3, f),
    hands: {
      L: state.hands.L.map((g) => ({ ...g, weight: g.weight * (1 - knees) })),
      R: state.hands.R.map((g) => ({ ...g, weight: g.weight * (1 - knees) })),
    },
    curl: { L: 0.45, R: 0.5 },
    walls:
      f > 0.6
        ? [[[0, 1, 0], mix(ground - 0.3, ground, smooth(0.6, 0.95, f))]]
        : undefined,
  };
}
const heavy = weighty((t) => fallen(t), 0.03);
export const hunterAt = (t) =>
  t < C.surge - 0.6 ? null : t > C.down + 1 ? fallen(C.down + 1) : heavy(t);
export function hunterHead(t) {
  const s = hunterAt(clamp(t, C.surge, C.second));
  const low = 1 - smoother(C.surge - 0.3, C.surge + 0.35, t);
  return [s.position[0], 1.62 - 0.5 * low, s.position[2]];
}

/* ---- The man by the door ---------------------------------------------------------- */
// Sitting against the wall as if he had waited for somebody. Nothing moves.
export const DEAD_MAN = (() => {
  const pose = createPose();
  const j = pose.joints;
  j.hips[0] = -0.28;
  j.spine = [0.16, 0, 0.05];
  j.chest = [0.14, 0.04, 0.06];
  j.neck = [0.42, 0.12, 0.14];
  j.head = [0.36, 0.1, 0.16];
  j.thighL = [-1.27, 0.0, 0.12];
  j.thighR = [-1.22, 0.0, -0.1];
  j.shinL = [0.08, 0, 0];
  j.shinR = [0.34, 0, 0];
  j.footL = [0.25, 0.2, 0.1];
  j.footR = [0.25, -0.2, -0.1];
  j.upperArmL = [-0.12, 0, 0.16];
  j.upperArmR = [0.1, 0, -0.34];
  j.forearmL = [-0.95, 0, 0];
  j.forearmR = [-0.38, 0, 0];
  pose.face.eyeBlinkLeft = pose.face.eyeBlinkRight = 1;
  pose.face.jawOpen = 0.12;
  return {
    pose,
    position: [MAN.x, KERB + MAN.hip - 0.95, MAN.z],
    yaw: Math.PI / 2,
    curl: { L: 0.35, R: 0.5 },
    hands: {
      // His left one lies open by the keys, the other in his lap.
      L: [
        {
          weight: 1,
          target: [MAN.x + 0.3, KERB + 0.055, MAN.z - 0.42],
          fingers: [0.95, -0.1, -0.2],
          palm: [0, 1, 0],
          curl: 0.55,
          elbow: [-0.5, 0.3, -0.7],
        },
      ],
      R: [
        {
          weight: 1,
          target: [MAN.x + 0.34, KERB + 0.33, MAN.z + 0.08],
          fingers: [0.9, -0.2, -0.3],
          palm: [0, -1, 0],
          curl: 0.4,
          elbow: [-0.3, -0.2, 0.9],
        },
      ],
    },
  };
})();
