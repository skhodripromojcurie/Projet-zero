import { noise } from "../animations/curves.js";
import { createFoley, footfalls } from "../pov/foley.js";
import { createThroats } from "../pov/throats.js";
import { createMixer } from "../pov/mixer.js";
import { CORNER } from "../environments/staff-corner.js";
import { CAPTIONS, CUES, DURATION } from "./cues.js";
import { manAt, womanAt } from "./people.js";
import { bagAt, bottleAt, DROPS } from "./props.js";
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
  const { end, surge } = CUES;

  /** Something in the world, heard from where he is and where he looks. */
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
  /**
   * The whole idea of the episode: the same room before and after. Nothing is
   * added; what was there all along comes out of the background, one by one.
   */
  const noticed = (from, before, after, length = 1.2) => [
    [0, before],
    [surge - 0.1, before],
    [surge + 0.1, before * 0.15],
    [from, before * 0.25],
    [from + length, after],
    [CUES.leave, after * 0.8],
    [end, after * 0.5],
  ];

  /* ---- The place ------------------------------------------------------------ */
  bed(
    "couloir",
    [
      [0, 0.14],
      [surge - 0.1, 0.12],
      [surge + 0.1, 0.015],
      [52, 0.05],
      [58, 0.08],
      [end, 0.1],
    ],
    master,
  );
  bed(
    "ville",
    [
      [0, 0.03],
      [surge - 0.1, 0.03],
      [surge + 0.1, 0.004],
      [55, 0.03],
      [CUES.leave, 0.04],
      [CUES.cover, 0.09],
      [end, 0.1],
    ],
    muffled(1400, at([-10, 0, -2]), room),
  );
  play(
    "alarme",
    0,
    {
      length: end,
      points: [
        [0, 0.008],
        [surge, 0.008],
        [surge + 0.1, 0],
        [56, 0.012],
        [CUES.cover, 0.022],
        [end, 0.022],
      ],
    },
    muffled(1200, at([-11, 0, -40]), street),
  );
  // Wind against the front of the shop.
  send(
    chain(
      air(pink, 0, end),
      filter("bandpass", 420, 0.7),
      envelope([
        [0, 0.03],
        [28, 0.04],
        [31, 0.1],
        [34, 0.03],
        [surge, 0.03],
        [surge + 0.1, 0.005],
        [CUES.slipOfPaper - 0.4, 0.02],
        [CUES.slipOfPaper + 0.3, 0.11],
        [55, 0.03],
        [CUES.leave, 0.05],
        [CUES.cover, 0.1],
        [end, 0.1],
      ]),
    ),
    at([-15, 0, -1.2]),
    room,
  );

  /* ---- What he did not hear: the tube, the leak, the paper, the metal -------- */
  const tube = at([-21.85, 0, -0.9]);
  for (const [f, level] of [
    [100, 0.055],
    [200, 0.03],
    [300, 0.02],
    [1180, 0.006],
    [2380, 0.0055],
  ])
    send(
      chain(
        tone("sawtooth", f, 0, end),
        filter("bandpass", Math.max(240, f * 1.4), 0.8),
        envelope(
          noticed(CUES.neon - 0.25, 0.25, 1.9).map(([t, v]) => [t, v * level]),
        ),
      ),
      tube,
      room,
    );
  for (let t = CUES.neon + 0.5; t < CUES.leave; t += 1 / 13)
    if (noise(Math.floor(t * 13), 29) > 0.93) click(t, 0.05, [tube, room]);

  const leak = at([CORNER.leak.x, 0, CORNER.leak.z]);
  for (const t of DROPS) {
    if (t < 0.2 || t > end - 0.4) continue;
    const near = t < surge ? 0.12 : t < CUES.drop + 0.1 ? 2.4 : 1.1;
    // A drop in water: a click, then a small bubble whose note goes up.
    const f = 780 + 260 * random();
    const ring = tone("sine", f, t, t + 0.14);
    ring.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.09);
    send(
      chain(
        ring,
        envelope([
          [t, 0],
          [t + 0.006, 0.2 * near],
          [t + 0.05, 0.08 * near],
          [t + 0.14, 0],
        ]),
      ),
      leak,
      room,
      space,
    );
    click(t, 0.13 * near, [leak, room]);
  }
  const paper = at([-21.1, 0, 0.0]);
  for (const [t, length, level] of [
    [31.1, 0.5, 0.02],
    [CUES.slipOfPaper - 0.05, 0.42, 0.42],
    [CUES.slipOfPaper + 0.5, 0.35, 0.26],
    [58.9, 0.4, 0.05],
  ]) {
    rub(t, length, 4300, level, paper, room);
    for (let k = 0; k < 5; k++)
      click(t + length * random(), level * 0.5, [paper, room]);
  }
  const rack = at([-21.6, 0, -1.0]);
  creak(CUES.metal, 0.6, 46, 31, 0.24, [rack, room]);
  clang(CUES.metal + 0.52, 0.12, 430, 1.0, rack, room);
  creak(18.6, 0.5, 40, 33, 0.02, [rack, room]);
  creak(61.3, 0.4, 38, 44, 0.04, [rack, room]);

  /* ---- The low growl: almost nothing, until the window ------------------------ */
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
            [0, 0.8],
            [4, 0.3],
            [10, 0.08],
            [surge - 0.5, 0.06],
            [surge + 0.1, 0],
            [CUES.rub, 0],
            [CUES.clink, 0.3],
            [CUES.cover, 0.35],
            [CUES.shock, 0.6],
            [end, 0.9],
          ].map(([t, v]) => [t, v * level]),
        ),
      ),
      master,
      space,
    );

  /* ---- Adam: breath, cloth, steps, heart --------------------------------------- */
  for (const [from, offset, length, level, speed] of [
    [0.02, 1.4, 2.8, 0.6, 1.1],
    [5.0, 2.0, 1.5, 0.34, 1.0],
    [77.4, 0.3, 0.5, 0.7, 1.2],
  ])
    play(
      "souffle",
      from,
      {
        offset,
        length,
        rate: speed,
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
  for (const breath of [
    [CUES.thud + 0.04, 0.5, 0.9],
    [9.0, 1.2, 0.4],
    [11.4, 1.4, 0.35],
    [13.0, 1.3, 0.28],
    [16.5, 1.3, 0.24],
    [20.2, 1.3, 0.22],
    [23.3, 1.3, 0.24],
    // A short laugh through the nose.
    [28.05, 0.45, 0.55],
    [29.4, 1.1, 0.35],
    [32.3, 1.2, 0.22],
    [38.9, 1.3, 0.2],
    [43.5, 0.95, 0.2],
    [46.4, 1.0, 0.26],
    [CUES.neon - 0.35, 1.5, 0.5],
    [56.0, 0.9, 0.25],
    [62.8, 1.2, 0.26],
    [65.6, 1.2, 0.26],
    [67.1, 1.2, 0.24],
    [CUES.rub + 0.25, 0.6, 0.18],
    [74.0, 1.0, 0.16],
    [75.9, 0.9, 0.16],
  ])
    breathe(...breath);
  for (const [t, length, level] of [
    [CUES.thud + 0.05, 0.5, 0.6],
    [CUES.raise - 0.2, 0.7, 0.35],
    [CUES.back + 0.1, 0.8, 0.3],
    [CUES.bar - 0.1, 0.6, 0.25],
    [24.0, 0.5, 0.2],
    [CUES.cover - 0.8, 0.7, 0.3],
    [CUES.shock + 0.1, 0.5, 0.6],
  ])
    play("draps", t, { level, length }, master, room);
  // His sleeve, once he can hear it.
  for (const [t, length, level] of [
    [CUES.hand, 0.5, 0.26],
    [55.95, 0.7, 0.22],
    [57.5, 0.4, 0.1],
  ]) {
    rub(t, length, 3300, level, master);
    play("draps", t, { level: 0.3, length, rate: 1.3 }, master);
  }
  for (let count = 0, t = 0; t < end; t += 1 / 60) {
    if (Math.floor(pacedAt(t)) <= count) continue;
    count = Math.floor(pacedAt(t));
    // After the noise, he puts his feet down one at a time.
    const soft = (0.75 + 0.25 * noise(count, 9)) * (t > CUES.rub ? 0.4 : 0.75);
    play(
      "pas",
      t - 0.02,
      { offset: 0.4 * (count % 6), length: 0.32, level: 0.6 * soft, rate: 1.1 },
      master,
      room,
    );
    step(t, 0.1 * soft, 1100, master, room);
    thump(t, 105, 46, 0.16, 0.25 * soft, [master]);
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
      { level: { "adam-34": 1.1 }[name] ?? 1.3 },
      glue,
      start < 9.5 || start > 56 ? room : thought,
    );

  /* ---- The small carton ---------------------------------------------------------- */
  const small = at([-21.2, 0, -2.2]);
  rub(CUES.slip + 0.1, CUES.thud - CUES.slip - 0.35, 900, 0.3, small, room);
  clang(CUES.slip + 0.15, 0.14, 330, 0.8, rack, room);
  carton(CUES.thud, 1.3, small, room);
  carton(CUES.thud + 0.2, 0.5, small, room);

  /* ---- The System: glass and air, never a fanfare --------------------------------- */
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
  // It unfolds: a breath, and a fifth.
  send(
    chain(
      air(pink, CUES.menu - 0.1, CUES.menu + 0.5),
      filter("bandpass", 1900, 1.2),
      envelope([
        [CUES.menu - 0.1, 0],
        [CUES.menu + 0.12, 0.14],
        [CUES.menu + 0.5, 0],
      ]),
    ),
    master,
    space,
  );
  thump(CUES.menu, 62, 40, 0.5, 0.22);
  for (const [i, f] of [587.3, 880, 1174.7].entries())
    note(CUES.menu + 0.07 * i, f, 0.04, 1.4);
  // Six lines go up by one.
  for (let i = 0; i < 6; i++) {
    const f = 740 * 2 ** ([0, 2, 4, 7, 9, 12][i] / 12);
    note(CUES.gains + 0.22 * i, f, 0.032, 0.5);
    click(CUES.gains + 0.22 * i, 0.05, [master, space]);
  }
  // A line under his eyes.
  for (const t of [
    CUES.strength,
    CUES.agility,
    CUES.perception,
    CUES.third - 0.75,
  ]) {
    note(t, 1320, 0.016, 0.16);
    click(t, 0.035, [master]);
  }
  // A point: something small falls into place.
  for (const [i, t] of [CUES.first, CUES.second, CUES.third].entries()) {
    const f = [659.3, 740, 880][i];
    thump(t, 150, 90, 0.14, 0.22, [master, space]);
    note(t + 0.02, f, 0.06, 0.8, "triangle");
    note(t + 0.09, f * 1.5, 0.045, 1.0);
  }
  note(CUES.ask, 493.9, 0.03, 0.7);
  note(CUES.ask + 0.11, 587.3, 0.03, 0.8);
  // Accepted: two halves that close, then one wide, soft chord.
  const { confirm } = CUES;
  click(confirm - 0.05, 0.16, [master, space]);
  click(confirm + 0.02, 0.28, [master, space]);
  thump(confirm + 0.02, 110, 48, 0.5, 0.5, [master, space]);
  for (const [i, f] of [293.7, 440, 587.3, 880, 1318.5].entries())
    note(confirm + 0.03 + 0.03 * i, f, 0.06 / (1 + 0.3 * i), 1.5, "triangle");

  // The impulse: pressure on both ears, and the room goes away.
  const swell = tone("sine", 92, surge - 0.15, surge + 1.3);
  swell.frequency.linearRampToValueAtTime(52, surge + 1.2);
  send(
    chain(
      swell,
      envelope([
        [surge - 0.15, 0],
        [surge + 0.05, 0.22],
        [surge + 0.5, 0.1],
        [surge + 1.3, 0],
      ]),
    ),
    master,
  );
  send(
    chain(
      tone("sine", 6100, surge, surge + 1.5),
      envelope([
        [surge, 0],
        [surge + 0.15, 0.011],
        [surge + 1.5, 0],
      ]),
    ),
    master,
  );
  rub(surge - 0.1, 0.4, 480, 0.2, master);

  /* ---- The street, already ---------------------------------------------------------- */
  const far = muffled(1100, at([-10, 0, -6]), room);
  play("cri-lointain", CUES.outside, { level: 0.55, rate: 0.95 }, far, street);
  clang(CUES.outside + 0.25, 0.2, 300, 0.8, far);

  /* ---- The bag, the bottle ------------------------------------------------------------ */
  const bag = at((t) => bagAt(t).at);
  const bottle = at((t) => bottleAt(t).at);
  play("draps", CUES.grab - 0.1, { level: 0.6, length: 0.3 }, bag, room);
  clang(CUES.lift + 0.06, 0.1, 900, 0.4, bag, room);
  play(
    "draps",
    CUES.lift + 0.1,
    { level: 0.8, length: 0.9, rate: 0.9 },
    bag,
    room,
  );
  for (const after of [0.3, 0.52, 0.85])
    clang(CUES.lift + after, 0.04, 2300, 0.15, bag);
  // Canvas on cardboard: soft, with some weight in it.
  thump(CUES.set, 130, 62, 0.22, 0.6, [bag, room]);
  carton(CUES.set, 0.35, bag, room);
  play("draps", CUES.set, { level: 0.9, length: 0.45, rate: 0.85 }, bag, room);
  // The zip: small teeth, faster in the middle.
  const { zip, zipped } = CUES;
  for (let u = 0; u < 1; u += 0.0135) {
    const t = zip + 0.06 + (zipped - zip - 0.1) * u;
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
      bag,
      room,
    );
  }
  play(
    "draps",
    CUES.zipped + 0.05,
    { level: 0.5, length: 0.4, rate: 1.2 },
    bag,
    room,
  );
  // Thin plastic, and water that arrives after the hand.
  const crackle = (from, length, level) => {
    for (let t = from; t < from + length; t += 0.012 + 0.05 * random())
      send(
        chain(
          air(white, t, t + 0.02, 3 * random()),
          filter("bandpass", 2600 + 3400 * random(), 5),
          envelope([
            [t, 0],
            [t + 0.001, level * (0.3 + random())],
            [t + 0.016, 0],
          ]),
        ),
        bottle,
        room,
      );
  };
  crackle(CUES.bottle - 0.06, 0.22, 0.34);
  crackle(CUES.inside - 0.35, 0.3, 0.2);
  for (const [after, f, level] of [
    [0.2, 330, 0.16],
    [0.33, 410, 0.11],
    [0.5, 300, 0.15],
    [0.68, 380, 0.1],
    [0.92, 290, 0.13],
    [1.1, 350, 0.08],
  ]) {
    const t = CUES.bottle + after;
    const slosh = tone("sine", f, t, t + 0.13);
    slosh.frequency.exponentialRampToValueAtTime(f * 1.7, t + 0.11);
    send(
      chain(
        slosh,
        envelope([
          [t, 0],
          [t + 0.03, level],
          [t + 0.13, 0],
        ]),
      ),
      bottle,
      room,
    );
  }
  thump(CUES.inside + 0.13, 150, 75, 0.18, 0.5, [bag, room]);
  play("draps", CUES.inside + 0.11, { level: 0.6, length: 0.35 }, bag, room);

  /* ---- Something against the window ----------------------------------------------------- */
  const pane = at([-14.92, 0, -3.0]);
  // From the storeroom first, then from the opening.
  const wall = muffled(1900, pane, room);
  rub(CUES.rub, 0.55, 850, 0.2, wall);
  rub(CUES.rub + 0.8, 0.3, 1000, 0.14, wall);
  rub(CUES.clink - 0.5, 0.25, 900, 0.1, wall);
  for (const [after, level] of [
    [0, 0.13],
    [0.13, 0.08],
    [0.5, 0.05],
  ]) {
    clang(CUES.clink + after, level, 1750, 0.35, wall);
    thump(CUES.clink + after, 190, 120, 0.1, level, [wall]);
  }
  rub(74.2, 0.5, 900, 0.12, wall);
  const glassed = (stateAt) => {
    let place = [-14.3, 0, -3];
    const inside = muffled(
      1500,
      at((t) => (place = stateAt(t)?.position ?? place)),
      room,
    );
    const thin = filter("highpass", 240, 0.6);
    send(thin, inside);
    return thin;
  };
  const her = glassed(womanAt);
  const him = glassed(manAt);
  for (const [stateAt, out] of [
    [womanAt, her],
    [manAt, him],
  ])
    for (const t of footfalls(stateAt, 72.6, end - 0.5))
      play(
        "pas-traine-2",
        t,
        { level: 0.8, length: 0.5, rate: 1 + 0.2 * random() },
        out,
      );
  const woman = voice("woman", her);
  const man = voice("striped", him);
  woman.whistle(74.9, 0.7, 0.9);
  woman.moan(CUES.palm + 0.25, 0.85, 1.0);
  man.gasp(CUES.other + 0.1, 0.4, 0.7);
  woman.gasp(CUES.face + 0.1, 0.35, 0.9);
  woman.effort(CUES.shock - 0.04, 0.4, 1.0);
  man.moan(77.75, 0.8, 0.9);
  // Flat hands on a large pane.
  const slap = (t, level) => {
    play("coup-1", t, { level: 0.8 * level, rate: 1.25 }, pane, room);
    thump(t, 170, 95, 0.16, 0.5 * level, [pane, room]);
  };
  slap(CUES.palm, 0.4);
  creak(CUES.palm + 0.3, 0.6, 88, 112, 0.035, [pane]);
  slap(CUES.other, 0.34);
  // Shoulders now: the glass bends in its frame, everything on it rings.
  const blow = (t, level) => {
    play("coup-2", t, { level: 1.3 * level, rate: 0.95 }, pane, room, street);
    thump(t, 128, 58, 0.5, 1.2 * level, [pane, master]);
    for (const [f, length] of [
      [212, 0.7],
      [335, 0.5],
      [548, 0.4],
      [1240, 0.22],
    ])
      send(
        chain(
          tone("triangle", f, t, t + length),
          envelope([
            [t, 0],
            [t + 0.004, 0.14 * level],
            [t + length, 0],
          ]),
        ),
        pane,
        room,
      );
    for (let k = 0; k < 7; k++)
      clang(
        t + 0.03 + 0.045 * k,
        (0.12 * level) / (1 + k * 0.5),
        1500,
        0.2,
        pane,
      );
  };
  blow(CUES.shock, 0.75);
  blow(CUES.last, 1.35);
  clang(CUES.shock + 0.12, 0.12, 520, 0.5, master, room); // The bar moves.

  /* ---- Black ------------------------------------------------------------------------------ */
  thump(end, 74, 26, 1.0, 0.3, [master, space]);
  return mixer.finish();
}
