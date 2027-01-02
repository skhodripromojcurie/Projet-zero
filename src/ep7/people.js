import { mix, noise, smoother } from "../animations/curves.js";
import { createPose } from "../animations/humanoid.js";
import { lookAt } from "../actors/acting.js";
import { moved, onStreet, wanderer } from "../ep6/people.js";
import { UPPER } from "../environments/residence-plan.js";
import { CUES as C } from "./cues.js";

// Night: three who drift, and one who does not.
const walks = [
  wanderer({
    points: [
      [-13.2, -24],
      [-12.0, -28],
      [-13.0, -32],
      [-10.6, -36],
      [-9.4, -41],
    ],
    pace: [
      [60, 0],
      [69, 3.6],
      [72, 5.2],
      [73.4, 5.5],
      [80, 9.3],
    ],
    seed: 41,
    lame: 1,
    hunt: 0,
  }),
  wanderer({
    points: [
      [-9.2, -38],
      [-10.4, -34.4],
      [-12.2, -32.4],
      [-14.4, -33.6],
      [-14.8, -37],
    ],
    pace: [
      [60, 0],
      [70, 3.0],
      [75, 5.4],
      [80, 7.2],
    ],
    seed: 88,
    lame: -1,
    hunt: 0,
    hang: 1.2,
  }),
  wanderer({
    points: [
      [-8.0, -19.5],
      [-9.6, -21.5],
      [-11.6, -21.0],
      [-12.8, -17.5],
    ],
    pace: [
      [60, 0],
      [72, 2.1],
      [76, 3.4],
      [80, 3.9],
    ],
    seed: 19,
    lame: 1,
    hunt: 0,
  }),
];
const seen = (t) => t > C.part - 0.4;
export const driftersAt = walks.map(
  (walk) => (t) => (seen(t) ? onStreet(moved(walk.at(t), 8)) : null),
);

export const VARIANT = { x: 0.35, z: -27.35 };
export const variantHead = [VARIANT.x, 1.72, VARIANT.z];
/** Straight, still, and reading the windows one after the other. */
export function variantAt(t) {
  if (!seen(t)) return null;
  const pose = createPose();
  const j = pose.joints;
  for (const [side, s] of [
    ["L", 1],
    ["R", -1],
  ]) {
    j[`upperArm${side}`] = [0.03, 0, s * 0.035];
    j[`forearm${side}`] = [-0.1, 0, 0];
  }
  j.thighL[2] = 0.03;
  j.thighR[2] = -0.03;
  // The head barely tilted: the only thing wrong about it.
  j.neck[2] = 0.05;
  const windows = [
    [-10, 4.3, -17.5],
    [-10, 6.9, -20.5],
    [-10, 6.9, -25.5],
  ];
  const first = smoother(72.9, 73.7, t);
  const second = smoother(74.9, 75.6, t);
  const his = smoother(C.turn, C.turned, t);
  const target = windows[0].map((v, i) =>
    mix(
      mix(mix(v, windows[1][i], first), windows[2][i], second),
      [-10.6, UPPER + 1.55, -30.85][i],
      his,
    ),
  );
  const yaw = -Math.PI / 2 + 0.42;
  lookAt(pose, {
    eye: [VARIANT.x, 1.72, VARIANT.z],
    yaw,
    target,
    weight: 0.98,
    chest: 0.1,
  });
  // Nobody is perfectly still: this one almost.
  j.spine[2] += 0.004 * noise(t * 0.5, 5);
  return {
    pose,
    position: [VARIANT.x, 0, VARIANT.z],
    yaw,
    curl: { L: 0.3, R: 0.34 },
  };
}
