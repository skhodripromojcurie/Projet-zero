import { mix, noise } from "../animations/curves.js";
import { createFoley, footfalls } from "../pov/foley.js";
import { createMixer } from "../pov/mixer.js";
import { createThroats } from "../pov/throats.js";
import { CAPTIONS, CUES, DURATION } from "./cues.js";
import { pageTurns } from "./menu.js";
import { driftersAt, VARIANT } from "./people.js";
import { BOTTLE_AT, PHOTO_AT, SNACK_AT, TORCH_AT } from "./props.js";
import { gazeAt, pacedAt, pathAt, sampleEpisode } from "./timeline.js";

const SAMPLES = [
  "souffle",
  "coup-1",
  "coup-2",
  "pas-traine-1",
  "pas-traine-2",
  "pas",
  "draps",
  "alarme",
  "ville",
  "couloir",
  "cri-lointain",
  "chien",
  ...CAPTIONS.map(({ voice }) => voice),
];

export async function renderSoundtrack(rate = 44100) {
  const mixer = await createMixer({
    duration: DURATION,
    captions: CAPTIONS,
    samples: SAMPLES,
    gazeAt,
    front: [0, 1],
    rate,
  });
  const { master, glue, pink, white, random } = mixer;
  const { room, street, space, thought } = mixer;
  const { envelope, filter, air, tone, chain, send, play, placed } = mixer;
  const { creak, click, thump, breathe } = mixer;
  const { clang, step } = createFoley(mixer);
  const { voice } = createThroats(mixer);
  const C = CUES;
  const { end } = C;
  const at = (where) =>
    placed((t) => {
      const [x, , z] = typeof where === "function" ? where(t) : where;
      const [ex, , ez] = pathAt(t);
      return [x - ex, z - ez];
    });
  const veiled = (points, ...outputs) => {
    const node = filter("lowpass", points[0][1], 0.6);
    node.frequency.setValueAtTime(points[0][1], 0);
    for (const [t, f] of points.slice(1))
      node.frequency.linearRampToValueAtTime(f, t);
    send(node, ...outputs);
    return node;
  };
  const muffled = (cutoff, ...outputs) => veiled([[0, cutoff]], ...outputs);
  const bed = (name, points, output) =>
    play(name, 0, { length: end, points }, output);
  const rub = (t, length, colour, level, ...output) =>
    send(
      chain(
        air(white, t, t + length),
        filter("bandpass", colour, 1.6),
        envelope([
          [t, 0],
          [t + length * 0.3, level],
          [t + length * 0.55, level * 0.45],
          [t + length * 0.75, level * 0.8],
          [t + length, 0],
        ]),
      ),
      ...output,
    );
  const cloth = (t, level, length = 0.5, ...output) =>
    play("draps", t, { level, length }, ...(output.length ? output : [master]));
  /** While he reads the report the rest of the world lets go of him. */
  const hushed = (points) =>
    points.flatMap(([t, v]) => [[t, v * (t > 52 && t < 63.5 ? 0.3 : 1)]]);

  /* ---- The night, through a window ------------------------------------------------ */
  const pane = [
    [0, 620],
    [C.window, 700],
    [C.part, 850],
    [C.parted, 2100],
    [C.hide, 2100],
    [C.hide + 0.3, 800],
    [end, 700],
  ];
  const outside = veiled(pane, at([-9.5, 0, -30.9]), street);
  bed(
    "ville",
    hushed([
      [0, 0],
      [0.9, 0.2],
      [50, 0.2],
      [53, 0.2],
      [63, 0.2],
      [66, 0.22],
      [C.window, 0.24],
      [C.parted, 0.34],
      [C.hide, 0.34],
      [end, 0.2],
    ]),
    outside,
  );
  bed(
    "couloir",
    hushed([
      [0, 0],
      [1, 0.15],
      [50, 0.15],
      [53, 0.15],
      [63, 0.15],
      [66, 0.12],
      [end, 0.1],
    ]),
    master,
  );
  send(
    chain(
      air(pink, 0, end),
      filter("bandpass", 330, 0.7),
      envelope(
        hushed([
          [0, 0],
          [1.5, 0.3],
          [4, 0.14],
          [7.5, 0.34],
          [11, 0.12],
          [16, 0.3],
          [21, 0.13],
          [27, 0.26],
          [33, 0.12],
          [39, 0.28],
          [45, 0.12],
          [50, 0.2],
          [53, 0.16],
          [62.5, 0.16],
          [67, 0.28],
          [72, 0.18],
          [76, 0.3],
          [end, 0.16],
        ]),
      ),
    ),
    outside,
  );
  // A horn somebody leans on, blocks away, then no longer.
  for (const [f, level] of [
    [392, 0.05],
    [494, 0.04],
  ])
    send(
      chain(
        tone("sawtooth", f, 2.0, 4.9),
        filter("lowpass", 1200, 0.7),
        envelope([
          [2.0, 0],
          [2.08, level],
          [2.5, level],
          [2.56, 0],
          [3.0, 0],
          [3.05, level],
          [4.7, level * 0.9],
          [4.85, 0],
        ]),
      ),
      muffled(520, at([40, 0, -75]), street),
    );
  play(
    "cri-lointain",
    13.0,
    { level: 0.2, rate: 0.9 },
    muffled(700, at([35, 0, 20]), street),
  );
  play("chien", 35.4, { level: 0.14 }, muffled(700, at([40, 0, -20]), street));
  play(
    "alarme",
    0,
    {
      length: end,
      points: [
        [0, 0.007],
        [50, 0.006],
        [54, 0.001],
        [end, 0.004],
      ],
    },
    muffled(700, at([40, 0, -70]), street),
  );
  // A window gives way somewhere.
  for (let i = 0; i < 9; i++)
    clang(
      28.3 + 0.05 * i + 0.05 * random(),
      0.05 * (0.4 + random()),
      2100 + 2400 * random(),
      0.2,
      muffled(1300, at([10, 0, -60]), street),
    );
  // The building settles.
  for (const t of [20.6, 45.8]) creak(t, 0.5, 96, 84, 0.03, [room]);

  /* ---- His dinner -------------------------------------------------------------------- */
  const crackle = (t, length, level, out) => {
    for (let i = 0; i < length * 26; i++) {
      const u = t + length * random();
      send(
        chain(
          air(white, u, u + 0.03),
          filter("bandpass", 3200 + 3600 * random(), 2.4),
          envelope([
            [u, 0],
            [u + 0.002, level * (0.3 + random())],
            [u + 0.028, 0],
          ]),
        ),
        out,
      );
    }
  };
  crackle(0.5, 0.4, 0.22, master);
  crackle(C.tear, 0.24, 0.6, master);
  crackle(C.tear + 0.43, 0.3, 0.66, master);
  rub(C.tear + 0.02, 0.2, 4200, 0.2, master);
  // The bite, then the chewing, heard from inside.
  click(C.bite + 0.02, 0.5, [master]);
  rub(C.bite, 0.1, 1500, 0.3, master);
  for (let i = 0; i < 9; i++) {
    const t = C.bite + 0.5 + 0.33 * i + 0.05 * random();
    if (t < C.drink - 0.45 || t > C.drunk) {
      rub(t, 0.13, 620 + 420 * random(), 0.17 - 0.012 * i, master);
      thump(t + 0.02, 150, 85, 0.07, 0.11, [master]);
    }
  }
  const table = at([BOTTLE_AT[0], 0, BOTTLE_AT[2]]);
  rub(C.grab, 0.16, 2100, 0.16, table, room);
  click(C.grab + 0.05, 0.3, [table, room]);
  for (let i = 0; i < 3; i++) {
    const t = C.drink + 0.12 + 0.3 * i;
    thump(t, 250, 125, 0.11, 0.42, [master]);
    thump(t + 0.06, 330, 190, 0.06, 0.16, [master]);
    send(
      chain(
        tone("sine", 320 + 70 * i, t + 0.08, t + 0.2),
        envelope([
          [t + 0.08, 0],
          [t + 0.11, 0.05],
          [t + 0.2, 0],
        ]),
      ),
      master,
    );
  }
  rub(C.drunk - 0.05, 0.3, 700, 0.12, master);
  thump(C.stand, 175, 95, 0.12, 0.42, [table, room]);
  click(C.stand, 0.3, [table, room]);
  const plate = at([SNACK_AT[0], 0, SNACK_AT[2]]);
  crackle(C.drop - 0.05, 0.16, 0.24, plate);
  thump(C.drop, 210, 120, 0.06, 0.16, [plate]);

  /* ---- The photo ----------------------------------------------------------------------- */
  const frame = at([PHOTO_AT[0], 0, PHOTO_AT[2]]);
  click(C.photo + 0.04, 0.3, [frame, room]);
  rub(C.photo + 0.03, 0.22, 1500, 0.1, frame);
  rub(12.9, 0.4, 2300, 0.05, master);
  thump(C.laid, 190, 100, 0.09, 0.34, [frame, room]);
  click(C.laid + 0.05, 0.35, [frame, room]);

  /* ---- Adam ------------------------------------------------------------------------------- */
  for (const breath of [
    [0.3, 1.2, 0.4],
    [3.4, 0.5, 0.3],
    [6.1, 0.8, 0.5],
    [8.7, 1.0, 0.34],
    [10.4, 1.1, 0.34],
    // The one he needed.
    [13.7, 1.5, 0.85],
    [16.6, 1.0, 0.34],
    [19.4, 1.2, 0.32],
    [22.3, 1.2, 0.3],
    [27.0, 1.2, 0.32],
    [30.0, 1.2, 0.3],
    [35.0, 1.1, 0.32],
    [40.2, 1.2, 0.3],
    [43.2, 1.2, 0.3],
    [46.2, 1.1, 0.34],
    [50.3, 1.2, 0.36],
    [53.2, 1.2, 0.42],
    [55.4, 0.7, 0.55],
    [60.4, 1.6, 0.95],
    [63.9, 1.0, 0.4],
    [C.scrape + 0.3, 0.5, 0.65],
    [67.0, 0.7, 0.5],
    [68.7, 0.7, 0.5],
    [70.0, 0.7, 0.5],
    [71.5, 0.8, 0.45],
    [73.0, 0.8, 0.42],
    [75.5, 0.7, 0.4],
    [C.turned - 0.3, 0.4, 0.9],
    [C.hide + 0.3, 0.45, 1.0],
  ])
    breathe(...breath);
  cloth(0.15, 0.4);
  cloth(C.grab - 0.45, 0.35);
  cloth(C.photo - 0.4, 0.35);
  cloth(14.3, 0.3, 0.7);
  cloth(C.rise, 0.6, 0.6);
  creak(C.rise + 0.25, 0.4, 150, 110, 0.05, [master, room]);
  cloth(C.dark + 0.1, 0.55, 0.6);
  creak(C.dark + 0.15, 0.5, 120, 150, 0.06, [master, room]);
  const iron = at([-12.4, 0, -31.9]);
  clang(C.bar + 0.03, 0.15, 700, 0.5, iron, room);
  rub(C.bar + 0.02, 0.18, 900, 0.16, iron);
  for (let count = 0, t = 60; t < end; t += 1 / 60) {
    const steps = Math.floor(pacedAt(t));
    if (t < C.dark + 0.1) count = steps;
    if (steps <= count) continue;
    count = steps;
    const hard =
      (0.55 + 0.2 * noise(count, 9)) * mix(0.6, 1.4, t > C.hide ? 1 : 0);
    play(
      "pas",
      t - 0.02,
      { offset: 0.4 * (count % 6), length: 0.32, level: 0.5 * hard, rate: 0.9 },
      master,
      room,
    );
    step(t, 0.08 * hard, 420, master, room);
    thump(t, 92, 46, 0.16, 0.4 * hard, [master]);
    creak(t + 0.04, 0.2, 128, 110, 0.025, [master, room]);
  }
  for (let t = 0.2; t < end - 0.1;) {
    const { fear } = sampleEpisode(t);
    for (const [offset, level] of [
      [0, 1],
      [0.17 - 0.04 * fear, 0.6],
    ])
      thump(t + offset, 78, 38, 0.2, level * 0.42 * Math.max(0, fear - 0.3));
    t += 0.95 - 0.42 * fear;
  }
  for (const { voice: name, start } of CAPTIONS)
    play(name, start, { level: 1.3 }, glue, start < 9 ? room : thought);

  /* ---- What woke him from the numbers ------------------------------------------------------ */
  const far = muffled(1500, at([-3, 0, -28]), street);
  rub(C.scrape, 0.62, 520, 0.8, far);
  rub(C.scrape + 0.08, 0.5, 1150, 0.4, far);
  creak(C.scrape, 0.6, 180, 235, 0.16, [far]);
  clang(C.metal, 0.55, 330, 1.2, far);
  clang(C.metal + 0.19, 0.3, 410, 0.9, far);
  clang(C.metal + 0.33, 0.18, 365, 0.8, far);
  thump(C.metal, 120, 60, 0.25, 0.7, [far]);
  click(C.dark, 0.9, [at([TORCH_AT[0], 0, TORCH_AT[2]]), room]);
  // Rings on a rail, cloth in his fingers.
  const curtain = at([-10.25, 0, -31.2]);
  for (let i = 0; i < 7; i++)
    click(C.part + 0.08 + 0.12 * i + 0.05 * random(), 0.16 * (0.5 + random()), [
      curtain,
      room,
    ]);
  cloth(C.part, 0.5, 0.8, curtain);
  cloth(C.hide, 1.0, 0.5, curtain, master);
  for (let i = 0; i < 5; i++)
    click(C.hide + 0.05 + 0.03 * i, 0.3 * (0.5 + random()), [curtain, room]);
  cloth(C.hide + 0.12, 0.8, 0.5);

  /* ---- Them, below ------------------------------------------------------------------------------ */
  const throats = ["striped", "woman", "bald"];
  const calls = [
    (v) => (v.moan(69.3, 1.1, 1.0), v.rattle(74.2, 0.8, 0.9)),
    (v) => (v.whistle(71.2, 0.9, 1.0), v.moan(75.6, 1.0, 0.8)),
    (v) => (v.rattle(67.9, 0.9, 1.0), v.moan(72.7, 1.2, 1.1)),
  ];
  driftersAt.forEach((stateAt, i) => {
    let place = [-4, 0, -30];
    const out = veiled(
      pane,
      at((t) => (place = stateAt(t)?.position ?? place)),
      street,
    );
    calls[i](voice(throats[i], out));
    for (const t of footfalls(stateAt, C.part, end))
      play(
        random() > 0.5 ? "pas-traine-1" : "pas-traine-2",
        t,
        { level: 0.8, length: 0.42, rate: 0.9 + 0.2 * random() },
        out,
      );
  });
  // The other one makes no noise at all; only, when it turns, its neck.
  const still = veiled(pane, at([VARIANT.x, 0, VARIANT.z]), street);
  for (const [t, level] of [
    [C.turn + 0.2, 0.8],
    [C.turn + 0.62, 1.1],
    [C.turn + 0.95, 0.9],
  ])
    click(t, level, [still, room]);

  /* ---- The System --------------------------------------------------------------------------------- */
  const note = (t, f, level, length) =>
    send(
      chain(
        tone("sine", f, t, t + length),
        envelope([
          [t, 0],
          [t + 0.008, level],
          [t + length * 0.25, level * 0.35],
          [t + length, 0],
        ]),
      ),
      master,
      space,
    );
  const signal = (t, notes, level = 0.04, gap = 0.11) =>
    notes.forEach((f, i) => note(t + gap * i, f, level, 1.1));
  for (const { t, page, moved } of pageTurns()) {
    if (moved) note(t, 1244.5, 0.013, 0.16);
    else if (t === C.menu) signal(t, [493.9, 740, 987.8], 0.034);
    else if (page === "report") signal(t, [293.7, 220], 0.05, 0.3);
    else if (!page) signal(t, [392, 293.7], 0.026);
    else signal(t, page === "menu" ? [659.3] : [659.3, 880], 0.02, 0.08);
  }
  // Each number lands lower than the last.
  for (const [t, f] of [
    [C.people, 196],
    [C.alive, 185],
    [C.ill, 155.6],
    [C.dead, 110],
  ]) {
    note(t, f, 0.085, 2.2);
    thump(t, 62, 34, 0.9, 0.38, [master, space]);
  }
  signal(C.label, [440, 466.2], 0.04, 0.16);

  const under = (notes, points) => {
    for (const [f, level] of notes)
      send(
        chain(
          tone("sawtooth", f, 0, end),
          filter("lowpass", 200, 1),
          envelope(points.map(([t, v]) => [t, v * level])),
        ),
        master,
        space,
      );
  };
  under(
    [
      [49, 0.1],
      [73.6, 0.045],
    ],
    [
      [0, 0],
      [50, 0],
      [56, 0.6],
      [62, 0.7],
      [64.6, 0.1],
      [66, 0.4],
      [72, 0.6],
      [C.label, 0.8],
      [C.turn, 1.0],
      [C.turned, 1.7],
      [C.hide + 0.1, 0.5],
      [end, 0],
    ],
  );
  thump(end, 74, 26, 1.0, 0.3, [master, space]);
  return mixer.finish();
}
