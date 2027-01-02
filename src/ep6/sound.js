import { mix, noise } from "../animations/curves.js";
import { createFoley, footfalls } from "../pov/foley.js";
import { createMixer } from "../pov/mixer.js";
import { createThroats } from "../pov/throats.js";
import { FLAT, HOUSE } from "../environments/residence-plan.js";
import { CAPTIONS, CUES, DURATION } from "./cues.js";
import { cornerAt, hunterAt } from "./people.js";
import { chestAt, groundOf, MAN } from "./props.js";
import { gazeAt, pacedAt, pathAt, sampleEpisode } from "./timeline.js";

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
  "serrure",
  "poignee",
  "verrou",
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
    front: [0, -1],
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

  /* ---- Outside, then walls, then nothing much ---------------------------------- */
  const walls = [
    [0, 6500],
    [C.push + 0.4, 6500],
    [57.2, 2200],
    [60, 800],
    [C.inside, 520],
    [C.shut, 420],
    [end, 420],
  ];
  const outside = veiled(walls, master, street);
  bed(
    "ville",
    [
      [0, 0.0],
      [0.9, 0.2],
      [C.hear, 0.17],
      [C.corner, 0.1],
      [C.surge, 0.14],
      [C.found, 0.16],
      [C.push, 0.15],
      [C.stairs, 0.09],
      [C.shut, 0.07],
      [end, 0.07],
    ],
    outside,
  );
  bed(
    "couloir",
    [
      [0, 0],
      [C.push, 0],
      [57.5, 0.16],
      [C.inside, 0.14],
      [C.shut, 0.08],
      [end, 0.07],
    ],
    master,
  );
  // Wind down the street, in gusts that are never the same.
  send(
    chain(
      air(pink, 0, end),
      filter("bandpass", 380, 0.6),
      envelope([
        [0, 0],
        [1, 0.16],
        [3.2, 0.09],
        [6.1, 0.2],
        [9.4, 0.08],
        [13.5, 0.1],
        [17.5, 0.17],
        [C.surge, 0.08],
        [30, 0.1],
        [34.5, 0.2],
        [39, 0.08],
        [42.6, 0.15],
        [48, 0.07],
        [54, 0.14],
        [57.5, 0.05],
        [C.shut, 0.03],
        [end, 0.03],
      ]),
    ),
    outside,
  );
  // A car nobody came back to: the relay of its hazard lights.
  const hazard = at([-3.1, 0, -32.2]);
  for (let t = 0.02; t < C.push; t += 0.45)
    click(t, 0.05, [veiled(walls, hazard)]);
  play(
    "alarme",
    0,
    {
      length: end,
      points: [
        [0, 0.012],
        [20, 0.01],
        [56, 0.012],
        [62, 0.004],
        [end, 0.003],
      ],
    },
    muffled(900, at([40, 0, -70]), street),
  );
  play("chien", 6.3, { level: 0.16 }, muffled(1300, at([30, 0, 20]), street));
  play(
    "cri-lointain",
    34.6,
    { level: 0.2, rate: 0.94 },
    muffled(1000, at([35, 0, -60]), street),
  );
  // Leaves, a sheet of paper, a shutter: a street with nobody in it.
  for (const [t, length, x, z] of [
    [2.4, 0.9, -5, -4],
    [7.9, 0.7, -1, -7],
    [16.9, 0.8, -8, -18],
    [36.2, 0.8, -9, -24],
    [43.0, 0.7, -4, -30],
  ])
    rub(t, length, 3300, 0.045, at([x, 0, z]), street);
  for (const t of [5.1, 15.4, 42.7])
    creak(t, 0.6, 210, 170, 0.035, [at([1.9, 0, -24]), street]);

  /* ---- Them ---------------------------------------------------------------------- */
  const throat = (stateAt, rest) => {
    let place = rest;
    return veiled(
      walls,
      at((t) => (place = stateAt(t)?.position ?? place)),
      street,
    );
  };
  const there = throat(cornerAt, [4, 0, -27]);
  const first = voice("bald", there);
  // Heard before it is seen.
  first.moan(C.hear, 1.2, 1.6);
  first.whistle(11.9, 0.9, 1.2);
  first.rattle(14.25, 0.9, 1.3);
  first.moan(16.2, 1.1, 1.2);
  const close = throat(hunterAt, [-5, 0, -17.5]);
  const him = voice("striped", close);
  him.growl(C.surge - 0.12, 0.7, 1.15);
  him.alarm(C.surge + 0.55, 0.9, 1.0);
  him.effort(C.seize - 0.1, 0.45, 1.1);
  him.growl(21.25, 0.6, 1.1);
  him.gasp(C.shove + 0.05, 0.45, 1.0);
  him.moan(22.7, 0.9, 0.9);
  him.effort(C.bump - 0.02, 0.4, 1.1);
  him.growl(24.3, 0.6, 1.0);
  him.gasp(C.first + 0.05, 0.5, 0.9);
  him.moan(26.0, 0.9, 1.0);
  him.growl(26.9, 0.45, 1.1);
  him.last?.(C.second + 0.06, 0.5, 0.8);
  for (const [stateAt, out, from, to, level] of [
    [cornerAt, there, 11, 24, 1.4],
    [hunterAt, close, C.surge, C.second, 1.0],
  ])
    for (const t of footfalls(stateAt, from, to)) {
      play(
        random() > 0.5 ? "pas-traine-1" : "pas-traine-2",
        t,
        { level, length: 0.42, rate: 0.95 + 0.25 * random() },
        out,
      );
      thump(t, 108, 50, 0.14, 0.3 * level, [out]);
    }

  /* ---- The fight: cloth, sheet metal, iron, a body --------------------------------- */
  const hood = at([-7.2, 0, -12.1]);
  cloth(C.seize, 1.2, 0.5, master, street);
  clang(C.seize + 0.02, 0.1, 900, 0.3, master);
  for (const t of [21.15, 21.5]) cloth(t, 0.8, 0.35, master);
  thump(C.shove, 120, 55, 0.22, 0.9, [close, master]);
  cloth(C.shove, 1.1, 0.4, close, street);
  play("coup-2", C.bump, { level: 1.1, rate: 0.9 }, hood, street);
  thump(C.bump, 96, 44, 0.4, 1.1, [hood, street]);
  clang(C.bump + 0.01, 0.16, 190, 0.9, hood, street);
  const swing = (t, level) => {
    send(
      chain(
        air(white, t - 0.24, t + 0.06),
        filter("bandpass", 850, 1.4),
        envelope([
          [t - 0.24, 0],
          [t - 0.05, 0.3 * level],
          [t + 0.03, 0],
        ]),
      ),
      master,
    );
  };
  swing(C.first, 0.8);
  play("coup-1", C.first, { level: 1.1, rate: 0.85 }, close, street);
  thump(C.first, 130, 58, 0.2, 0.9, [close, master]);
  clang(C.first + 0.008, 0.08, 760, 0.35, close, street);
  swing(C.second, 1.1);
  play("coup-1", C.second, { level: 1.5, rate: 1.0 }, close, street);
  thump(C.second, 150, 52, 0.26, 1.3, [close, master]);
  clang(C.second + 0.006, 0.16, 840, 0.6, close, street);
  const fallen = at([-8.1, 0, -10.9]);
  thump(C.down - 0.3, 110, 52, 0.2, 0.7, [fallen, street]);
  play("coup-1", C.down - 0.03, { level: 1.2, rate: 0.7 }, fallen, street);
  thump(C.down - 0.03, 92, 40, 0.34, 1.0, [fallen, street]);
  cloth(C.down - 0.1, 1.0, 0.5, fallen, street);

  /* ---- Adam --------------------------------------------------------------------------- */
  for (const breath of [
    [0.5, 1.5, 0.5],
    [2.8, 1.3, 0.42],
    [8.4, 1.2, 0.4],
    [10.3, 0.6, 0.55],
    [11.9, 1.0, 0.4],
    [13.4, 1.0, 0.34],
    [17.0, 1.2, 0.45],
    [C.surge + 0.1, 0.4, 1.2],
    [20.0, 0.5, 0.9],
    [21.0, 0.4, 1.0],
    [C.shove - 0.15, 0.4, 1.2],
    [22.6, 0.55, 1.0],
    [23.4, 0.5, 1.0],
    [24.4, 0.5, 1.0],
    [C.first - 0.15, 0.35, 1.2],
    [25.6, 0.5, 1.0],
    [26.4, 0.5, 1.0],
    [C.second - 0.18, 0.38, 1.3],
    [27.9, 0.5, 1.1],
    [28.5, 0.4, 1.0],
    [30.7, 0.7, 0.95],
    [31.6, 0.7, 0.9],
    [32.5, 0.7, 0.8],
    [33.5, 0.7, 0.7],
    [34.6, 0.8, 0.65],
    [35.8, 0.8, 0.55],
    [37.2, 1.0, 0.5],
    [39.6, 1.2, 0.38],
    [43.8, 0.9, 0.36],
    [48.1, 1.2, 0.34],
    [50.2, 1.2, 0.32],
    [54.9, 1.0, 0.36],
    [57.0, 0.8, 0.45],
    [58.4, 0.8, 0.5],
    [59.8, 0.8, 0.52],
    [64.2, 0.8, 0.4],
    [65.9, 1.0, 0.4],
    [69.9, 0.7, 0.45],
    [C.heave, 0.7, 0.9],
    [C.heave + 1.05, 0.7, 0.9],
    [74.6, 1.6, 0.5],
    [76.7, 0.7, 0.35],
  ])
    breathe(...breath);
  cloth(C.surge + 0.03, 0.7, 0.5);
  cloth(C.hide - 0.2, 0.5, 0.6);
  cloth(C.kneel + 0.2, 0.7, 0.7);
  cloth(C.take - 0.4, 0.4, 0.5);
  cloth(C.rise + 0.1, 0.6, 0.6);
  for (let count = 0, t = 0; t < end; t += 1 / 60) {
    if (Math.floor(pacedAt(t)) <= count) continue;
    count = Math.floor(pacedAt(t));
    const fast = Math.hypot(
      ...pathAt(t + 0.05).map((v, i) => v - pathAt(t - 0.05)[i]),
    );
    const [x, , z] = pathAt(t);
    const inside = x < HOUSE.front;
    const parquet = z < FLAT.near;
    const stairs =
      inside && !parquet && groundOf(x, z) > HOUSE.hall.level + 0.1;
    const hard =
      (0.66 + 0.25 * noise(count, 9)) *
      mix(0.65, 1.35, Math.min(1, fast / 0.24));
    const where = inside ? room : street;
    play(
      "pas",
      t - 0.02,
      {
        offset: 0.4 * (count % 6),
        length: 0.32,
        level: 0.55 * hard,
        rate: parquet ? 0.92 : 1.1,
      },
      master,
      where,
    );
    step(t, 0.1 * hard, parquet ? 420 : stairs ? 950 : 800, master, where);
    thump(t, parquet ? 92 : 108, 46, 0.16, (parquet ? 0.42 : 0.26) * hard, [
      master,
      ...(stairs ? [room] : []),
    ]);
    if (parquet && count % 4 === 0)
      creak(t + 0.04, 0.22, 130, 112, 0.03, [master, room]);
  }
  for (let t = 0.2; t < end - 0.15;) {
    const { fear } = sampleEpisode(t);
    for (const [offset, level] of [
      [0, 1],
      [0.17 - 0.04 * fear, 0.6],
    ])
      thump(t + offset, 78, 38, 0.2, level * 0.3 * Math.max(0, fear - 0.3));
    t += 0.95 - 0.42 * fear;
  }
  for (const { voice: name, start } of CAPTIONS)
    play(
      name,
      start,
      { level: 1.3 },
      glue,
      start < 8 || (start > 41 && start < 51)
        ? thought
        : start > C.push
          ? room
          : street,
    );

  /* ---- Things -------------------------------------------------------------------------- */
  // Keys: small, bright, never twice the same.
  const jingle = (t, level, count, ...output) => {
    for (let i = 0; i < count; i++)
      clang(
        t + 0.035 * i + 0.03 * random(),
        level * (0.4 + 0.7 * random()),
        2600 + 1900 * random(),
        0.14 + 0.1 * random(),
        ...output,
      );
  };
  const ground = at([MAN.x + 0.7, 0, MAN.z - 0.6]);
  jingle(C.take + 0.02, 0.09, 5, ground, street);
  jingle(50.0, 0.05, 4, master);
  jingle(C.sign + 0.1, 0.05, 4, master);
  for (const t of [53.6, 54.6, 58.1, 59.3]) jingle(t, 0.022, 2, master);
  const entrance = at([HOUSE.front, 0, HOUSE.door.z]);
  clang(C.push, 0.12, 430, 0.5, entrance, street);
  play("grincement", C.push + 0.1, { level: 0.5, length: 1.0 }, entrance, room);
  creak(C.push + 0.1, 0.9, 96, 130, 0.07, [entrance, room]);
  play("coup-2", 60.1, { level: 0.5, rate: 0.85 }, entrance, room);
  clang(60.1, 0.12, 300, 0.8, entrance, room);
  const lock = at([-16.64, 0, FLAT.near]);
  play("serrure", C.key, { level: 0.55, length: 0.45 }, lock, room);
  for (let i = 0; i < 6; i++)
    click(C.key + 0.02 + 0.035 * i, 0.3 * (0.5 + random()), [lock, room]);
  click(C.turn + 0.22, 0.9, [lock, room]);
  thump(C.turn + 0.23, 210, 100, 0.1, 0.6, [lock, room]);
  clang(C.turn + 0.24, 0.1, 620, 0.25, lock, room);
  play("poignee", C.lever - 0.05, { level: 0.6, length: 0.5 }, lock, room);
  creak(C.ajar, 0.75, 84, 128, 0.14, [lock, room]);
  creak(C.ajar + 0.85, 0.7, 126, 88, 0.08, [lock, room]);
  creak(67.0, 0.85, 90, 126, 0.08, [lock, room]);
  play("coup-1", C.shut - 0.02, { level: 0.8, rate: 0.85 }, lock, room);
  thump(C.shut - 0.02, 128, 56, 0.25, 0.8, [lock, room]);
  click(C.shut + 0.01, 0.6, [lock, room]);
  play("verrou", C.bolt - 0.02, { level: 0.8, length: 0.5 }, lock, room);
  clang(C.bolt + 0.2, 0.12, 540, 0.25, lock, room);
  // Iron on wood, then wood on wood.
  const chest = at((t) => [chestAt(t), 0, FLAT.near - 0.3]);
  clang(C.lay + 0.02, 0.28, 620, 0.7, chest, room);
  thump(C.lay + 0.02, 165, 85, 0.15, 0.5, [chest, room]);
  for (const [t, length] of [
    [C.heave + 0.02, 0.8],
    [C.heave + 1.05, 0.72],
    [C.wedged - 0.25, 0.28],
  ]) {
    rub(t, length, 300, 0.62, chest, room);
    rub(t + 0.03, length * 0.9, 900, 0.22, chest, room);
    creak(t, length, 74, 104, 0.14, [chest, room]);
    clang(t + 0.1, 0.05, 620, 0.3, chest);
  }
  carton(C.wedged - 0.02, 0.8, chest, room);
  play("coup-2", C.wedged - 0.02, { level: 0.9, rate: 0.8 }, chest, room);

  /* ---- The System ------------------------------------------------------------------------ */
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
  signal(C.kill, [587.3, 880]);
  signal(C.bonus, [698.5, 1046.5]);
  signal(C.name, [493.9, 739.9]);
  signal(C.loot, [554.4, 830.6]);
  signal(C.effects, [440, 659.3], 0.032);
  for (let i = 0; i < 6; i++)
    note(C.credits + 0.07 * i, 1318 + 60 * i, 0.017, 0.35);
  signal(C.feat, [587.3, 740, 880], 0.042);
  signal(C.level, [440, 587.3, 880, 1174.7], 0.05, 0.13);
  thump(C.level, 70, 40, 0.9, 0.5, [master, space]);

  // A low note under the danger, and only there.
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
            [0, 0],
            [8, 0.1],
            [C.corner, 0.55],
            [17.5, 0.35],
            [C.surge, 0.3],
            [C.surge + 0.2, 1.1],
            [C.second, 1.1],
            [C.down + 1, 0.3],
            [34, 0.15],
            [55, 0.15],
            [C.listen, 0.55],
            [66.5, 0.5],
            [C.wedged, 0.15],
            [74, 0],
            [end, 0],
          ].map(([t, v]) => [t, v * level]),
        ),
      ),
      master,
      space,
    );
  thump(end, 74, 26, 1.0, 0.3, [master, space]);
  return mixer.finish();
}
