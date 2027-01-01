import { createMixer } from "./mixer.js";
import { noise } from "../animations/curves.js";
import {
  CAPTIONS,
  CUES,
  DURATION,
  STRIDE,
  gazeAt,
  walkedAt,
  samplePov,
} from "./timeline.js";
import { breathing } from "./breath.js";
import { LIMP, RUN } from "./passerby.js";

// Real recordings (all CC0, listed in THIRD_PARTY_NOTICES.md) for bodies, doors
// and voices; synthesis for the System, the drone and the weight of the thuds.
// Outside sounds are placed in space around Adam: they turn when he turns.
const SAMPLES = [
  "cri",
  "cri-lointain",
  "souffle",
  "coup-1",
  "coup-2",
  "pas-traine-1",
  "pas-traine-2",
  "pas",
  "course",
  "serrure",
  "poignee",
  "verrou",
  "chaine",
  "grincement",
  "draps",
  "draps-longs",
  "chien",
  "alarme",
  "rale",
  "soupir",
  "ville",
  "couloir",
  "coupure",
  ...CAPTIONS.map(({ voice }) => voice),
];
const WINDOW = [-1, 0.1];
const FRONT_DOOR = [0.05, 1];

export async function renderSoundtrack(rate = 44100) {
  const {
    ctx,
    master,
    glue,
    white,
    pink,
    room,
    street,
    stairs,
    space,
    thought,
    envelope,
    filter,
    air,
    tone,
    chain,
    send,
    play,
    placed,
    rustle,
    creak,
    cry,
    click,
    thump,
    glass,
    appear,
    hum,
    knock,
    rattle,
    breathe,
    finish,
    door: landing,
  } = await createMixer({
    duration: DURATION,
    captions: CAPTIONS,
    samples: SAMPLES,
    gazeAt,
    front: FRONT_DOOR,
    rate,
  });
  // The window muffles the street; it opens up when he leans on the glass.
  const pane = filter("lowpass", 1500, 0.5);
  pane.frequency.setValueAtTime(1500, 0);
  pane.frequency.setValueAtTime(1500, 29);
  pane.frequency.linearRampToValueAtTime(3400, 33);
  pane.frequency.setValueAtTime(3400, CUES.recoil);
  pane.frequency.linearRampToValueAtTime(1200, CUES.recoil + 1);
  pane.frequency.linearRampToValueAtTime(500, 66);
  const outdoors = placed(WINDOW);
  pane.connect(outdoors);
  const outside = ctx.createGain();
  outside.connect(pane);
  outside.connect(street);

  /* ---- Rooms --------------------------------------------------------- */
  // The city at rest, the wind on the pane, the corridor's hollow air.
  send(
    chain(
      air(pink, 0, DURATION),
      filter("lowpass", 170),
      envelope([
        [0, 0],
        [1.5, 0.05],
        [30, 0.045],
        [34, 0.075],
        [50, 0.045],
        [66, 0.03],
        [72, 0.016],
        [CUES.end, 0.014],
        [CUES.end + 0.03, 0],
      ]),
    ),
    master,
  );
  const wind = filter("bandpass", 420, 2.2);
  for (let t = 0; t <= DURATION; t += 0.5)
    wind.frequency.linearRampToValueAtTime(420 + 160 * noise(t * 0.4, 5), t);
  send(
    chain(
      air(pink, 0, CUES.end),
      wind,
      envelope([
        [0, 0],
        [4, 0.05],
        [30, 0.08],
        [34, 0.2],
        [49, 0.18],
        [52, 0.07],
        [CUES.end, 0.02],
      ]),
    ),
    outdoors,
  );
  play(
    "ville",
    0,
    {
      length: 58,
      points: [
        [0, 0],
        [2, 0.05],
        [30, 0.06],
        [34, 0.22],
        [49, 0.2],
        [51, 0.06],
        [58, 0],
      ],
    },
    outside,
  );
  play(
    "couloir",
    62.8,
    {
      length: CUES.end - 62.8,
      points: [
        [0, 0],
        [2, 0.05],
        [8.5, 0.05],
        [10, 0.022],
        [CUES.end - 62.8, 0.03],
      ],
    },
    master,
  );
  // Mains: a fridge and a transformer, gone with the power cut.
  for (const [f, level] of [
    [50, 0.05],
    [100, 0.035],
    [150, 0.012],
    [200, 0.012],
  ])
    send(
      chain(
        tone("sine", f, 0, CUES.blackout + 0.3),
        envelope([
          [0, 0],
          [1.5, level],
          [CUES.blackout - 0.42, level],
          [CUES.blackout - 0.36, level * 0.2],
          [CUES.blackout - 0.3, level],
          [CUES.blackout, level],
          [CUES.blackout + 0.25, 0],
        ]),
      ),
      master,
    );
  // No music: a low growl, barely there at the window, that climbs to the handle.
  // Two close notes, and one that never resolves.
  for (const [f, level] of [
    [41.2, 0.2],
    [41.9, 0.18],
    [61.9, 0.06],
    [87.8, 0.04],
  ])
    send(
      chain(
        tone("sawtooth", f, 24, CUES.end),
        filter("lowpass", 190, 1.2),
        envelope([
          [24, 0],
          [41, level * 0.12],
          [48.2, level * 0.5],
          [51, level * 0.18],
          [58.5, level * 0.26],
          [67.5, level * 0.42],
          [CUES.handle, level * 0.7],
          [CUES.end - 0.02, level * 1.8],
          [CUES.end, 0],
        ]),
      ),
      master,
      space,
    );

  /* ---- Adam ---------------------------------------------------------- */
  // Breath in through the nose, out through the mouth; [start, length, force].
  // He holds it when the head comes up, and when the feet stop outside.
  const breaths = breathing([
    [0.6, 5.2, "repos"],
    [11.3, 16.4, "inquietude"],
    [16.4, 24, "concentration"],
    [24.1, 32.2, "marche"],
    [32.8, 36.2, "concentration"],
    [36.6, 41, "inquietude"],
    [41.6, 46.4, "concentration"],
    [52.2, 58.3, "inquietude"],
  ]);
  for (const breath of breaths) breathe(...breath);
  // Frightened, it is a real man's breath; held when the feet stop outside.
  for (const [at, offset, length, level, slow] of [
    [5.62, 0.1, 5.6, 0.5, 0.92],
    // Nothing at all, then it all comes at once.
    [48.75, 2.2, 3.4, 0.45, 0.95],
    [58.72, 0.6, 5.4, 0.5, 0.95],
    [65.8, 3.4, 4.2, 0.55, 0.97],
    [71.1, 1.2, 0.75, 0.4, 0.9],
    [75.1, 4.2, 2.2, 0.4, 1.05],
  ])
    play(
      "souffle",
      at,
      {
        offset,
        length,
        rate: slow,
        level,
        points: [
          [0, 0],
          [0.06, 1],
          [length * 0.5, 0.75],
          [length, 0],
        ],
      },
      master,
      room,
    );
  // Cloth and mattress; bare feet on the parquet, one per stride.
  rustle(2.8, 0.8, 0.03);
  play("draps", 5.55, { level: 0.75 }, master, room);
  rustle(12.6, 0.8, 0.03);
  play("draps-longs", 24.1, { level: 0.42, length: 2.4 }, master, room);
  play("draps", CUES.recoil, { level: 0.35, length: 0.6 }, master, room);
  play("draps", 58.8, { level: 0.3, length: 0.7 }, master, room);
  rustle(72.4, 1.2, 0.025);
  play("draps", 74.75, { level: 0.35, length: 0.6 }, master, room);
  creak(24.5, 0.5, 38, 62, 0.1);
  creak(25.7, 0.3, 70, 48, 0.08);
  for (let step = 0, t = 0; t < DURATION; t += 1 / 60) {
    if (Math.floor(walkedAt(t) / STRIDE) <= step) continue;
    step = Math.floor(walkedAt(t) / STRIDE);
    const soft = 0.75 + 0.25 * noise(step, 9);
    const heel = tone("triangle", 105, t, t + 0.16);
    heel.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    send(
      chain(
        heel,
        envelope([
          [t, 0],
          [t + 0.008, 0.2 * soft],
          [t + 0.15, 0],
        ]),
      ),
      master,
      room,
    );
    play(
      "pas",
      t - 0.02,
      { offset: 0.4 * (step % 6), length: 0.36, level: 0.5 * soft },
      master,
      room,
    );
    // His clothes, between two steps.
    rustle(t + 0.12, 0.3, 0.014 + 0.006 * noise(step, 12), 1900);
    if (step % 4 === 2) creak(t + 0.05, 0.22, 60, 95, 0.05);
  }
  // Heart, driven by the same fear as the picture.
  for (let at = CUES.scream + 0.35; at < CUES.end - 0.15;) {
    const fear = heartAt(at);
    for (const [offset, level] of [
      [0, 1],
      [0.17 - 0.04 * fear, 0.6],
    ]) {
      const beat = tone("triangle", 74, at + offset, at + offset + 0.24);
      beat.frequency.exponentialRampToValueAtTime(34, at + offset + 0.18);
      send(
        chain(
          beat,
          envelope([
            [at + offset, 0],
            [at + offset + 0.014, level * (0.05 + 0.5 * fear)],
            [at + offset + 0.21, 0],
          ]),
        ),
        master,
      );
    }
    at += 0.95 - 0.42 * fear;
  }

  /* ---- The street ---------------------------------------------------- */
  // The very first sound: the scream that wakes him, close, through his sleep.
  // Its sharpest edge taken off: it has to wake him, not hurt.
  const soft = () => {
    const shelf = filter("highshelf", 2600);
    shelf.gain.value = -7;
    return shelf;
  };
  play(
    "cri",
    0,
    { level: 1.9, offset: 0.12, length: 3.2, tone: soft() },
    outside,
    space,
  );
  // 06:42. A man, then not quite: the same voice falls an octave lower.
  // Further down the street this time, shorter, lost between the fronts.
  play(
    "cri",
    CUES.scream - 0.1,
    { level: 1.25, rate: 0.91, offset: 0.2, length: 2.1, tone: soft() },
    outside,
    space,
  );
  play(
    "cri",
    CUES.scream + 0.75,
    {
      rate: 0.52,
      offset: 0.35,
      length: 2.6,
      level: 1.1,
      points: [
        [0, 0],
        [0.7, 1],
        [1.6, 0.8],
        [2.6, 0],
      ],
    },
    outside,
  );
  play("cri-lointain", 26.9, { level: 0.16, rate: 1.08 }, outside);
  play(
    "soupir",
    CUES.stare + 0.2,
    { level: 1.1, rate: 0.8, length: 2.6 },
    outside,
  );
  // What the silhouette breathes out when it lifts its head.
  cry({
    at: CUES.stare + 0.35,
    length: 1.15,
    pitch: [
      [0, 74],
      [0.4, 98],
      [1, 58],
    ],
    vowels: [
      [380, 620, 5, 1.6],
      [900, 760, 6, 1.2],
      [2300, 2000, 7, 0.35],
    ],
    level: 0.3,
    rough: 1,
    output: [outside],
  });
  // A dog, a car alarm, a siren that gives up.
  play("chien", 3.3, { level: 0.14 }, outside);
  play("chien", 14.2, { level: 0.2, rate: 0.97 }, outside);
  play("chien", 28.4, { level: 0.24, rate: 1.03 }, outside);
  play(
    "alarme",
    17,
    {
      length: 23.2,
      points: [
        [0, 0],
        [3, 0.02],
        [14, 0.03],
        [17, 0.08],
        [22.8, 0.07],
        [23.2, 0],
      ],
    },
    outside,
  );
  const siren = tone("sawtooth", 435, 8.2, 24);
  for (let t = 8.2, high = false; t < 23; t += 0.62, high = !high)
    siren.frequency.setValueAtTime(high ? 580 : 435, t);
  siren.frequency.setValueAtTime(435, 23);
  siren.frequency.linearRampToValueAtTime(180, 24);
  send(
    chain(
      siren,
      filter("bandpass", 900, 0.8),
      envelope([
        [8.2, 0],
        [12, 0.05],
        [20, 0.075],
        [23, 0.06],
        [24, 0],
      ]),
    ),
    outside,
  );
  // Shoes on asphalt: running, then one foot that drags.
  const tap = (at, level, f = 1500) =>
    send(
      chain(
        air(white, at, at + 0.07),
        filter("bandpass", f, 1.2),
        envelope([
          [at, 0],
          [at + 0.004, level],
          [at + 0.06, 0],
        ]),
      ),
      outside,
    );
  // Every strike of the picture has its own, and they cross the street.
  const pavement = placed((t) => {
    const [x, , z] = RUN.at(Math.min(Math.max(t - CUES.runner, 0), 4.4));
    return [x + 2.87, z - 0.5];
  });
  const STRIKES = [0.77, 1.07, 1.42, 1.73, 3.25, 3.58];
  RUN.strikes(0.1, 4.3).forEach((s, i) => {
    const near = Math.exp(-(((s - 1.9) / 1.5) ** 2));
    play(
      "course",
      CUES.runner + s - 0.03,
      {
        offset: STRIKES[i % STRIKES.length] - 0.03,
        length: 0.27,
        level: 0.35 + 1.25 * near,
        points: [
          [0, 0.4],
          [0.03, 1],
          [0.2, 0.6],
          [0.27, 0],
        ],
      },
      pavement,
      street,
    );
  });
  // One step and one scrape for each cycle of his walk; the last one dies out.
  [1.2, 1.3, 1.16, 1.06].forEach((rate, k) =>
    play(
      "pas-traine-2",
      CUES.walker + k * LIMP.period - 0.06,
      { level: [0.8, 0.9, 0.95, 0.7][k], rate, length: k < 3 ? 1.42 : 0.9 },
      outside,
    ),
  );
  // Hazard relay, just audible at the window.
  for (let k = Math.ceil(32 * 1.35); k / 1.35 < 50; k += 0.5)
    tap(k / 1.35, 0.07, 2600);

  /* ---- Mains, headlights -------------------------------------------- */
  for (const at of [CUES.blackout - 0.42, CUES.blackout - 0.16, CUES.blackout])
    click(at, 0.5);
  thump(0.02, 70, 30, 1.2, 0.8, [master, space]);
  play("coupure", CUES.blackout, { level: 0.6 }, master, room);
  thump(CUES.blackout, 105, 27, 1.5, 0.9);
  click(CUES.dark, 0.3, [outside]);
  thump(CUES.dark, 70, 30, 1.1, 0.5);
  click(CUES.relit, 0.3, [outside]);

  /* ---- The System ---------------------------------------------------- */
  appear(CUES.system, [587.3, 880, 1318.5], 0.11);
  appear(CUES.profile, [659.3, 987.8], 0.08);
  glass(CUES.touch, 1760, 0.09, 1.6);
  appear(CUES.quest, [440, 554.4, 830.6], 0.12);
  hum(CUES.system, 24, 0.012);
  hum(CUES.quest, CUES.knock + 0.15, 0.016);
  // Eyes shut: the world goes, the System stays.
  hum(CUES.shut + 0.2, CUES.shut + 1.5, 0.045);
  // The countdown: one dry tick a second.
  for (let i = 1; i < 7; i++) {
    click(CUES.quest + 0.9 + i, 0.1, [master, space]);
    glass(CUES.quest + 0.9 + i, 2093, 0.012, 0.25);
  }

  /* ---- Doors --------------------------------------------------------- */
  // From the bedroom the first one comes through two doors.
  knock(CUES.knock, 0.7);
  knock(CUES.knock2 - 0.02, 1, "coup-2");
  play("chaine", CUES.knock2 + 0.02, { level: 0.9 }, landing, room);
  rattle(CUES.knock2, 13, 1);
  // Bedroom door.
  // The flat answers: a pipe, a glass, the length of the corridor.
  for (const [f, level] of [
    [96, 0.09],
    [187, 0.05],
    [412, 0.02],
  ])
    send(
      chain(
        tone("sine", f, CUES.knock, CUES.knock + 1.6),
        envelope([
          [CUES.knock + 0.02, 0],
          [CUES.knock + 0.06, level],
          [CUES.knock + 0.5, level * 0.35],
          [CUES.knock + 1.6, 0],
        ]),
      ),
      landing,
      stairs,
    );
  play("verrou", 62.45, { level: 0.7 }, master, room);
  play("grincement", 62.95, { level: 0.55, length: 1.5 }, master, room);
  // The landing: a foot that drags, then stops on the other side.
  play("pas-traine-2", 67.1, { level: 0.55, rate: 0.94 }, landing, stairs);
  play(
    "pas-traine-1",
    68.75,
    { level: 0.9, rate: 0.92, length: 1.7 },
    landing,
    stairs,
  );
  // Soles that settle: one, the other, and the weight that shifts.
  for (const [at, level] of [
    [CUES.shadow + 0.6, 0.2],
    [CUES.shadow + 1.25, 0.16],
    [CUES.shadow + 2.5, 0.09],
  ])
    play(
      "pas-traine-1",
      at,
      { level, rate: 1.25, offset: 0.3, length: 0.35 },
      landing,
      stairs,
    );
  // Its breath against the wood.
  play(
    "rale",
    70.7,
    {
      rate: 0.86,
      length: 6.7,
      level: 0.2,
      points: [
        [0, 0],
        [0.8, 0.7],
        [2.6, 0.5],
        [5, 0.9],
        [6.7, 1.5],
      ],
      tone: filter("lowpass", 1100),
    },
    landing,
    stairs,
  );
  // The handle: a dry spring, a stop, then all the way down.
  click(CUES.handle, 0.35, [landing, room]);
  play("serrure", CUES.handle + 0.28, { level: 0.9, rate: 0.7 }, landing, room);
  creak(CUES.handle + 0.3, 1.1, 24, 41, 0.12, [landing, room]);
  // It stops, and the spring shivers.
  click(CUES.handle + 1.32, 0.3, [landing, room]);
  rattle(CUES.handle + 1.32, 3, 0.25);
  rattle(CUES.handle + 0.1, 5, 0.4);
  play("poignee", 76.35, { level: 1.4, rate: 0.85 }, landing, room);
  creak(76.4, 0.9, 38, 66, 0.16, [landing, room]);
  // His thoughts: close, dry, a trace of space so they are not spoken aloud.
  for (const { start, voice } of CAPTIONS)
    play(voice, start, { level: 1.25 }, glue, thought);
  /* ---- Black --------------------------------------------------------- */
  thump(CUES.end, 74, 24, 2.4, 1.2, [master, stairs]);
  knock(CUES.end + 0.02, 1.1, "coup-2");
  return finish();
}

/** 0 calm – 1 terror: the pace of his heart. */
function heartAt(t) {
  return Math.min(1, Math.max(0.05, samplePov(t).fear));
}
