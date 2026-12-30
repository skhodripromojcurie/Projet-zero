import { sampleA01 } from "../animations/a01.js";
import {
  clamp,
  mix,
  smooth,
  smoother,
  pulse,
  track,
  noise,
  blinks,
} from "../animations/curves.js";

// Essai « Le réveil par ses yeux ». One continuous take, in seconds. As for
// A01, every value is an absolute function of time: same instant, same image.
export const DURATION = 16;
export const CUES = {
  scream: 5.5,
  blackout: 10.3,
  system: 11.1,
  touch: 13.9,
  end: 14.35,
};

export const CAPTIONS = [
  { start: 3.0, end: 5.1, text: ["Je me réveille chez moi."] },
  { start: 8.2, end: 10.05, text: ["Quelqu’un a crié dehors."] },
];

// A01 body time (0–8) for each second of the take: the same sit-up, held
// before the scream and sped up after it.
const BODY = [
  [0, 0.4],
  [CUES.scream, 0.72],
  [6.75, 2.1],
  [7.6, 3.4],
  [9.4, 5.9],
  [DURATION, 6.6],
];

/** Where he looks. yaw < 0: his right (the window); pitch > 0: up. Radians. */
export function gazeAt(t) {
  const yaw = track(
    [
      [1.9, 0.16],
      [3.0, 0],
      [5.45, 0],
      [5.75, -0.3],
      [6.7, 0.04],
      [7.5, 0.06],
      [8.9, -1.14],
      [10.3, -1.1],
      [10.75, -0.86],
      [11.8, -0.72],
      [DURATION, -0.7],
    ],
    t,
  );
  const pitch = track(
    [
      [2.35, 1.16],
      [3.6, 0.5],
      [5.0, 0.36],
      [5.45, 0.34],
      [5.7, 0.62],
      [6.4, -0.52],
      [7.35, -0.46],
      [8.7, 0.08],
      [10.4, 0.08],
      [11.6, -0.1],
      [DURATION, -0.12],
    ],
    t,
  );
  return { yaw, pitch };
}

export function samplePov(time) {
  const t = clamp(time, 0, DURATION);
  const pose = sampleA01(track(BODY, t), 8, 1);

  // Breath: slow asleep, short after the scream, never quite calm again.
  const panic = clamp(
    smoother(CUES.scream, 6, t) - 0.5 * smoother(7.5, 10, t),
    0,
    1,
  );
  const breath = mix(
    Math.sin((t * 2 * Math.PI) / 4.2),
    Math.sin((t * 2 * Math.PI) / 1.7),
    panic,
  );
  const jolt = pulse(t, CUES.scream, 0.09, 0.5);
  const rise = pulse(t, 5.6, 0.45, 0.75);

  const gaze = gazeAt(t);
  const life = 0.35 + 0.65 * smoother(2, 5, t);
  const shake = life * (1 + 1.6 * panic) + 5 * rise;
  const camera = {
    yaw: gaze.yaw + 0.008 * shake * noise(t * 1.1, 11),
    pitch:
      gaze.pitch +
      0.008 * shake * noise(t * 1.3, 12) +
      (0.006 + 0.012 * panic) * breath +
      0.1 * jolt,
    roll:
      0.012 * shake * noise(t * 0.8, 13) +
      0.12 * (1 - smoother(1.4, 3.2, t)) -
      0.13 * rise +
      track(
        [
          [7.3, 0],
          [8.1, 0.05],
          [9.0, 0],
        ],
        t,
      ),
    lift: 0.006 * breath,
    fov: 80 - 4 * smoother(8.6, 10, t) + 5 * jolt,
  };

  // Eyelids: 1 closed. Heavy at first, then ordinary blinks.
  const opening = track(
    [
      [0.7, 1],
      [1.35, 0.66],
      [1.7, 0.7],
      [2.0, 1],
      [2.2, 1],
      [2.95, 0.12],
      [3.6, 0],
    ],
    t,
  );
  const lids = Math.max(
    opening,
    blinks(t, [5.12, 6.95, 7.95, 10.42, 10.72, 12.35]),
    t >= CUES.end ? 1 : 0,
  );
  const blur = clamp(
    1 -
      0.35 * smoother(0.8, 1.6, t) -
      0.65 * smoother(2.3, 3.9, t) +
      0.5 * jolt,
    0,
    1,
  );

  // Power cut: two flickers, then nothing but the dawn.
  const power =
    t < CUES.blackout - 0.42
      ? 1
      : t < CUES.blackout - 0.34
        ? 0.15
        : t < CUES.blackout - 0.16
          ? 0.9
          : t < CUES.blackout - 0.1
            ? 0.1
            : t < CUES.blackout
              ? 0.75
              : 0;

  // Hands, in the frame of his gaze: metres right, up and forward of the eyes.
  const look = smoother(2.75, 3.75, t) * (1 - smoother(4.95, 5.55, t));
  const turn = smoother(3.95, 4.75, t);
  const reach = smoother(12.55, 13.8, t);
  const grip = smoother(6.1, 6.75, t) * (1 - smoother(7.55, 8.3, t));
  const guard = pulse(t, 5.62, 0.3, 0.75);
  const tremble = (seed) => 0.004 * noise(t * 5, seed);
  const hands = {
    L: [
      {
        weight: look,
        target: [-0.12 + tremble(1), -0.14 + 0.012 * noise(t * 0.7, 21), 0.37],
        fingers: [0.16, 0.94, 0.3],
        palm: mixTurn(turn, 1),
        curl: 0.34 - 0.16 * Math.sin(Math.PI * turn),
        elbow: [-0.55, -0.8, 0],
      },
      {
        weight: guard,
        target: [-0.17, -0.12, 0.4],
        fingers: [0.1, 0.85, 0.5],
        palm: [0.1, -0.5, 0.85],
        curl: 0.22,
        elbow: [-0.7, -0.7, 0],
      },
      {
        weight: grip,
        target: [-0.15 + 2 * tremble(4), -0.25 + tremble(5), 0.42],
        fingers: [0.22, 0.42, 0.9],
        palm: [0.35, -0.85, 0.35],
        curl: 0.5 + 0.12 * noise(t * 3, 31),
        elbow: [-0.8, -0.6, 0],
      },
    ],
    R: [
      {
        weight: look,
        target: [0.13 + tremble(2), -0.15 + 0.012 * noise(t * 0.6, 22), 0.36],
        fingers: [-0.16, 0.94, 0.3],
        palm: mixTurn(turn, -1),
        curl: 0.36 - 0.16 * Math.sin(Math.PI * turn),
        elbow: [0.55, -0.8, 0],
      },
      {
        weight: guard,
        target: [0.19, -0.08, 0.38],
        fingers: [-0.1, 0.85, 0.5],
        palm: [-0.1, -0.5, 0.85],
        curl: 0.2,
        elbow: [0.7, -0.7, 0],
      },
      {
        weight: grip,
        target: [0.16 + 2 * tremble(6), -0.27 + tremble(7), 0.4],
        fingers: [-0.22, 0.42, 0.9],
        palm: [-0.35, -0.85, 0.35],
        curl: 0.55 + 0.12 * noise(t * 3, 32),
        elbow: [0.8, -0.6, 0],
      },
      {
        weight: reach,
        target: [
          0.12 - 0.03 * smoother(13.3, 13.9, t) + tremble(3),
          -0.17,
          0.36 + 0.05 * smoother(13.4, 13.9, t),
        ],
        fingers: [-0.18, 0.62, 0.76],
        palm: [-0.2, -0.72, 0.66],
        curl: 0.3,
        point: smoother(12.8, 13.6, t),
        elbow: [0.6, -0.8, 0],
      },
    ],
  };

  const system = smooth(CUES.system, CUES.system + 0.55, t);
  const flicker =
    t < CUES.system + 0.5 ? 0.7 + 0.3 * Math.sign(Math.sin(t * 90)) : 1;
  return {
    pose,
    camera,
    lids,
    blur,
    power,
    hands,
    system: system * flicker,
    pulse: pulse(t, CUES.touch, 0.3, 0.2),
    // The panel follows his gaze a fraction of a second late.
    anchor: gazeAt(Math.max(t - 0.14, 0)),
  };
}

// Palms towards his face, then the backs of his hands.
function mixTurn(turn, side) {
  const a = Math.PI * turn;
  return [side * Math.sin(a), 0.25 * Math.cos(a), -Math.cos(a)];
}

export function captionAt(t) {
  for (const { start, end, text } of CAPTIONS)
    if (t > start && t < end)
      return {
        text,
        opacity:
          smooth(start, start + 0.35, t) * (1 - smooth(end - 0.35, end, t)),
      };
  return null;
}
