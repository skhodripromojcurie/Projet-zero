import { mix, noise } from "../animations/curves.js";
import { createFoley, footfalls } from "../pov/foley.js";
import { createThroats } from "../pov/throats.js";
import { createMixer } from "../pov/mixer.js";
import { BLOWS, CAPTIONS, CUES, DURATION } from "./cues.js";
import { manAt, thirdAt, trappedHead, womanAt } from "./people.js";
import { DRAWER_AT, EXIT_X, INNER, knocks, ON_STOOL } from "./props.js";
import { bagAt, gazeAt, pacedAt, pathAt, sampleEpisode } from "./timeline.js";

const SAMPLES = [
  "souffle",
  "coup-1",
  "coup-2",
  "pas-traine-1",
  "pas-traine-2",
  "pas",
  "grincement",
  "draps",
  "alarme",
  "soupir",
  "ville",
  "couloir",
  "cri-lointain",
  ...CAPTIONS.map(({ voice }) => voice),
];

export async function renderSoundtrack(rate = 44100) {
  const mixer = await createMixer({
    duration: DURATION,
    captions: CAPTIONS,
    samples: SAMPLES,
    gazeAt,
    front: [-1, 0],
    rate,
  });
  const { master, glue, pink, white, random } = mixer;
  const { room, street, space, thought } = mixer;
  const { envelope, filter, air, tone, chain, send, play, placed } = mixer;
  const { creak, click, thump, breathe } = mixer;
  const { clang, step, carton } = createFoley(mixer);
  const { voice } = createThroats(mixer);
  const C = CUES;
  const { end } = C;

  const at = (where) =>
    placed((t) => {
      const [x, , z] = typeof where === "function" ? where(t) : where;
      const [ex, , ez] = pathAt(t);
      return [x - ex, z - ez];
    });
  const muffled = (cutoff, ...outputs) => {
    const node = filter("lowpass", cutoff, 0.6);
    send(node, ...outputs);
    return node;
  };
  /** A filter that opens and closes: glass, then no glass, then a door. */
  const veiled = (points, ...outputs) => {
    const node = filter("lowpass", points[0][1], 0.6);
    node.frequency.setValueAtTime(points[0][1], 0);
    for (const [t, f] of points.slice(1))
      node.frequency.linearRampToValueAtTime(f, t);
    send(node, ...outputs);
    return node;
  };
  const bed = (name, points, output, options) =>
    play(name, 0, { length: end, points, ...options }, output);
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

  /* ---- The place -------------------------------------------------------------- */
  bed(
    "couloir",
    [
      [0, 0.1],
      [C.break, 0.1],
      [C.latched, 0.1],
      [C.push, 0.16],
      [C.shoulder, 0.16],
      [C.out, 0.03],
      [end, 0.02],
    ],
    master,
  );
  const window = at([-14.9, 0, -2.9]);
  // The street comes in with the glass; the storeroom's door shuts it out.
  bed(
    "ville",
    [
      [0, 0.1],
      [C.break, 0.1],
      [C.break + 0.2, 0.34],
      [C.slam + 0.3, 0.3],
      [C.latched, 0.05],
      [C.burst, 0.04],
      [C.shoulder, 0.05],
      [C.out, 0.17],
      [C.yard, 0.13],
      [end, 0.1],
    ],
    veiled(
      [
        [0, 1300],
        [C.break, 1300],
        [C.break + 0.15, 7000],
        [C.slam + 0.4, 6000],
        [C.latched, 700],
        [C.shoulder, 900],
        [C.out, 5200],
        [end, 5200],
      ],
      master,
      room,
    ),
  );
  play(
    "alarme",
    0,
    {
      length: end,
      points: [
        [0, 0.022],
        [C.break, 0.024],
        [C.break + 0.2, 0.07],
        [C.latched, 0.008],
        [C.shoulder, 0.01],
        [C.out, 0.035],
        [end, 0.03],
      ],
    },
    muffled(1500, at([-11, 0, -40]), street),
  );
  send(
    chain(
      air(pink, 0, end),
      filter("bandpass", 420, 0.7),
      envelope([
        [0, 0.05],
        [C.break, 0.05],
        [C.break + 0.4, 0.15],
        [C.latched, 0.03],
        [C.shoulder, 0.03],
        [C.out + 0.2, 0.16],
        [C.yard, 0.1],
        [76, 0.13],
        [end, 0.08],
      ]),
    ),
    master,
    street,
  );

  /* ---- Glass --------------------------------------------------------------------- */
  const pane = at([-14.92, 0, -2.9]);
  const ring = (t, f, level, length, ...output) =>
    send(
      chain(
        tone("sine", f, t, t + length),
        envelope([
          [t, 0],
          [t + 0.0015, level],
          [t + length * 0.2, level * 0.3],
          [t + length, 0],
        ]),
      ),
      ...output,
    );
  /** A crack running: dry ticks, very fast, each on its own note. */
  const split = (t, length, level) => {
    const count = Math.round(8 + 46 * length);
    for (let i = 0; i < count; i++) {
      const u = i / count;
      const when = t + length * u ** 1.5 + 0.008 * random();
      click(when, level * (1 - 0.6 * u) * (0.3 + 0.9 * random()), [pane, room]);
      if (i % 3 === 0)
        ring(
          when,
          2600 + 4200 * random(),
          0.05 * level * (0.4 + random()),
          0.05 + 0.07 * random(),
          pane,
          room,
        );
    }
  };
  const blow = (t, level) => {
    play(
      "coup-2",
      t,
      { level: 1.15 * level, rate: 0.92 + 0.12 * random() },
      pane,
      room,
      street,
    );
    thump(t, 126, 56, 0.5, 1.05 * level, [pane, master]);
    for (const [f, length] of [
      [212, 0.6],
      [335, 0.45],
      [548, 0.35],
    ])
      send(
        chain(
          tone("triangle", f * (0.97 + 0.06 * random()), t, t + length),
          envelope([
            [t, 0],
            [t + 0.004, 0.12 * level],
            [t + length, 0],
          ]),
        ),
        pane,
        room,
      );
    for (let k = 0; k < 6; k++)
      clang(
        t + 0.03 + 0.045 * k,
        (0.1 * level) / (1 + k * 0.5),
        1500,
        0.2,
        pane,
      );
  };
  for (const [i, [t, force]] of BLOWS.entries()) {
    if (t >= C.break) break;
    blow(t, 0.3 + 0.75 * force);
    // The cracks follow, longer each time.
    split(
      t + 0.03,
      0.08 + 0.012 * i + 0.1 * force * (t > 24 ? 1.5 : 1),
      0.13 + 0.03 * force + 0.006 * i,
    );
  }
  // The first one: everybody knows that sound.
  split(C.hit + 0.02, 0.34, 0.5);
  ring(C.hit + 0.02, 3120, 0.16, 0.5, pane, room);
  // Left alone, it goes on by itself.
  for (const [t, level] of [
    [4.1, 0.12],
    [6.2, 0.07],
    [12.2, 0.07],
    [18.1, 0.09],
    [21.0, 0.09],
    [23.5, 0.11],
    [26.5, 0.13],
    [28.75, 0.34],
    [30.7, 0.15],
    [32.9, 0.24],
    [34.4, 0.22],
    [35.2, 0.28],
    [35.9, 0.3],
    [36.4, 0.36],
    [36.6, 0.4],
  ])
    split(t, 0.16 + 0.3 * level, level);
  // It bends in its frame.
  creak(C.step - 0.3, 1.1, 70, 96, 0.08, [pane, room]);
  creak(35.3, 1.35, 82, 150, 0.16, [pane, room]);
  /** A pane that goes: pressure, a wall of noise, then a rain of pieces. */
  const shatter = (t, level, seconds) => {
    thump(t, 150, 42, 0.5, 1.5 * level, [pane, master]);
    play("coup-2", t, { level: 1.3 * level, rate: 1.25 }, pane, room, street);
    for (const [f, q, gain, length] of [
      [1500, 0.7, 0.9, 0.28],
      [4300, 0.8, 0.95, 0.5],
      [8200, 1, 0.5, 0.75],
    ])
      send(
        chain(
          air(white, t, t + length),
          filter("bandpass", f, q),
          envelope([
            [t, 0],
            [t + 0.003, gain * level],
            [t + length * 0.25, gain * level * 0.32],
            [t + length, 0],
          ]),
        ),
        pane,
        room,
      );
    for (let i = 0; i < 150 * level; i++) {
      const u = random();
      const when = t + 0.02 + seconds * u ** 1.8;
      const big = random() < 0.16;
      ring(
        when,
        (big ? 1300 : 2400) + (big ? 1500 : 5200) * random(),
        (big ? 0.11 : 0.045) * level * (0.4 + random()) * (1 - 0.6 * u),
        big ? 0.25 + 0.3 * random() : 0.05 + 0.16 * random(),
        pane,
        room,
      );
      if (i % 2) click(when, 0.14 * level * random(), [pane, room]);
    }
  };
  shatter(C.break, 1, 1.5);
  shatter(C.second_pane, 0.7, 1.6);
  for (const t of [38.2, 38.9, 39.6, 40.3, 40.9])
    for (let k = 0; k < 6; k++)
      ring(
        t + 0.3 * random(),
        2600 + 4800 * random(),
        0.03 * random(),
        0.09,
        pane,
        room,
      );

  /* ---- Them --------------------------------------------------------------------------- */
  const veil = [
    [0, 1500],
    [C.break, 1500],
    [C.break + 0.1, 9000],
    [C.slam + 0.3, 8000],
    [C.latched, 750],
    [C.burst, 850],
    [C.burst + 0.15, 9000],
    [C.out, 7000],
    [C.closed, 650],
    [end, 650],
  ];
  const throat = (stateAt, rest) => {
    let place = rest;
    return veiled(
      veil,
      at((t) => (place = stateAt(t)?.position ?? place)),
      room,
    );
  };
  const her = throat(womanAt, [-14.4, 0, -2.4]);
  const him = throat(manAt, [-14.4, 0, -3.7]);
  const other = throat(thirdAt, [-14.4, 0, -3.0]);
  const woman = voice("woman", her);
  const man = voice("striped", him);
  const third = voice("bald", other);
  woman.effort(C.hit - 0.06, 0.4, 0.9);
  man.moan(1.9, 0.9, 0.8);
  woman.whistle(4.5, 0.8, 0.5);
  man.effort(C.call - 0.05, 0.4, 0.8);
  third.moan(13.2, 1.1, 0.6);
  woman.moan(16.4, 1.2, 0.55);
  man.rattle(19.8, 0.9, 0.5);
  third.effort(24.25, 0.4, 0.6);
  woman.growl(26.2, 0.9, 0.55);
  man.effort(28.45, 0.4, 0.8);
  third.moan(29.9, 1.1, 0.7);
  woman.moan(31.3, 1.0, 0.8);
  man.growl(33.9, 1.1, 0.8);
  woman.effort(35.55, 0.4, 1.0);
  third.effort(36.2, 0.4, 0.9);
  woman.gasp(C.break + 0.2, 0.5, 0.9);
  woman.effort(C.break + 1.1, 0.5, 1.1);
  man.alarm(38.35, 1.0, 0.8);
  third.growl(39.6, 1.2, 0.8);
  woman.growl(40.3, 0.9, 1.0);
  woman.effort(C.rack - 0.03, 0.4, 1.1);
  man.moan(42.9, 0.9, 1.0);
  woman.effort(44.15, 0.5, 1.1);
  for (const [i, t] of knocks.entries()) {
    (i % 2 ? man : woman).effort(t - 0.07, 0.35, 0.9);
    if (i % 3 === 1) woman.growl(t + 0.5, 0.9, 0.7);
  }
  woman.alarm(C.burst + 0.15, 0.9, 1.0);
  man.growl(C.burst + 1.0, 1.0, 1.0);
  woman.effort(C.out - 0.3, 0.4, 1.1);
  man.effort(C.blow - 0.05, 0.4, 1.0);
  woman.moan(73.6, 1.1, 0.8);
  man.rattle(75.9, 0.9, 0.6);
  woman.effort(C.last - 0.05, 0.4, 1.0);
  for (const [stateAt, out, from, to] of [
    [womanAt, her, 40.9, C.latched],
    [manAt, him, 41.0, C.latched + 1],
    [womanAt, her, C.burst, C.closed - 0.3],
    [manAt, him, C.burst + 0.3, C.closed - 0.3],
  ])
    for (const t of footfalls(stateAt, from, to)) {
      play(
        "pas-traine-1",
        t,
        { level: 1.0, length: 0.4, rate: 1.1 + 0.2 * random() },
        out,
      );
      thump(t, 110, 50, 0.14, 0.35, [out]);
    }
  // She lands on tiles and glass.
  const floor = at([-15.9, 0, -2.3]);
  play("coup-1", C.break + 1.13, { level: 1.1, rate: 0.75 }, floor, room);
  thump(C.break + 1.13, 105, 42, 0.35, 1.1, [floor, room]);
  for (let t = C.break + 1.9; t < 40.6; t += 0.23 + 0.2 * random())
    rub(t, 0.2, 3600, 0.09, floor, room);
  // His feet over the sill, in what is left of it.
  for (const t of [38.6, 39.3, 40.2, 40.9]) {
    thump(t, 130, 60, 0.18, 0.5, [pane, room]);
    for (let k = 0; k < 7; k++)
      ring(
        t + 0.12 * random(),
        2200 + 3800 * random(),
        0.05 * random(),
        0.12,
        pane,
        room,
      );
  }
  const shelf = at([-16.9, 0, -0.3]);
  play("coup-1", C.rack, { level: 1.2, rate: 1.05 }, shelf, room);
  clang(C.rack, 0.3, 340, 0.9, shelf, room);
  clang(C.rack + 0.14, 0.14, 520, 0.6, shelf, room);
  for (let i = 0; i < 11; i++) {
    const t = C.rack + 0.55 + 0.055 * i + 0.05 * random();
    rub(t - 0.25, 0.22, 2600, 0.1, shelf, room);
    send(
      chain(
        air(white, t, t + 0.05),
        filter("bandpass", 1300 + 900 * random(), 1),
        envelope([
          [t, 0],
          [t + 0.002, 0.34],
          [t + 0.045, 0],
        ]),
      ),
      shelf,
      room,
    );
  }

  /* ---- Adam ------------------------------------------------------------------------------ */
  for (const breath of [
    [C.hit + 0.08, 0.5, 1.0],
    [2.2, 0.9, 0.5],
    [5.1, 1.1, 0.4],
    [6.8, 0.7, 0.3],
    [C.call + 0.12, 0.45, 0.8],
    [11.6, 1.0, 0.4],
    [13.4, 1.0, 0.36],
    [15.2, 1.1, 0.34],
    [18.2, 1.3, 0.28],
    [21.8, 1.2, 0.3],
    [24.35, 0.4, 0.4],
    [25.8, 0.9, 0.34],
    [27.9, 0.9, 0.36],
    [30.0, 0.9, 0.4],
    [31.6, 0.9, 0.4],
    [34.5, 1.0, 0.45],
    [35.8, 0.8, 0.55],
    [38.5, 0.6, 0.9],
    [39.5, 0.6, 0.85],
    [44.6, 0.45, 0.9],
    [46.1, 0.55, 0.85],
    [47.0, 0.55, 0.8],
    [47.9, 0.55, 0.8],
    [48.9, 0.7, 0.75],
    [49.8, 0.6, 0.6],
    [51.5, 0.7, 0.55],
    [C.brake + 0.08, 0.5, 1.1],
    [53.9, 0.8, 0.7],
    [55.1, 0.9, 0.55],
    [58.7, 1.1, 0.4],
    [61.9, 0.8, 0.45],
    [C.grab + 0.06, 0.4, 1.1],
    [64.4, 0.6, 0.7],
    [65.4, 0.6, 0.7],
    [67.05, 0.4, 0.7],
    [69.5, 0.5, 0.9],
    [70.9, 0.6, 0.9],
    [72.2, 0.8, 0.9],
    [73.2, 1.0, 0.75],
    [74.4, 0.6, 0.5],
    [78.3, 0.5, 0.35],
  ])
    breathe(...breath);
  for (const [t, length, level] of [
    [C.hit + 0.05, 0.5, 0.5],
    [C.back, 0.7, 0.3],
    [C.break + 0.05, 0.6, 0.8],
    [C.slam, 0.5, 0.5],
    [C.brake, 0.5, 0.6],
    [C.grab, 0.5, 0.7],
    [C.shoulder - 0.05, 0.5, 0.9],
    [C.closed - 0.3, 0.5, 0.5],
  ])
    play("draps", t, { level, length }, master, room);
  for (let count = 0, t = 0; t < end; t += 1 / 60) {
    if (Math.floor(pacedAt(t)) <= count) continue;
    count = Math.floor(pacedAt(t));
    const fast = Math.hypot(
      ...pathAt(t + 0.05).map((v, i) => v - pathAt(t - 0.05)[i]),
    );
    const hard =
      (0.7 + 0.25 * noise(count, 9)) * mix(0.7, 1.35, Math.min(1, fast / 0.24));
    const space = t > C.out ? street : room;
    play(
      "pas",
      t - 0.02,
      { offset: 0.4 * (count % 6), length: 0.32, level: 0.6 * hard, rate: 1.1 },
      master,
      space,
    );
    step(t, 0.11 * hard, t > C.out ? 800 : 1100, master, space);
    thump(t, 105, 46, 0.16, 0.28 * hard, [master]);
    // Pieces of glass under his soles, near the counter.
    if (t > C.break && t < 42)
      for (let k = 0; k < 4; k++)
        ring(
          t + 0.05 * random(),
          3000 + 3600 * random(),
          0.03,
          0.05,
          master,
          room,
        );
  }
  for (let t = 0.2; t < end - 0.15;) {
    const { fear } = sampleEpisode(t);
    for (const [offset, level] of [
      [0, 1],
      [0.17 - 0.04 * fear, 0.6],
    ])
      thump(t + offset, 78, 38, 0.2, level * 0.3 * Math.max(0, fear - 0.2));
    t += 0.95 - 0.42 * fear;
  }
  for (const { voice: name, start } of CAPTIONS)
    play(
      name,
      start,
      { level: 1.3 },
      glue,
      start > C.out ? street : start > 36 || start < 6 ? room : thought,
    );
  // The low growl: as close as they are.
  for (const [f, level] of [
    [55, 0.1],
    [82.6, 0.05],
  ])
    send(
      chain(
        tone("sawtooth", f, 0, end),
        filter("lowpass", 210, 1),
        envelope(
          [
            [0, 0.9],
            [6, 0.35],
            [20, 0.3],
            [28, 0.5],
            [C.break - 0.1, 1.1],
            [C.break + 0.1, 0.5],
            [C.turn, 0.9],
            [C.latched, 0.6],
            [C.brake, 0.9],
            [57, 0.4],
            [C.grab, 0.9],
            [C.out, 0.9],
            [C.yard, 0.2],
            [end, 0.25],
          ].map(([t, v]) => [t, v * level]),
        ),
      ),
      master,
      space,
    );

  /* ---- Things ------------------------------------------------------------------------------- */
  const bag = at((t) => bagAt(t).at);
  const crackle = (from, length, level, output, colour = 2600) => {
    for (let t = from; t < from + length; t += 0.012 + 0.05 * random())
      send(
        chain(
          air(white, t, t + 0.02, 3 * random()),
          filter("bandpass", colour + 3400 * random(), 5),
          envelope([
            [t, 0],
            [t + 0.001, level * (0.3 + random())],
            [t + 0.016, 0],
          ]),
        ),
        output,
        room,
      );
  };
  play(
    "draps",
    C.check - 0.05,
    { level: 0.5, length: 0.6, rate: 1.1 },
    bag,
    room,
  );
  crackle(7.1, 0.25, 0.2, bag);
  play("draps", C.take, { level: 0.9, length: 0.7, rate: 0.95 }, bag, room);
  for (const t of [C.lift + 0.3, 12.1, 13.0, 14.0]) {
    play("draps", t, { level: 0.35, length: 0.3, rate: 1.1 }, bag, room);
    thump(t + 0.05, 210, 130, 0.1, 0.12, [bag]);
  }
  // The bar on wood, then off it.
  const counter = at([-17.4, 0, -2.75]);
  clang(C.lay + 0.02, 0.34, 620, 0.8, counter, room);
  clang(C.lay + 0.09, 0.12, 640, 0.4, counter, room);
  thump(C.lay + 0.02, 170, 85, 0.15, 0.5, [counter, room]);
  rub(C.bar + 0.05, 0.25, 1900, 0.16, counter, room);
  clang(C.bar + 0.12, 0.16, 640, 0.7, counter, room);
  const stool = at(ON_STOOL);
  thump(C.set, 140, 66, 0.2, 0.55, [stool, room]);
  play(
    "draps",
    C.set - 0.02,
    { level: 0.9, length: 0.4, rate: 0.9 },
    stool,
    room,
  );
  creak(C.set + 0.04, 0.3, 130, 105, 0.05, [stool, room]);
  const drawer = at(DRAWER_AT);
  rub(C.pull + 0.02, 0.55, 620, 0.36, drawer, room);
  creak(C.pull + 0.05, 0.42, 150, 205, 0.08, [drawer, room]);
  thump(C.pull + 0.58, 190, 95, 0.12, 0.5, [drawer, room]);
  for (let k = 0; k < 8; k++)
    click(C.pull + 0.52 + 0.1 * random(), 0.16 * random(), [drawer, room]);
  // The kit: a tin box, a clasp, almost nothing inside.
  rub(C.kit, 0.2, 1500, 0.16, drawer, room);
  clang(C.kit + 0.06, 0.07, 1400, 0.25, drawer, room);
  click(C.open + 0.02, 0.5, [master, room]);
  clang(C.open + 0.03, 0.1, 2300, 0.14, master, room);
  creak(C.open + 0.08, 0.36, 240, 320, 0.035, [master, room]);
  crackle(19.7, 0.4, 0.06, master);
  clang(C.shut + 0.07, 0.16, 1700, 0.2, master, room);
  click(C.shut + 0.1, 0.6, [master, room]);
  const drop = (t, weight, f) => {
    play(
      "draps",
      t - 0.08,
      { level: 0.5, length: 0.35, rate: 1.1 },
      stool,
      room,
    );
    thump(t + 0.08, 160, 80, 0.14, 0.4 * weight, [stool, room]);
    if (f) clang(t + 0.08, 0.08 * weight, f, 0.2, stool, room);
  };
  drop(C.stow, 1.1, 1300);
  clang(C.first, 0.1, 1500, 0.2, drawer, room);
  for (let k = 0; k < 4; k++)
    click(C.first + 0.1 + 0.04 * k, 0.16, [drawer, room]);
  drop(C.first + 1.0, 1, 1100);
  clang(C.second, 0.09, 2100, 0.18, drawer, room);
  rub(C.second + 0.06, 0.14, 2400, 0.12, drawer, room);
  drop(C.second + 1.0, 0.7, 1900);
  crackle(C.third - 0.05, 0.35, 0.34, drawer, 3400);
  crackle(C.third + 0.75, 0.3, 0.3, stool, 3400);
  drop(C.third + 1.0, 0.6);
  for (let u = 0; u < 1; u += 0.0155) {
    const t = C.zip + 0.05 + (C.zipped - C.zip - 0.08) * u;
    const hard = Math.sin(Math.PI * Math.min(1, u + 0.08));
    send(
      chain(
        air(white, t, t + 0.014, 3 * random()),
        filter("bandpass", 2500 + 1900 * hard, 3.5),
        envelope([
          [t, 0],
          [t + 0.001, 0.34 * (0.35 + hard) * (0.7 + 0.5 * random())],
          [t + 0.012, 0],
        ]),
      ),
      stool,
      room,
    );
  }
  play(
    "draps",
    C.sling + 0.1,
    { level: 1.1, length: 1.0, rate: 0.9 },
    master,
    room,
  );
  clang(C.sling + 0.8, 0.05, 2200, 0.15, master);
  thump(C.slung - 0.1, 150, 70, 0.18, 0.5, [master]);

  /* ---- Doors ------------------------------------------------------------------------------------ */
  const inner = at([INNER.x, 0, -1.0]);
  rub(C.trip, 0.45, 800, 0.3, at([-20.3, 0, -1.3]), room);
  carton(C.trip + 0.03, 1.0, at([-20.3, 0, -1.2]), room);
  play("coup-2", C.latched - 0.02, { level: 1.1, rate: 0.95 }, inner, room);
  thump(C.latched - 0.02, 130, 50, 0.3, 1.1, [inner, room]);
  clang(C.latched + 0.01, 0.2, 700, 0.35, inner, room);
  for (const [i, t] of knocks.entries()) {
    play(
      i % 2 ? "coup-1" : "coup-2",
      t,
      { level: 1.1, rate: 0.85 + 0.15 * random() },
      inner,
      room,
    );
    thump(t, 120, 50, 0.28, 0.8, [inner, room]);
    clang(t + 0.03, 0.08, 620, 0.3, inner, room);
  }
  // Wood that gives.
  play("coup-2", C.burst, { level: 1.6, rate: 0.75 }, inner, room);
  for (let k = 0; k < 14; k++)
    click(C.burst + 0.12 * random(), 0.7 * random(), [inner, room]);
  creak(C.burst - 0.02, 0.3, 90, 190, 0.3, [inner, room]);
  play("coup-1", C.burst + 0.28, { level: 1.2, rate: 0.9 }, inner, room);
  const service = at([-24.36, 0, -1.6]);
  clang(C.push - 0.02, 0.1, 1200, 0.2, service, room);
  click(C.push + 0.05, 0.4, [service, room]);
  play(
    "grincement",
    C.push + 0.12,
    { level: 0.5, length: 1.0, rate: 1.05 },
    service,
    room,
  );
  creak(C.push + 0.15, 0.85, 70, 118, 0.12, [service, room]);
  play("coup-1", C.push + 1.05, { level: 0.5, rate: 0.9 }, service, room);

  /* ---- The one on the floor ------------------------------------------------------------------------ */
  const low = at(trappedHead);
  const dying = voice("thin", low, room);
  dying.rattle(51.2, 1.0, 0.7);
  dying.gasp(C.brake + 0.25, 0.6, 1.0);
  dying.moan(54.1, 1.2, 0.85);
  dying.rattle(55.7, 0.9, 0.6);
  dying.whistle(58.7, 0.9, 0.6);
  dying.moan(61.3, 0.9, 0.7);
  dying.effort(C.grab - 0.2, 0.5, 1.2);
  dying.growl(C.grab + 0.5, 1.0, 1.0);
  dying.moan(65.1, 1.2, 0.8);
  dying.gasp(67.9, 0.6, 0.6);
  const locker = at([-26.7, 0, -0.9]);
  for (const [t, level] of [
    [54.25, 0.12],
    [59.05, 0.14],
    [C.grab - 0.1, 0.24],
  ]) {
    creak(t, 0.45, 60, 84, level, [locker, room]);
    clang(t + 0.1, 0.5 * level, 310, 0.8, locker, room);
  }
  // Nails and palm on concrete, where his foot was.
  const hand = at([-25.1, 0, -1.25]);
  rub(C.grab - 0.3, 0.3, 1900, 0.3, hand, room);
  play("coup-1", C.grab, { level: 0.8, rate: 1.35 }, hand, room);
  rub(C.grab + 0.12, 0.35, 2600, 0.22, hand, room);

  /* ---- The System ------------------------------------------------------------------------------------- */
  const note = (t, f, level, length, type = "sine") =>
    send(
      chain(
        tone(type, f, t, t + length),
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
  for (const [i, f] of [587.3, 880].entries())
    note(C.quest + 0.12 * i, f, 0.04, 1.1);
  for (const [i, f] of [493.9, 739.9].entries())
    note(C.label + 0.09 * i, f, 0.04, 1.0);

  /* ---- The way out --------------------------------------------------------------------------------------- */
  const exit = at([EXIT_X, 0, -1.5]);
  clang(C.panic, 0.35, 480, 0.5, exit, room);
  thump(C.panic + 0.02, 150, 66, 0.2, 0.9, [exit, room]);
  clang(C.panic + 0.16, 0.2, 260, 0.9, exit, room);
  clang(C.panic + 0.62, 0.12, 520, 0.3, exit, room);
  play("coup-2", C.shoulder, { level: 1.5, rate: 0.85 }, exit, room, street);
  thump(C.shoulder, 130, 44, 0.45, 1.3, [exit, master]);
  clang(C.shoulder + 0.02, 0.4, 230, 1.2, exit, room);
  play(
    "grincement",
    C.shoulder + 0.12,
    { level: 0.9, length: 0.9, rate: 0.9 },
    exit,
    street,
  );
  creak(C.close + 0.15, 0.85, 120, 78, 0.16, [exit, street]);
  play("coup-2", C.closed - 0.01, { level: 1.3, rate: 0.8 }, exit, street);
  clang(C.closed, 0.36, 250, 1.1, exit, street);
  for (const [t, level] of [
    [C.blow, 1.35],
    [72.5, 0.8],
    [73.9, 0.55],
    [76.4, 0.45],
    [C.last, 1.5],
  ]) {
    play("coup-2", t, { level, rate: 0.72 }, exit, street);
    thump(t, 110, 44, 0.4, 0.9 * level, [exit, street]);
    clang(t + 0.01, 0.2 * level, 215, 1.0, exit, street);
  }
  // Too quiet out here: water in a gutter, a sheet of plastic, far voices.
  for (let t = C.out + 1.2; t < end; t += 0.85 + 0.5 * random())
    ring(t, 1500 + 700 * random(), 0.03, 0.06, at([-33, 0, -2.9]), street);
  rub(74.2, 1.2, 2100, 0.035, at([-32, 0, -9]), street);
  play(
    "cri-lointain",
    76.0,
    { level: 0.3, rate: 0.9 },
    muffled(900, at([-40, 0, -30]), street),
  );

  thump(end, 74, 26, 1.0, 0.3, [master, space]);
  return mixer.finish();
}
