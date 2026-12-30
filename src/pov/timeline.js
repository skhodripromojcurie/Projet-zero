import { sampleA01 } from "../animations/a01.js";
import { createPose } from "../animations/humanoid.js";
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
  recoil: 49.3,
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
    said: 1.67,
    text: ["Je me réveille", "chez moi."],
  },
  {
    start: 8.05,
    end: 10.15,
    voice: "pensee-2",
    said: 1.79,
    text: ["Quelqu’un a crié", "dehors."],
  },
  {
    start: 17.6,
    end: 20.0,
    voice: "pensee-3",
    said: 1.92,
    text: ["J’ai trop joué", "hier soir."],
  },
  {
    start: 21.9,
    end: 23.8,
    voice: "pensee-4",
    said: 1.25,
    text: ["Même", "les yeux fermés."],
  },
  {
    start: 33.2,
    end: 35.5,
    voice: "pensee-5",
    said: 1.7,
    text: ["Toute la rue", "est dans le noir."],
  },
  {
    start: 44.7,
    end: 46.4,
    voice: "pensee-6",
    said: 0.79,
    text: ["Il est blessé ?"],
  },
  {
    start: 54.9,
    end: 56.8,
    voice: "pensee-7",
    said: 1.39,
    text: ["Soixante-douze", "heures…"],
  },
  {
    start: 56.9,
    end: 58.4,
    voice: "pensee-8",
    said: 0.58,
    text: ["De quoi ?"],
  },
  {
    start: 70.2,
    end: 72.2,
    voice: "pensee-9",
    said: 1.17,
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
      [36.3, -1.3],
      [37.0, -1.42],
      [39.6, -2.35],
      [41.2, -2.05],
      [42.6, -1.17],
      [44.4, -1.2],
      [49.3, -1.2],
      [50.6, -0.95],
      [58.6, -0.9],
      [59.4, 0.86],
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
      [49.3, -0.86],
      [50.3, -0.02],
      [58.6, -0.08],
      [59.15, 0],
      [61.6, -0.12],
      [62.4, -0.58],
      [62.8, -0.55],
      [63.8, -0.12],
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
  return { yaw, pitch };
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
    [49.35, -2.87],
    [50.2, -1.85],
    [59.6, -1.8],
    [62.2, 0.93],
    [63.6, 0.93],
    [66.8, 0.98],
    [DURATION, 0.98],
  ],
  y: [
    [24.2, 1.4],
    [25.5, 1.3],
    [26.8, 1.63],
    [31.0, 1.63],
    [32.4, 1.57],
    [49.3, 1.57],
    [50.2, 1.62],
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
    [49.35, 0.5],
    [50.2, 0.32],
    [59.6, 0.34],
    [62.2, 2.22],
    [63.6, 2.3],
    [67.4, 4.7],
    [68.4, 4.75],
    [72.2, 6.22],
    [74.5, 6.26],
    [75.4, 6.12],
    [DURATION, 6.1],
  ],
};
const pathAt = (t) => ["x", "y", "z"].map((axis) => track(PATH[axis], t));

// Distance walked, so that steps follow the path and never the clock.
const STEP = 1 / 30;
const WALKED = [0];
for (let i = 1; i * STEP <= DURATION; i++) {
  const [ax, , az] = pathAt((i - 1) * STEP);
  const [bx, , bz] = pathAt(i * STEP);
  WALKED.push(WALKED[i - 1] + Math.hypot(bx - ax, bz - az));
}
export function walkedAt(t) {
  const i = clamp(t / STEP, 0, WALKED.length - 1.001);
  const k = Math.floor(i);
  return mix(WALKED[k], WALKED[k + 1], i - k);
}
export const STRIDE = 0.58;

/** Standing body: which way it faces, and legs swung by the distance walked. */
function standing(t, breath) {
  const pose = createPose();
  const j = pose.joints;
  const phase = (walkedAt(t) / STRIDE) * Math.PI;
  const speed = (walkedAt(t + 0.1) - walkedAt(t - 0.1)) / 0.2;
  const gait = smooth(0.05, 0.6, speed);
  const swing = 0.36 * Math.sin(phase) * gait;
  for (const [side, sign] of [
    ["L", 1],
    ["R", -1],
  ]) {
    j[`thigh${side}`][0] = -sign * swing;
    j[`shin${side}`][0] =
      0.12 + 0.5 * gait * Math.max(0, sign * Math.cos(phase));
    j[`foot${side}`][0] = -0.1;
    j[`upperArm${side}`][0] = sign * swing * 0.7;
    j[`forearm${side}`][0] = -0.35;
  }
  j.chest[0] = 0.03 * breath;
  const yaw = track(
    [
      [26, -1.0],
      [31, -1.5],
      [49.6, -1.45],
      [50.6, -1.0],
      [59, -0.9],
      [60.2, 0.75],
      [62.2, 0.05],
      [DURATION, 0],
    ],
    t,
  );
  return { pose, yaw, phase, gait };
}

/** The person in the street: someone running, then someone who should not. */
function passerby(t) {
  const pose = createPose();
  const j = pose.joints;
  if (t > CUES.runner && t < CUES.runner + 4.4) {
    const s = t - CUES.runner;
    const phase = s * 9.2;
    for (const [side, sign] of [
      ["L", 1],
      ["R", -1],
    ]) {
      const swing = sign * Math.sin(phase);
      j[`thigh${side}`][0] = -0.15 - 0.75 * swing;
      j[`shin${side}`][0] = 0.35 + 0.85 * Math.max(0, sign * Math.cos(phase));
      j[`upperArm${side}`][0] = 0.75 * swing;
      j[`forearm${side}`][0] = -1.45;
    }
    j.hips[0] = 0.16;
    j.head[1] = 0.7 * pulse(t, CUES.runner + 1.2, 0.3, 0.6);
    return {
      pose,
      position: [
        -7.0 - 0.1 * s,
        0.05 * Math.abs(Math.sin(phase)),
        9.5 - 5.2 * s,
      ],
      yaw: Math.PI,
    };
  }
  if (t < CUES.walker || t > CUES.dark + 0.25) return null;
  // One leg drags; the weight falls on the other, every time.
  const s = Math.min(t, 45.1) - CUES.walker;
  const phase = s * 3.1;
  const gait = 1 - smooth(44.4, 45.1, t);
  const limp = Math.max(0, Math.sin(phase));
  j.thighL[0] = -0.34 * Math.sin(phase) * gait;
  j.shinL[0] = 0.3 * Math.max(0, Math.cos(phase)) * gait;
  j.thighR[0] = 0.22 * gait + 0.1;
  j.shinR[0] = 0.12;
  j.footR[1] = -0.6;
  j.hips[2] = 0.1 + 0.09 * limp * gait;
  j.spine[0] = 0.2;
  j.spine[2] = -0.12;
  j.chest[0] = 0.12;
  j.chest[1] = 0.12;
  j.upperArmL[2] = 0.16;
  j.upperArmL[0] = -0.1 + 0.1 * noise(t * 2, 81);
  j.upperArmR[0] = -0.34;
  j.upperArmR[2] = -0.1;
  j.forearmR[0] = -0.75;
  j.handR[0] = 0.7;
  const twitch = noise(t * 9, 83) * smooth(45, 45.4, t) * 0.09;
  const stare = smoother(CUES.stare, CUES.stare + 0.55, t);
  // Head hanging on one side, then lifted straight at the window.
  j.neck[0] = mix(0.35, -0.45, stare);
  j.head[0] = mix(0.25, -0.5, stare);
  j.head[2] = 0.5 - 0.12 * stare + twitch;
  j.neck[1] = 0.5 * stare;
  j.head[1] = 0.6 * stare;
  return {
    pose,
    position: [
      -8.5 + 0.12 * Math.sin(phase * 0.5),
      -0.02,
      6.3 - 0.85 * (s - 0.12 * Math.sin(phase * 2)),
    ],
    yaw: Math.PI - 0.25,
  };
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
    0.45 * pulse(t, CUES.stare + 0.5, 0.1, 0.5) +
    0.55 * pulse(t, CUES.knock, 0.08, 0.5) +
    0.5 * pulse(t, CUES.knock2, 0.08, 0.5);
  const rise = pulse(t, 5.6, 0.45, 0.75);

  const up = t >= CUES.rise + 1.05;
  const body = standing(t, breath);
  const bob = up ? body.gait : 0;
  const gaze = gazeAt(t);
  const life = 0.35 + 0.65 * smoother(2, 5, t);
  const shake = life * (1 + 1.6 * panic) + 5 * rise;
  const camera = {
    yaw: gaze.yaw + 0.008 * shake * noise(t * 1.1, 11),
    pitch:
      gaze.pitch +
      0.008 * shake * noise(t * 1.3, 12) +
      (0.006 + 0.012 * panic) * breath +
      0.1 * jolt +
      0.006 * bob * Math.cos(body.phase * 2),
    roll:
      0.011 * bob * Math.sin(body.phase) +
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
    lift: 0.006 * breath + 0.017 * bob * Math.abs(Math.sin(body.phase)),
    fov:
      5 * jolt +
      track(
        [
          [8.6, 80],
          [10, 76],
          [31.5, 76],
          [34, 64],
          [41, 64],
          [44.6, 38],
          [46.8, 33],
          [49.2, 33],
          [49.9, 76],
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
    blinks(
      t,
      [
        5.12, 6.95, 7.95, 10.42, 10.72, 12.35, 15.2, 18.3, 22.4, 25.02, 28.6,
        31.4, 34.4, 39.9, 43.4, 50.0, 53.1, 57.4, 59.05, 61.7, 64.6, 68.3, 71.0,
        73.0,
      ],
    ),
    // Eyes shut tight: the System stays.
    track(
      [
        [CUES.shut, 0],
        [CUES.shut + 0.22, 1],
        [CUES.shut + 1.35, 1],
        [CUES.shut + 1.65, 0],
      ],
      t,
    ),
    t >= CUES.end ? 1 : 0,
  );
  const blur = clamp(
    1 -
      0.35 * smoother(0.8, 1.6, t) -
      0.65 * smoother(2.3, 3.9, t) +
      0.5 * jolt +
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
  const look = smoother(2.75, 3.75, t) * (1 - smoother(4.95, 5.55, t));
  const turn = smoother(3.95, 4.75, t);
  const reach = smoother(12.55, 13.8, t) * (1 - smoother(14.7, 15.7, t));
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
      // Left hand flat on the cold window pane.
      {
        world: true,
        weight: smoother(31.2, 32.2, t) * (1 - smoother(49.2, 49.6, t)),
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
          smoother(72.3, 73.7, t) * (1 - smoother(CUES.handle + 0.35, 75.3, t)),
        target: [1.25 + 2 * tremble(9), 1.13 + 2 * tremble(10), 6.86],
        fingers: [0.1, 0.35, 0.93],
        palm: [-0.35, -0.85, 0.3],
        curl: 0.34 + 0.1 * noise(t * 4, 33),
        elbow: [0.6, -0.8, 0],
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
      // Bedroom door: down on the handle, then the leaf goes away from him.
      {
        world: true,
        weight: smoother(61.7, 62.5, t) * (1 - smoother(63.1, 63.8, t)),
        target: [0.64, 1.1 - 0.03 * smoother(62.5, 62.8, t), 2.83],
        fingers: [-0.1, -0.12, 1],
        palm: [0.1, -1, -0.1],
        curl: 0.75,
        elbow: [-0.7, -0.6, 0],
      },
      // Feeling his way along the dark corridor.
      {
        weight: smoother(64.3, 65.4, t) * (1 - smoother(67.6, 68.6, t)),
        target: [0.17 + tremble(11), -0.2 + 0.02 * noise(t * 1.2, 23), 0.44],
        fingers: [-0.12, 0.7, 0.7],
        palm: [-0.1, -0.7, 0.7],
        curl: 0.26,
        elbow: [0.7, -0.7, 0],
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
      : t < CUES.dark + 0.85
        ? 0
        : t < CUES.dark + 0.93
          ? 0.6
          : 1;
  const thud = (at) => Math.max(0, 1 - (t - at) / 0.7) * (t >= at ? 1 : 0);

  return {
    pose: up ? body.pose : sampleA01(track(BODY, t), 8, 1),
    standing: up ? { yaw: body.yaw } : null,
    camera,
    lids,
    // Behind closed lids there is nothing left but the System.
    inner: t > CUES.shut + 0.24 && t < CUES.shut + 1.35,
    blur,
    power,
    hands,
    page: page?.page ?? "welcome",
    countdown: Math.max(
      0,
      72 * 3600 - Math.floor(Math.max(0, t - CUES.quest - 0.9)),
    ),
    system,
    pulse: pulse(t, CUES.touch, 0.3, 0.2),
    // The panel follows his gaze a fraction of a second late.
    anchor: gazeAt(Math.max(t - 0.14, 0)),
    fear: panic,
    adapt: 1 + 0.45 * smooth(24, 28, t),
    street: { on: t < 62.4, beam, passerby: passerby(t) },
    door: smoother(CUES.push, CUES.push + 1.5, t) * 1.5,
    latch: smooth(62.4, 62.8, t) * (1 - smooth(63.1, 63.5, t)) * 0.5,
    hall: {
      on: t > 58,
      presence: smoother(CUES.shadow, CUES.shadow + 1, t),
      feet: 0.014 * noise(t * 1.4, 71) * smooth(70.2, 71, t),
      handle:
        0.34 * smoother(CUES.handle, CUES.handle + 1.5, t) +
        0.42 * smoother(76.4, 77.35, t) +
        0.012 * noise(t * 17, 72) * smooth(CUES.handle, CUES.handle + 0.3, t),
      shock:
        thud(CUES.knock) + thud(CUES.knock2) + 0.12 * thud(CUES.handle + 0.05),
    },
  };
}

// Palms towards his face, then the backs of his hands.
function mixTurn(turn, side) {
  const a = Math.PI * turn;
  return [side * Math.sin(a), 0.25 * Math.cos(a), -Math.cos(a)];
}

/** The thought on screen at t, each word with the moment it is heard. */
export function captionAt(t) {
  const caption = CAPTIONS.find(
    ({ start, end }) => t > start - 0.05 && t < end,
  );
  if (!caption) return null;
  const { start, end, text, said } = caption;
  // No-break space: « ? » never stands alone.
  const lines = text.map((line) => line.replace(/ \?/, "\u00a0?").split(" "));
  const weight = (word) => word.length + 1.5;
  const total = lines.flat().reduce((sum, word) => sum + weight(word), 0);
  let at = start;
  return {
    opacity: 1 - smooth(end - 0.2, end, t),
    lines: lines.map((words) =>
      words.map((word) => {
        const length = (said * weight(word)) / total;
        at += length;
        return { text: word, start: at - length, end: at };
      }),
    ),
  };
}
