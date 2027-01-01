import { mix, noise, pulse, smooth, smoother } from "../animations/curves.js";
import { createActor, infected, lookAt, weighty } from "../actors/acting.js";
import { SHOP } from "../environments/shop-plan.js";
import { CUES as BEFORE } from "../ep3/cues.js";
import { workerAt } from "../ep3/people.js";
import { CUES } from "./cues.js";
import { FLOOR } from "./props.js";

/** The one under the shelf: exactly as the last episode left him. */
const LAST_SEEN = workerAt(BEFORE.end);
// His hand lies flat on the floor, and no longer in it.
export const DEAD = {
  ...LAST_SEEN,
  hands: {
    ...LAST_SEEN.hands,
    L: [
      {
        weight: 1,
        target: [-20.66, FLOOR + 0.058, -1.324],
        fingers: [1, -0.07, -0.06],
        palm: [-0.06, -1, 0],
        curl: 0.03,
        elbow: [0, 1, 0.3],
      },
    ],
  },
};
const PANE = SHOP.front + 0.012; // The outer face of the window.

/**
 * Somebody who walks up to the window and leans on it. `hands`: for each hand,
 * when it meets the glass and where (height, z); `face`: when his face follows.
 */
export function visitor({
  points,
  pace,
  seed,
  lame,
  hang,
  hands,
  face,
  near,
  blows,
}) {
  return createActor({
    points,
    pace,
    near: FLOOR,
    step: 0.46,
    width: 0.11,
    splay: 0.2,
    lift: 0.05,
    crouch: 0.05,
    lame,
    lurch: 0.5,
    sway: 0.03,
    facing: (t, here) =>
      mix(here.yaw, -Math.PI / 2 + 0.08 * lame, smooth(74.8, 75.7, t)),
    play(t, walk) {
      const pose = infected(t, { ...walk, hunt: 0.28, seed, lame, hang });
      const j = pose.joints;
      const close = smoother(face, face + 0.55, t);
      const eye = [walk.x, FLOOR + 1.6, walk.z];
      lookAt(pose, {
        eye,
        yaw: walk.yaw,
        target: [-19.6, FLOOR + 1.45 + 0.05 * noise(t * 1.3, seed), -1.3],
        weight: mix(0.35, 0.8, close),
        chest: 0.12,
      });
      const blow = blows.reduce(
        (sum, [at, force]) =>
          sum +
          force *
            (pulse(t, at, 0.03, 0.3) - 0.9 * pulse(t, at - 0.34, 0.26, 0.1)),
        0,
      );
      // Forehead first: the trunk leans, the neck gives the rest.
      j.spine[0] += 0.12 * close * near + 0.16 * blow;
      j.neck[0] += 0.1 * close * near + 0.1 * blow;
      // Chin up: the face comes to the glass, not the top of the skull.
      j.neck[0] -= 0.2 * close;
      j.head[0] -= 0.34 * close;
      pose.face.jawOpen = mix(
        pose.face.jawOpen,
        0.32 +
          0.3 * smooth(face + 0.4, face + 1.2, t) +
          0.08 * noise(t * 3, seed),
        close,
      );
      const goals = { L: [], R: [] };
      for (const [side, { at, y, z }] of Object.entries(hands)) {
        const out = side === "L" ? 1 : -1;
        const on = smoother(at - 0.42, at, t);
        // The palm sticks, then slides down a little.
        const slide = 0.05 * smooth(at + 0.1, at + 2.4, t);
        const away = 0.24 * (1 - on) + 0.16 * Math.max(0, -blow);
        goals[side].push({
          weight: on,
          target: [PANE + 0.03 + away, FLOOR + y - 0.08 - slide, z],
          fingers: [-0.06, 0.96, -0.14 * out],
          palm: [-1, 0, 0],
          curl: 0.12 + 0.1 * noise(t * 2, seed + 3) + 0.5 * (1 - on),
          elbow: [0.4, -0.8, 0.5 * out],
        });
      }
      return { pose, hands: goals, curl: { L: 0.4, R: 0.35 } };
    },
  });
}

export const WOMAN = {
  points: [
    [-13.1, -5.6],
    [-13.5, -4.1],
    [-14.05, -3.15],
    [-14.38, -2.86],
  ],
  pace: [
    [68, 0],
    [72.2, 1.35],
    [74.6, 2.8],
    [75.5, 3.55],
    [90, 3.6],
  ],
  seed: 5,
  lame: -1,
  hang: 0.5,
  near: 1,
  face: CUES.face,
  // Seen from inside: the hand on his right comes first.
  hands: {
    L: { at: CUES.palm, y: 1.5, z: -2.58 },
    R: { at: CUES.shock - 0.02, y: 1.36, z: -3.13 },
  },
  blows: [
    [CUES.shock, 0.6],
    [CUES.last, 0.9],
  ],
};
export const MAN = {
  points: [
    [-12.9, -7.4],
    [-13.4, -5.3],
    [-14.0, -4.2],
    [-14.4, -3.6],
  ],
  pace: [
    [69, 0],
    [73.2, 1.9],
    [75.4, 3.3],
    [76.2, 3.95],
    [90, 4.0],
  ],
  seed: 2,
  lame: 1,
  hang: 0.9,
  near: 0.6,
  face: CUES.face + 0.5,
  hands: {
    L: { at: CUES.other, y: 1.6, z: -3.34 },
    R: { at: CUES.last - 0.1, y: 1.3, z: -3.86 },
  },
  blows: [[CUES.last, 1]],
};
const woman = visitor(WOMAN);
const man = visitor(MAN);
const seen = (at) => {
  const heavy = weighty(at, 0.03);
  return (t) => (t < 69.4 ? null : heavy(t));
};
export const womanAt = seen((t) => woman.at(t));
export const manAt = seen((t) => man.at(t));
