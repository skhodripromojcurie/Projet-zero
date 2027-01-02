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
      [-12.4, -33.4],
      [-12.3, -30],
      [-12.6, -27],
      [-13.4, -22],
    ],
    pace: [
      [60, 0],
      [70, 1.6],
      [72, 3.1],
      [74, 5.0],
      [80, 9.4],
    ],
    seed: 41,
    lame: 1,
    hunt: 0,
  }),
  wanderer({
    points: [
      [-10.9, -29.4],
      [-10.2, -26.6],
      [-10.3, -24],
      [-11.4, -20],
    ],
    pace: [
      [60, 0],
      [70, 1.5],
      [73, 3.2],
      [76, 4.5],
      [80, 7],
    ],
    seed: 88,
    lame: -1,
    hunt: 0,
    hang: 1.2,
  }),
  // Further down the side street, hardly more than a shape.
  wanderer({
    points: [
      [-1.6, -28.3],
      [-3.6, -28.7],
      [-5.2, -27.9],
      [-7, -28.6],
    ],
    pace: [
      [60, 0],
      [70, 0.9],
      [75, 2.3],
      [80, 3.5],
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
