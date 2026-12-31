import { sampleA01 } from "../animations/a01.js";
import { RUN, limper, runner } from "./passerby.js";
import { createWalker, mixTurn, timeWords } from "./take.js";
export { STRIDE } from "./take.js";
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

// Épisode 1 « 06 h 42 », entirely through Adam's eyes: one continuous take, in
// seconds. As for A01, every value is an absolute function of time.
export const DURATION = 80;
export const CUES = {
  scream: 5.5,
  blackout: 10.3,
  system: 11.1,
  touch: 13.9,
  profile: 16.5,
  shut: 20.35,
  rise: 24.1,
  runner: 35.6,
  walker: 41,
  stare: 46.9,
  dark: 48.2,
  relit: 48.95,
  recoil: 49.65,
  quest: 51.2,
  knock: 58.6,
  push: 62.8,
  knock2: 65.7,
  shadow: 68.9,
  handle: 74.4,
  end: 77.4,
};

// The nine shots of the storyboard, as passages of the same take.
export const SHOTS = [
  { id: "A01", title: "Le réveil", start: 0 },
  { id: "A02", title: "L’interface", start: 11.1 },
  { id: "A03", title: "La fenêtre", start: 24.1 },
  { id: "A04", title: "La rue", start: 32 },
  { id: "A05", title: "La silhouette", start: 41 },
  { id: "A06", title: "L’alerte", start: 50 },
  { id: "A07", title: "La porte", start: 58.6 },
  { id: "A08", title: "Le doute", start: 67.5 },
  { id: "A09", title: "La poignée", start: 74.4 },
];
export const shotAt = (t) => SHOTS.findLast(({ start }) => t >= start);

// `voice` is the recording, `said` the seconds it takes: words follow it.
export const CAPTIONS = [
  {
    start: 3.1,
    end: 5.1,
    voice: "pensee-1",
    said: 1.18,
    text: ["Je me réveille", "chez moi."],
  },
  {
    start: 8.05,
    end: 10.15,
    voice: "pensee-2",
    said: 1.27,
    text: ["Quelqu’un a crié", "dehors."],
  },
  {
    start: 17.6,
    end: 20.0,
    voice: "pensee-3",
    said: 1.63,
    text: ["J’ai trop joué", "hier soir."],
  },
  {
    start: 21.9,
    end: 23.8,
    voice: "pensee-4",
    said: 1.15,
    text: ["Même", "les yeux fermés."],
  },
  {
    start: 33.2,
    end: 35.5,
    voice: "pensee-5",
    said: 1.45,
    text: ["Toute la rue", "est dans le noir."],
  },
  {
    start: 44.7,
    end: 46.4,
    voice: "pensee-6",
    said: 0.69,
    text: ["Il est blessé ?"],
  },
  {
    start: 54.9,
    end: 56.8,
    voice: "pensee-7",
    said: 1.05,
    text: ["Soixante-douze", "heures…"],
  },
  {
    start: 56.9,
    end: 58.4,
    voice: "pensee-8",
    said: 0.51,
    text: ["De quoi ?"],
  },
  {
    start: 70.2,
    end: 72.2,
    voice: "pensee-9",
    said: 0.89,
    text: ["Je n’attends", "personne."],
  },
];

// What the System shows, and when. Texts are in panel.js.
const PAGES = [
  { page: "welcome", start: CUES.system, end: 16.3 },
  { page: "profile", start: CUES.profile, end: 24.0 },
  { page: "quest", start: CUES.quest, end: 58.75 },
];

// A01 body time (0–8) for each second of the take: the same sit-up, held
// before the scream and sped up after it.
const BODY = [
  [0, 0.4],
  [CUES.scream, 0.72],
  [6.75, 2.1],
  [7.6, 3.4],
  [9.4, 5.9],
  [16, 6.6],
];

// He notices the runner late, and his eyes stay a little behind.
const WINDOW = [-2.87, 1.57, 0.5];
function follow(t) {
  const [x, , z] = RUN.at(Math.max(0, t - CUES.runner - 0.22));
  const across = x - WINDOW[0];
  const along = z - WINDOW[2];
  return {
    weight: smoother(37.0, 37.6, t) * (1 - smoother(38.6, 39.5, t)),
    yaw: Math.atan2(across, along),
    pitch: -Math.atan2(WINDOW[1] + 5.4, Math.hypot(across, along)) + 0.05,
  };
}

/** Where he looks. yaw < 0: his right (the window); pitch > 0: up. Radians. */
export function gazeAt(t) {
  const chase = follow(t);
  const calm = track(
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
      [16.6, -0.7],
      [17.6, -0.38],
      [18.6, -0.42],
      [19.7, -0.68],
      [23.9, -0.7],
      [25.2, -1.12],
      [26.6, -1.0],
      [27.9, -1.2],
      [31.2, -1.5],
      [32.4, -1.42],
      [34.0, -1.84],
      [35.8, -1.82],
      [36.4, -1.22],
      [37.1, -1.22],
      [39.6, -2.35],
      [41.2, -2.05],
      [42.6, -1.17],
      [44.4, -1.2],
      [49.65, -1.2],
      [50.8, -0.95],
      [58.6, -0.9],
      // A start, too far, then back onto the door.
      [58.72, -0.95],
      [59.58, 0.9],
      [59.95, 0.79],
      [60.4, 0.8],
      [62.3, -0.38],
      [62.8, -0.36],
      [63.8, -0.04],
      [65.0, 0.02],
      [72.3, 0],
      [73.5, 0.27],
      [DURATION, 0.31],
    ],
    t,
  );
  const tilt = track(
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
      [16.6, -0.12],
      [17.6, -0.02],
      [19.7, -0.12],
      [24.2, -0.1],
      [25.3, -0.3],
      [26.3, -0.7],
      [27.0, -0.68],
      [28.1, -0.12],
      [30.8, -0.05],
      [32.4, -0.55],
      [34.0, -0.8],
      [35.8, -0.8],
      [36.3, -0.74],
      [37.2, -0.86],
      [39.6, -0.56],
      [41.2, -0.66],
      [42.6, -0.8],
      [44.4, -0.86],
      [49.65, -0.86],
      [50.65, -0.02],
      [58.6, -0.08],
      [59.15, 0],
      [61.6, -0.12],
      [62.4, -0.82],
      [63.0, -0.78],
      [64.1, -0.12],
      [65.6, -0.12],
      [67.6, -0.2],
      [68.6, -0.62],
      [70.3, -0.62],
      [71.2, -0.06],
      [72.3, -0.08],
      [73.5, -0.45],
      [DURATION, -0.42],
    ],
    t,
  );
  return {
    yaw: mix(calm, chase.yaw, chase.weight),
    pitch: mix(tilt, chase.pitch, chase.weight),
  };
}

// Where his eyes are once he is out of bed: [x, height, z].
const PATH = {
  x: [
    [24.2, 0.35],
    [25.5, -0.35],
    [26.7, -0.72],
    [27.3, -0.75],
    [31.6, -2.7],
    [33, -2.87],
    [49.7, -2.87],
    [50.5, -1.85],
    [59.6, -1.8],
    [62.2, 0.82],
    [62.9, 0.82],
    [63.8, 0.9],
    [66.8, 0.98],
    [DURATION, 0.98],
  ],
  y: [
    [24.2, 1.4],
    [25.5, 1.3],
    [26.8, 1.63],
    [31.0, 1.63],
    [32.4, 1.57],
    [49.65, 1.57],
    [50.5, 1.62],
    [72.0, 1.62],
    [73.8, 1.55],
    [DURATION, 1.55],
  ],
  z: [
    [24.2, -1.05],
    [25.5, -0.85],
    [26.7, -0.5],
    [27.3, -0.48],
    [31.6, 0.5],
    [49.7, 0.5],
    [50.5, 0.32],
    [59.6, 0.34],
    [62.2, 2.61],
    [62.8, 2.63],
    [63.4, 2.93],
    [64.0, 3.2],
    [67.4, 4.7],
    [68.4, 4.75],
    [72.2, 6.22],
    [73.8, 6.46],
    [74.45, 6.46],
    [75.4, 6.12],
    [DURATION, 6.1],
  ],
};
const pathAt = (t) => ["x", "y", "z"].map((axis) => track(PATH[axis], t));

const TURNS = [
  [26, -1.0],
  [31, -1.5],
  [49.9, -1.45],
  [50.9, -1.0],
  [59, -0.9],
  [60.2, 0.75],
  [62.2, 0.05],
  [DURATION, 0],
];
export const { walkedAt, standing } = createWalker(pathAt, TURNS, DURATION);

// In the dark he is still a shape; Adam blinks; there is nobody left.
export const VANISH = CUES.dark + 0.5;

/** The person in the street: someone running, then someone who should not. */
function passerby(t) {
  if (t > CUES.runner && t < CUES.runner + 4.4) return runner(t - CUES.runner);
  if (t < CUES.walker || t > VANISH) return null;
  const { pose, travelled, drop } = limper(t - CUES.walker, {
    halt: 4.5,
    stare: CUES.stare - CUES.walker,
  });
  return {
    pose,
    who: "walker",
    position: [-8.5 + 0.025 * travelled, -drop, 5.1 - travelled],
    yaw: Math.PI - 0.12,
  };
}

// The bedroom door: hinged on his left, its lever pressed before it moves.
export const LEVER = { hinge: [1.56, 3.03], arm: -1.07, y: 1.04, z: -0.085 };
const leafAt = (t) => smoother(CUES.push, CUES.push + 1.7, t) * 1.5;
const latchAt = (t) =>
  smooth(62.45, 62.75, t) * (1 - smooth(63.4, 63.65, t)) * 0.45;
/** A point given from the lever's spindle, carried by the lever and the leaf. */
function handleAt(t, [x, y, z]) {
  const press = latchAt(t);
  const leaf = leafAt(t);
  const along = LEVER.arm + x * Math.cos(press) + y * Math.sin(press);
  const out = LEVER.z + z;
  return [
    LEVER.hinge[0] + along * Math.cos(leaf) + out * Math.sin(leaf),
    LEVER.y - x * Math.sin(press) + y * Math.cos(press),
    LEVER.hinge[1] - along * Math.sin(leaf) + out * Math.cos(leaf),
  ];
}

export function samplePov(time) {
  const t = clamp(time, 0, DURATION);

  // Breath: slow asleep, short after the scream, never quite calm again.
  const panic = track(
    [
      [CUES.scream, 0],
      [6, 1],
      [7.5, 1],
      [10, 0.5],
      [20, 0.25],
      [35, 0.3],
      [46.9, 0.45],
      [47.6, 1],
      [50.5, 1],
      [54, 0.55],
      [58.5, 0.5],
      [58.9, 1],
      [62, 0.6],
      [65.7, 0.7],
      [66, 1],
      [DURATION, 1],
    ],
    t,
  );
  // He holds his breath at the front door.
  const held = 1 - 0.9 * smoother(71.6, 72.4, t);
  const breath =
    held *
    mix(
      Math.sin((t * 2 * Math.PI) / 4.2),
      Math.sin((t * 2 * Math.PI) / 1.7),
      panic,
    );
  const jolt =
    pulse(t, CUES.scream, 0.09, 0.5) +
    0.55 * pulse(t, CUES.knock, 0.08, 0.5) +
    0.5 * pulse(t, CUES.knock2, 0.08, 0.5);
  const rise = pulse(t, 5.6, 0.45, 0.75);

  const up = t >= CUES.rise + 1.05;
  const body = standing(t, breath);
  const bob = up ? body.gait : 0;
  const gaze = gazeAt(t);
  // Steady when it matters: the head that comes up, the peephole.
  const steady =
    1 -
    0.8 * smooth(46.6, 47.1, t) * (1 - smooth(49.5, 49.8, t)) -
    0.5 * smooth(71, 71.5, t) * (1 - smooth(74.3, 74.6, t));
  const life = (0.35 + 0.65 * smoother(2, 5, t)) * steady;
  // No two steps weigh the same; the head is a little late on the hips.
  const foot = Math.floor(body.phase / Math.PI);
  const weight = bob * (1 + 0.3 * noise(foot, 61));
  const shake = life * (1 + 1.6 * panic) + 5 * rise;
  const camera = {
    yaw:
      gaze.yaw +
      0.008 * shake * noise(t * 1.1, 11) +
      0.012 * bob * Math.sin(body.phase - 0.7),
    pitch:
      gaze.pitch +
      0.008 * shake * noise(t * 1.3, 12) +
      (0.006 + 0.012 * panic) * breath +
      0.1 * jolt +
      0.009 * weight * Math.sin(body.phase) ** 2,
    roll:
      0.014 * bob * Math.sin(body.phase - 0.35) +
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
    lift: 0.006 * breath + 0.027 * weight * Math.abs(Math.sin(body.phase)),
    fov:
      5 * jolt +
      track(
        [
          [8.6, 80],
          [10, 76],
          [31.5, 76],
          [34, 64],
          [41, 64],
          [44.6, 37],
          [46.8, 28],
          [49.6, 28],
          [50.3, 76],
          [62, 76],
          [67.5, 70],
          [74.2, 56],
          [CUES.end, 34],
        ],
        t,
      ),
    // Metres: the eyes leave the pillow for the path when he gets up.
    path: pathAt(t),
    free: smoother(CUES.rise, CUES.rise + 1.3, t),
  };

  // Eyelids: 1 closed. Heavy at first, then ordinary blinks.
  const opening = track(
    [
      [0.3, 1],
      [1.0, 0.5],
      [1.45, 0.34],
      [1.95, 0.58],
      [2.6, 0.1],
      [3.1, 0],
    ],
    t,
  );
  const lids = Math.max(
    opening,
    blinks(
      t,
      [
        5.12, 6.95, 10.5, 12.35, 15.2, 18.3, 22.4, 25.02, 28.6, 31.4, 34.4,
        39.9, 43.4, 50.0, 53.1, 57.4, 59.05, 61.7, 64.6, 68.3, 71.0, 73.0,
      ],
      0.06,
      0.13,
    ),
    // The blink he will regret, a little longer than the others.
    smooth(VANISH - 0.14, VANISH - 0.05, t) *
      (1 - smooth(VANISH + 0.05, VANISH + 0.24, t)),
    // Eyes shut tight: the System stays.
    track(
      [
        [CUES.shut, 0],
        [CUES.shut + 0.22, 1],
        [CUES.shut + 1.4, 1],
        [CUES.shut + 1.62, 0],
      ],
      t,
    ),
    t >= CUES.end ? 1 : 0,
  );
  const blur = clamp(
    1 -
      0.45 * smoother(0.4, 1.5, t) -
      0.55 * smoother(1.8, 3.3, t) +
      0.5 * jolt +
      0.35 * pulse(t, 6.3, 0.3, 1.3) +
      0.5 * pulse(t, CUES.shut + 1.3, 0.1, 0.9) +
      0.3 * pulse(t, 32.2, 0.2, 0.8),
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
  // One hand, then the other, half open as they were in his sleep.
  const look = (late) =>
    smoother(2.7 + late, 3.65 + late, t) *
    (1 - smoother(4.85 + 0.5 * late, 5.5, t));
  const turn = (late) => 0.72 * smoother(3.75 + late, 4.75 + late, t);
  const reach = smoother(12.55, 13.8, t) * (1 - smoother(14.7, 15.7, t));
  // Then both push on the mattress while he finishes sitting up.
  const grip = (late) =>
    smoother(6.0 + late, 6.55 + late, t) *
    (1 - smoother(7.7 + late, 8.5 + late, t));
  const push = smoother(6.5, 8.2, t);
  const guard = pulse(t, 5.62, 0.3, 0.75);
  const tremble = (seed) => 0.004 * noise(t * 5, seed);
  const hands = {
    L: [
      {
        weight: look(0),
        target: [-0.1 + tremble(1), -0.15 + 0.014 * noise(t * 0.7, 21), 0.38],
        fingers: [0.3 + 0.08 * noise(t * 0.8, 41), 0.86, 0.36],
        palm: mixTurn(turn(0), 1),
        curl: 0.62 + 0.1 * noise(t * 0.9, 42),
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
        weight: grip(0),
        target: [-0.17 + 2 * tremble(4), -0.25 - 0.07 * push, 0.41],
        fingers: [0.22, 0.42, 0.9],
        palm: [0.35, -0.85, 0.35],
        curl: 0.5 + 0.12 * noise(t * 3, 31),
        elbow: [-0.8, -0.6, 0],
      },
      // Left hand flat on the cold window pane.
      {
        world: true,
        weight: smoother(31.2, 32.2, t) * (1 - smoother(49.5, 49.95, t)),
        target: [-2.955, 1.3 + tremble(8), 0.86],
        fingers: [-0.12, 1, 0.18],
        palm: [-1, -0.1, 0],
        curl: 0.1,
        elbow: [0.5, -0.8, 0.4],
      },
      // Out towards the lock, and back as soon as the handle moves.
      {
        world: true,
        weight:
          smoother(72.3, 73.7, t) *
          (1 - smoother(CUES.handle + 0.12, CUES.handle + 0.75, t)),
        // Almost there, a doubt, a little back, almost there again.
        target: [
          1.27 + tremble(9),
          1.13 + tremble(10),
          6.93 -
            0.045 * pulse(t, 73.6, 0.3, 0.4) -
            0.1 * smooth(CUES.handle + 0.05, CUES.handle + 0.3, t),
        ],
        fingers: [0.16, 0.12, 0.97],
        palm: [-0.3, -0.9, 0.3],
        curl: 0.42 + 0.05 * noise(t * 2, 33),
        grasp: 0.25,
        elbow: [0.6, -0.8, 0],
      },
    ],
    R: [
      {
        weight: look(0.42),
        target: [0.14 + tremble(2), -0.225 + 0.012 * noise(t * 0.6, 22), 0.35],
        fingers: [-0.42 + 0.08 * noise(t * 0.7, 43), 0.8, 0.42],
        palm: mixTurn(0.8 * turn(0.42), -1),
        curl: 0.74 + 0.1 * noise(t * 0.8, 44),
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
        weight: grip(0.33),
        target: [0.19 + 2 * tremble(6), -0.28 - 0.06 * push, 0.38],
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
      // Bedroom door: down on the handle, then the leaf goes away from him.
      {
        world: true,
        weight: smoother(61.4, 62.15, t) * (1 - smoother(63.6, 64.2, t)),
        target: handleAt(t, [0.05, 0.047, -0.078]),
        fingers: [0.05 + Math.sin(leafAt(t)), -0.2, Math.cos(leafAt(t))],
        palm: [0, -1, -0.2],
        curl:
          0.3 +
          0.9 * smoother(62.1, 62.42, t) * (1 - 0.8 * smoother(63.35, 63.6, t)),
        grasp: smoother(62.1, 62.42, t) * (1 - smoother(63.35, 63.6, t)),
        elbow: [-0.7, -0.6, 0],
      },
      // Along the corridor the arm stays low, half bent, ready.
      {
        weight: smoother(64.3, 65.6, t) * (1 - smoother(67.6, 68.8, t)),
        target: [0.2 + tremble(11), -0.4 + 0.015 * noise(t * 1.2, 23), 0.3],
        fingers: [-0.2, 0.15, 0.95],
        palm: [-0.75, -0.6, 0.1],
        curl: 0.6,
        elbow: [0.6, -0.8, -0.2],
      },
    ],
  };

  const page = PAGES.find(({ start, end }) => t >= start && t < end);
  const flicker =
    page && t < page.start + 0.5 ? 0.7 + 0.3 * Math.sign(Math.sin(t * 90)) : 1;
  const system = page
    ? smooth(page.start, page.start + 0.45, t) *
      (1 - smooth(page.end - 0.25, page.end, t)) *
      flicker
    : 0;

  // The stopped car's headlights die for a second, and come back on nobody.
  const beam =
    t < CUES.dark
      ? 1 - 0.8 * pulse(t, CUES.dark - 0.35, 0.03, 0.08)
      : t < CUES.relit
        ? 0
        : t < CUES.relit + 0.08
          ? 0.6
          : 1;
  const thud = (at) => Math.max(0, 1 - (t - at) / 0.7) * (t >= at ? 1 : 0);

  return {
    pose: up ? body.pose : sampleA01(track(BODY, t), 8, 1),
    standing: up ? { yaw: body.yaw } : null,
    // Bent over the sill after the runner, he looks past his own chest.
    unseen: t > 36.3 && t < 39.9,
    camera,
    lids,
    // Behind closed lids there is nothing left but the System.
    inner: t > CUES.shut + 0.24 && t < CUES.shut + 1.42,
    blur,
    power,
    hands,
    page: page?.page ?? "welcome",
    countdown: Math.max(
      0,
      72 * 3600 - Math.floor(Math.max(0, t - CUES.quest - 0.9)),
    ),
    system,
    pulse: 0.12 * pulse(t, CUES.touch, 0.3, 0.4),
    // The light gives way around his fingers, then closes again.
    touch: { amount: pulse(t, CUES.touch - 0.25, 0.4, 1.1), time: t },
    // The panel follows his gaze a fraction of a second late.
    anchor: gazeAt(Math.max(t - 0.14, 0)),
    fear: panic,
    adapt: 1 + 0.45 * smooth(24, 28, t),
    street: { on: t < 62.4, beam, passerby: passerby(t) },
    door: leafAt(t),
    latch: latchAt(t),
    hall: {
      on: t > 58,
      presence: smoother(CUES.shadow, CUES.shadow + 1, t),
      // One foot, then the other; then the weight goes from one to the other.
      steps: [
        smoother(CUES.shadow + 0.65, CUES.shadow + 1.35, t),
        smoother(CUES.shadow, CUES.shadow + 0.75, t),
      ],
      feet: noise(t * 0.9, 71) * smooth(70.4, 71.2, t),
      // A spring that resists, gives, and shivers when it stops.
      handle:
        0.035 * smooth(CUES.handle, CUES.handle + 0.12, t) +
        0.305 * smoother(CUES.handle + 0.3, CUES.handle + 1.4, t) +
        0.02 *
          Math.sin((t - CUES.handle - 1.3) * 70) *
          pulse(t, CUES.handle + 1.3, 0.04, 0.3) +
        0.42 * smoother(76.4, 77.35, t) +
        0.012 * noise(t * 17, 72) * smooth(CUES.handle, CUES.handle + 0.3, t),
      shock:
        thud(CUES.knock) + thud(CUES.knock2) + 0.12 * thud(CUES.handle + 0.05),
    },
  };
}

/** The thought on screen at t, each word with the moment it is heard. */
export const captionAt = (t) => timeWords(CAPTIONS, t);
