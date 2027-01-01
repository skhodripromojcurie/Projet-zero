import { noise } from "../animations/curves.js";
import { createMixer } from "../pov/mixer.js";
import { STRIDE } from "../pov/take.js";
import { OUTAGES } from "./light.js";
import { cartAt } from "./props.js";
import { childAt, firstAt, hordeAt, neighbourAt } from "./people.js";
import {
  CAPTIONS,
  CUES,
  DURATION,
  gazeAt,
  pathAt,
  sampleEpisode,
  walkedAt,
} from "./timeline.js";

const SAMPLES = [
  "cri",
  "cri-lointain",
  "souffle",
  "coup-1",
  "coup-2",
  "pas-traine-1",
  "pas-traine-2",
  "pas",
  "serrure",
  "poignee",
  "verrou",
  "chaine",
  "grincement",
  "draps",
  "alarme",
  "rale",
  "soupir",
  "ville",
  "couloir",
  ...CAPTIONS.map(({ voice }) => voice),
];

/** Moments when a foot comes down, from the same steps as the picture. */
function footfalls(at, from, to) {
  const moments = [];
  const swinging = { L: false, R: false };
  for (let t = from; t < to; t += 1 / 60) {
    const state = at(t);
    if (!state?.feet) continue;
    for (const side of ["L", "R"]) {
      const up = state.feet[side].swing > 0;
      if (swinging[side] && !up) moments.push(t);
      swinging[side] = up;
    }
  }
  return moments;
}

export async function renderSoundtrack(rate = 44100) {
  const mixer = await createMixer({
    duration: DURATION,
    captions: CAPTIONS,
    samples: SAMPLES,
    gazeAt,
    front: [0.4, 1],
    rate,
  });
  const { ctx, master, glue, white, pink, random } = mixer;
  const { room, stairs, space, thought } = mixer;
  const { envelope, filter, air, tone, chain, send, play, placed } = mixer;
  const { creak, cry, click, thump, glass, appear, breathe, rattle, door } =
    mixer;

  // Anybody and anything that moves is heard where it is.
  const towards = (at) => (t) => {
    const [x, , z] = at(t) ?? [0, 0, 0];
    const [ex, , ez] = pathAt(t);
    return [x - ex, z - ez];
  };
  const last = {};
  const follow = (name, at) => (t) => {
    const state = at(t);
    if (state) last[name] = state.position;
    return last[name] ?? [3, 0, 9];
  };
  const father = placed(towards(follow("father", neighbourAt)));
  const fatherVoice = placed(towards(follow("father", neighbourAt)), glue);
  const son = placed(towards(follow("son", childAt)));
  const first = placed(towards(follow("first", firstAt)));
  const below = placed(towards(() => [4.8, -2, 8.2]));
  const above = placed(towards(() => [4.4, 3, 8.8]));
  const opposite = placed(towards(() => [0.98, 1, 9.8]));
  const horde = [0, 1, 2, 3].map((i) =>
    placed(towards(follow(`horde${i}`, (t) => hordeAt(t)[i]))),
  );
  // Their voices make room for his: 4 dB down while he speaks.
  const line = CAPTIONS.at(-1);
  const voices = horde.map((place) => {
    const duck = envelope([
      [0, 1],
      [line.start - 0.25, 1],
      [line.start - 0.05, 0.6],
      [line.start + line.said + 0.1, 0.6],
      [line.start + line.said + 0.4, 1],
    ]);
    send(duck, place);
    return duck;
  });
  // Behind a door, or two floors away.
  const muffled = (cutoff, ...outputs) => {
    const node = filter("lowpass", cutoff, 0.6);
    send(node, ...outputs);
    return node;
  };

  /* ---- Air ------------------------------------------------------------ */
  const open = CUES.open + 1.4;
  play(
    "couloir",
    0,
    {
      length: CUES.end,
      points: [
        [0, 0.03],
        [CUES.snap, 0.05],
        [open, 0.06],
        [open + 3, 0.13],
        [60, 0.13],
        [CUES.end, 0.16],
      ],
    },
    master,
  );
  // The landing: a hollow column of air, and the hum of the emergency block.
  send(
    chain(
      air(pink, 0, CUES.end),
      filter("bandpass", 210, 0.9),
      envelope([
        [0, 0.01],
        [CUES.snap, 0.03],
        [open, 0.04],
        [open + 2, 0.12],
        [CUES.end, 0.12],
        [CUES.end + 0.03, 0],
      ]),
    ),
    master,
    stairs,
  );
  for (const [f, level] of [
    [100, 0.012],
    [200, 0.008],
    [1210, 0.0015],
  ])
    send(
      chain(
        tone("sine", f, 0, CUES.end),
        envelope([
          [0, 0],
          [open, level * 0.3],
          [open + 2, level],
          [CUES.end - 0.02, level],
          [CUES.end, 0],
        ]),
      ),
      opposite,
    );
  // The street, through the landing's window.
  const far = muffled(900, below, stairs);
  play(
    "ville",
    0,
    {
      length: CUES.end,
      points: [
        [0, 0],
        [open + 2, 0.06],
        [CUES.end, 0.07],
      ],
    },
    far,
  );
  play(
    "alarme",
    33,
    {
      length: 20,
      points: [
        [0, 0],
        [4, 0.035],
        [14, 0.03],
        [20, 0],
      ],
    },
    far,
  );
  // No music: the low growl of the first episode, where it had stopped.
  for (const [f, level] of [
    [41.2, 0.2],
    [41.9, 0.18],
    [61.9, 0.06],
    [87.8, 0.04],
  ])
    send(
      chain(
        tone("sawtooth", f, 0, CUES.end),
        filter("lowpass", 190, 1.2),
        envelope([
          [0, level * 1.1],
          [CUES.snap, level * 0.9],
          [4, level * 0.22],
          [CUES.scream, level * 0.2],
          [CUES.scream + 1, level * 0.45],
          [27, level * 0.2],
          [CUES.follower, level * 0.3],
          [CUES.stare, level * 0.85],
          [CUES.hit, level * 0.8],
          [53, level * 0.25],
          [CUES.thud, level * 0.22],
          [CUES.horde + 2, level * 0.65],
          [CUES.cry, level],
          [CUES.end - 0.02, level * 2],
          [CUES.end, 0],
        ]),
      ),
      master,
      space,
    );

  /* ---- Adam ------------------------------------------------------------ */
  for (const [at, offset, length, level, slow] of [
    [1.12, 0.1, 4.6, 0.5, 0.98],
    [6.9, 2.2, 3.6, 0.32, 0.92],
    [19.75, 0.6, 3.4, 0.4, 1],
    [25.0, 3.4, 3.4, 0.28, 0.93],
    [30.0, 1.2, 3.8, 0.28, 0.93],
    [CUES.stare + 0.1, 0.3, 1.2, 0.45, 1.05],
    [46.9, 2.2, 2.6, 0.45, 1.05],
    [51.2, 0.1, 5.2, 0.5, 1.02],
    [63.15, 1.2, 1.3, 0.4, 0.95],
    [66.9, 3.6, 2.4, 0.3, 0.95],
    [CUES.cry + 0.3, 0.1, 5.4, 0.55, 1.08],
    [CUES.lunge, 2.4, 1.45, 0.8, 1.15],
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
  for (const breath of [
    [10.7, 1.4, 0.55],
    [13.2, 1.5, 0.5],
    [16.9, 1.6, 0.5],
    [23, 1.4, 0.6],
    [34, 1.4, 0.6],
    [35.8, 1.4, 0.55],
    [38, 1.4, 0.5],
    [55.95, 1.5, 0.6],
    [61.8, 1.0, 0.5],
  ])
    breathe(...breath);
  for (const [at, length, level] of [
    [1.15, 0.7, 0.5],
    [8, 0.8, 0.25],
    [25.2, 0.8, 0.22],
    [CUES.shove, 0.6, 0.4],
    [CUES.lunge + 0.2, 0.6, 0.5],
  ])
    play("draps", at, { level, length }, master, room);
  // Bare feet: parquet, then the cold tiles of the landing.
  for (let step = 0, t = 0; t < CUES.end; t += 1 / 60) {
    if (Math.floor(walkedAt(t) / STRIDE) <= step) continue;
    step = Math.floor(walkedAt(t) / STRIDE);
    const outside = pathAt(t)[2] > 7.4;
    const soft = 0.75 + 0.25 * noise(step, 9);
    play(
      "pas",
      t - 0.02,
      {
        offset: 0.4 * (step % 6),
        length: 0.34,
        level: (outside ? 0.62 : 0.5) * soft,
        rate: outside ? 1.18 : 1,
      },
      master,
      outside ? stairs : room,
    );
    thump(t, 100, 48, 0.15, 0.14 * soft, [master]);
  }
  for (let at = 0.3; at < CUES.end - 0.15;) {
    const { fear } = sampleEpisode(at);
    for (const [offset, level] of [
      [0, 1],
      [0.17 - 0.04 * fear, 0.6],
    ])
      thump(at + offset, 74, 34, 0.22, level * (0.04 + 0.42 * fear));
    at += 0.95 - 0.42 * fear;
  }

  /* ---- The door --------------------------------------------------------- */
  play("poignee", CUES.burst - 0.1, { level: 1.2 }, door, room);
  const clang = (at, level, pitch, length, ...output) => {
    // Struck wire and tube: many partials that belong to no chord.
    click(at, 1.4 * level, output);
    for (let i = 0; i < 15; i++) {
      const f = pitch * (1 + i * 0.77 + 0.6 * random()) ** 1.08;
      if (f > 11000) break;
      const ring = length * (0.35 + 0.9 * random()) * (1 - i * 0.045);
      const force = (level * (0.4 + 0.8 * random())) / (1 + i * 0.32);
      send(
        chain(
          tone(i % 3 ? "sine" : "triangle", f, at, at + ring),
          envelope([
            [at, 0],
            [at + 0.0015, force * 0.2],
            [at + ring * 0.18, force * 0.06],
            [at + ring, 0],
          ]),
        ),
        ...output,
      );
    }
  };
  // The leaf hits the end of the chain: steel, wood and the whole frame.
  play("coup-2", CUES.snap - 0.03, { level: 1.2 }, door, room, stairs);
  play("chaine", CUES.snap - 0.02, { level: 1.3 }, door, room);
  clang(CUES.snap, 0.8, 700, 0.5, door, room);
  thump(CUES.snap, 95, 38, 0.55, 1.2, [door, master]);
  rattle(CUES.snap + 0.05, 15, 1.2);
  rattle(6.2, 5, 0.5);
  rattle(12.9, 4, 0.3);
  // He eases the door, works the end of the chain out, lets it drop.
  rattle(CUES.leaves + 0.35, 4, 0.35);
  creak(CUES.slack, 0.7, 30, 52, 0.09, [door, room]);
  thump(CUES.slack + 0.75, 110, 52, 0.2, 0.35, [door, room]);
  // Finger and thumb, the slide, the way out, the fall: one sound each.
  click(CUES.unhook - 0.2, 0.3, [door, room]);
  play(
    "chaine",
    CUES.unhook - 0.18,
    { level: 0.35, rate: 1.2, length: 0.35 },
    door,
    room,
  );
  play("serrure", CUES.unhook, { level: 0.35, rate: 1.15 }, door, room);
  click(CUES.free - 0.05, 0.45, [door, room]);
  play("chaine", CUES.free + 0.24, { level: 0.95 }, door, room);
  rattle(CUES.free + 0.38, 9, 0.8);
  play("poignee", CUES.handle + 0.1, { level: 1 }, door, room);
  play("grincement", CUES.open + 0.1, { level: 0.6 }, door, stairs);

  /* ---- The neighbour and his son ---------------------------------------- */
  // Out of breath against the wood before he can speak.
  for (const [at, length, level, slow] of [
    [CUES.fingers - 0.9, 2.3, 0.4, 1.18],
    [7.0, 1.9, 0.32, 1.15],
    [9.6, 1.3, 0.3, 1.2],
    [CUES.leaves - 0.1, 1.2, 0.3, 1.2],
    [51.6, 1.6, 0.35, 1.2],
  ])
    play(
      "souffle",
      at,
      {
        offset: 1.6,
        length,
        rate: slow,
        level,
        points: [
          [0, 0],
          [0.2, 1],
          [length, 0],
        ],
      },
      father,
      stairs,
    );
  const step = (at, level, colour, output) => {
    send(
      chain(
        air(white, at, at + 0.09),
        filter("bandpass", colour, 1.1),
        envelope([
          [at, 0],
          [at + 0.004, level],
          [at + 0.08, 0],
        ]),
      ),
      output,
      stairs,
    );
    thump(at, 120, 52, 0.14, 0.5 * level, [output, stairs]);
  };
  for (const at of footfalls(neighbourAt, 20, 55.8))
    step(at, 0.36, 1500, father);
  for (const at of footfalls(childAt, CUES.child - 1.2, 54.4))
    step(at, 0.22, 2100, son);
  // Long before he is seen: small feet, two floors down.
  for (let i = 0, at = 31.2; at < CUES.child - 1.2; i++, at += 0.29)
    step(at + 0.04 * noise(i, 8), 0.05 + 0.02 * i, 1500, below);
  play(
    "cri-lointain",
    CUES.scream,
    { level: 1.5, rate: 1.42, length: 1.6 },
    muffled(2600, below, stairs),
  );
  const said = (index) => CAPTIONS[index];
  for (const caption of CAPTIONS) {
    const { who, voice, start } = caption;
    if (who === "pensée") play(voice, start, { level: 1.25 }, glue, thought);
    // Under his breath: he is not sure he should say it.
    const low = voice === "adam-5";
    if (who === "adam")
      play(
        voice,
        start,
        { level: low ? 1 : 1.25, rate: low ? 0.95 : 1 },
        glue,
        room,
      );
    if (who === "voisin")
      play(
        voice,
        start,
        { level: caption === said(0) ? 1.35 : 1.15 },
        fatherVoice,
        start < 22 ? room : stairs,
      );
    if (who === "enfant") {
      const distant = muffled(3400, below, stairs);
      play(voice, start, { level: 2 }, distant);
      play(voice, 35.1, { level: 0.9, rate: 1.03 }, son, stairs);
    }
  }
  // Father and son, sobs and cloth.
  play("draps", CUES.safe, { level: 0.35, length: 0.8 }, father, stairs);
  play("soupir", CUES.safe + 0.4, { level: 0.3, rate: 1.7 }, son);

  /* ---- The first one ----------------------------------------------------- */
  for (const at of footfalls(firstAt, CUES.follower - 1.4, CUES.hit)) {
    step(at, 0.2, 700, first);
    play(
      "pas-traine-2",
      at - 0.05,
      { level: 0.35, rate: 1.1, length: 0.55 },
      first,
      stairs,
    );
  }
  const groan = (from, to, level, speed, output) =>
    play(
      "rale",
      from,
      {
        rate: speed,
        length: to - from,
        level,
        points: [
          [0, 0],
          [Math.min(0.5, (to - from) / 4), 1],
          [(to - from) * 0.7, 0.8],
          [to - from, 0],
        ],
      },
      output,
      stairs,
    );
  const shout = (at, length, pitch, level, rough, ...output) =>
    cry({
      at,
      length,
      pitch: [
        [0, pitch * 0.8],
        [0.25, pitch * 1.35],
        [0.7, pitch * 1.1],
        [1, pitch * 0.6],
      ],
      vowels: [
        [420, 760, 5, 1.6],
        [1000, 1250, 6, 1.2],
        [2500, 2300, 7, 0.5],
      ],
      level,
      rough,
      output,
    });
  groan(CUES.follower - 0.8, CUES.trip + 0.3, 0.5, 0.9, first);
  thump(CUES.trip + 0.35, 100, 42, 0.4, 0.8, [first, stairs]);
  play("coup-1", CUES.trip + 0.35, { level: 0.5, rate: 0.8 }, first, stairs);
  groan(CUES.trip + 0.8, CUES.stare, 0.35, 0.74, first);
  shout(CUES.stare + 0.02, 0.9, 88, 0.35, 1, first, stairs);
  groan(CUES.stare + 0.9, CUES.hunt, 0.45, 0.82, first);
  shout(CUES.hunt, 1.1, 118, 0.5, 1, first, stairs);
  groan(CUES.hunt + 0.9, CUES.hit, 0.8, 1.12, first);
  groan(54, CUES.shut + 1.2, 0.3, 0.72, first);
  groan(CUES.rising, CUES.end, 0.5, 0.86, first);
  click(CUES.identify + 0.22, 0.12, [master]);
  appear(CUES.identify + 0.22, [659.3, 987.8], 0.13);
  // The reward: it opens, the bar climbs, and stops half-way.
  appear(CUES.reward + 0.05, [784, 1174.7, 1568], 0.09);
  for (let i = 0; i < 9; i++)
    glass(CUES.reward + 0.95 + 0.1 * i, 659.3 * 2 ** (i / 12), 0.022, 0.35);
  glass(CUES.reward + 1.92, 1318.5, 0.07, 1.6);

  /* ---- The trolley ------------------------------------------------------- */
  const cart = placed(towards((t) => cartAt(t).position));
  click(CUES.grab + 0.4, 0.4, [cart, room]);
  const rolling = filter("bandpass", 420, 0.8);
  send(
    chain(
      air(pink, CUES.shove - 0.3, CUES.hit),
      rolling,
      envelope([
        [CUES.shove - 0.3, 0],
        [CUES.shove, 0.15],
        [CUES.shove + 0.55, 0.9],
        [CUES.hit, 0.5],
      ]),
    ),
    cart,
    stairs,
  );
  for (let i = 0, at = CUES.shove - 0.25; at < CUES.hit; i++) {
    clang(at, 0.16 + 0.03 * i, 1500 + 500 * random(), 0.12, cart, stairs);
    at += 0.05 + 0.07 * random();
  }
  // Front wheels over the edge; the blow, soft then hard; what is in it.
  const front = CUES.shove + 0.55;
  clang(front, 0.5, 520, 0.3, cart, stairs);
  thump(front, 140, 60, 0.2, 0.5, [cart, stairs]);
  thump(CUES.hit, 95, 34, 0.45, 1.3, [cart, stairs, master]);
  play("coup-1", CUES.hit - 0.02, { level: 1, rate: 0.75 }, cart, stairs);
  clang(CUES.hit, 0.9, 330, 0.7, cart, stairs);
  for (const [at, level] of [
    [CUES.hit + 0.09, 0.6],
    [CUES.topple + 0.34, 0.5],
    [CUES.topple + 0.84, 0.7],
  ])
    play("coup-2", at, { level, rate: 0.9, length: 0.3 }, cart, stairs);
  // Pushed back together, wheel after wheel, step after step.
  for (const [after, level] of [
    [0.2, 0.45],
    [0.36, 0.5],
    [0.52, 0.55],
  ]) {
    clang(CUES.hit + after, level, 470 + 90 * random(), 0.25, cart, stairs);
    play(
      "pas-traine-1",
      CUES.hit + after - 0.05,
      { level: 0.5, length: 0.3 },
      first,
      stairs,
    );
  }
  // Free of him, it goes down alone.
  for (const [after, level, pitch, length] of [
    [0.12, 0.5, 560, 0.5],
    [0.32, 0.9, 340, 0.8],
    [0.48, 0.7, 450, 0.6],
    [0.62, 1.0, 300, 0.9],
    [0.8, 1.5, 230, 1.7],
    [1.1, 0.8, 380, 0.9],
    [1.38, 0.45, 390, 1.3],
  ]) {
    const at = CUES.topple + after;
    clang(at, level, pitch, length, cart, stairs, stairs);
    thump(at, 130, 55, 0.3, 0.55 * level, [cart, stairs]);
    play(
      "chaine",
      at,
      { level: 0.6 * level, rate: 0.55, length: 0.6 },
      cart,
      stairs,
    );
  }
  shout(CUES.hit + 0.03, 0.6, 96, 0.45, 1, first, stairs);
  for (const [after, level] of [
    // Seat, back, head, then two more steps.
    [0.42, 0.9],
    [0.58, 1.1],
    [0.66, 0.5],
    [0.82, 0.4],
    [1.02, 0.3],
  ]) {
    const at = CUES.topple + after;
    thump(at, 105, 36, 0.45, level, [first, stairs]);
    play("coup-1", at, { level: 0.7 * level, rate: 0.72 }, first, stairs);
  }

  /* ---- The door opposite -------------------------------------------------- */
  play(
    "grincement",
    CUES.shut,
    { level: 0.35, length: 0.45 },
    opposite,
    stairs,
  );
  play("coup-2", CUES.shut + 0.46, { level: 1.3 }, opposite, stairs);
  thump(CUES.shut + 0.46, 92, 40, 0.5, 0.9, [opposite, stairs]);
  play("verrou", CUES.bolt, { level: 1.1 }, opposite, stairs);
  play("verrou", CUES.bolt + 0.42, { level: 1, rate: 0.94 }, opposite, stairs);
  // Something heavy pushed against it from inside.
  const behind = muffled(620, opposite, stairs);
  for (const [at, length, level] of [
    [CUES.bolt + 1.0, 0.75, 1],
    [CUES.bolt + 2.0, 1.1, 1.2],
  ]) {
    creak(at, length, 34, 47, 0.55 * level, [behind]);
    send(
      chain(
        air(pink, at, at + length),
        filter("bandpass", 240, 0.8),
        envelope([
          [at, 0],
          [at + 0.08, 0.9 * level],
          [at + length * 0.8, 0.7 * level],
          [at + length, 0],
        ]),
      ),
      behind,
    );
    thump(at + length, 88, 40, 0.4, 0.7 * level, [behind]);
  }

  /* ---- Upstairs ----------------------------------------------------------- */
  const floor = muffled(420, above, stairs);
  for (const [at, level] of [
    [CUES.thud, 1.3],
    [CUES.thud2, 1],
  ]) {
    thump(at, 82, 30, 0.8, level, [above, stairs, master]);
    play("coup-1", at, { level: 1.4 * level, rate: 0.62 }, floor);
  }
  for (const [at, level] of [
    [CUES.thud2 + 0.75, 0.6],
    [CUES.thud2 + 1.5, 0.75],
    [CUES.thud2 + 1.95, 0.7],
  ]) {
    thump(at, 90, 44, 0.3, 0.5 * level, [above, stairs]);
    play("pas-traine-1", at, { level, rate: 0.95, length: 0.8 }, above, stairs);
  }
  clang(CUES.hand + 0.1, 0.18, 240, 1.4, above, stairs);
  horde.forEach((place, i) => {
    const from = CUES.horde - 1 + [0, 1.2, 2.4, 3.8][i];
    for (const at of footfalls((t) => hordeAt(t)[i], from, CUES.end - 0.05)) {
      step(at, 0.17, 800, place);
      if (random() > 0.4)
        play(
          "pas-traine-2",
          at,
          { level: 0.32, rate: 0.95 + 0.3 * random(), length: 0.5 },
          place,
          stairs,
        );
    }
    // Four throats: one pants, one roars, one wheezes low, one hardly breathes.
    const pitch = [1.42, 0.82, 0.58, 1.05][i];
    groan(from + 0.4, CUES.cry - 0.1 * i, 0.32, pitch, voices[i]);
    if (i === 0)
      for (let at = CUES.cry; at < CUES.end - 0.5; at += 0.72 + 0.2 * random())
        groan(at, at + 0.5, 0.75, pitch * (1 + 0.15 * random()), voices[i]);
    else
      groan(
        CUES.cry + 0.5 * i,
        CUES.end,
        [0, 0.8, 0.7, 0.4][i],
        pitch * [1, 1.12, 1, 1.3][i],
        voices[i],
      );
  });
  // One of them has seen him.
  play(
    "cri",
    CUES.cry,
    { level: 1.1, rate: 0.7, offset: 0.12, length: 2.2 },
    voices[1],
    stairs,
  );
  shout(CUES.cry, 1.5, 150, 0.6, 1, voices[1], stairs);
  shout(CUES.cry + 0.7, 1.2, 210, 0.35, 0.9, voices[0], stairs);
  shout(CUES.cry + 1.3, 1.4, 92, 0.4, 1, voices[2], stairs);
  shout(72.9, 1.1, 190, 0.35, 1, voices[0], stairs);
  shout(74, 1.0, 105, 0.35, 1, voices[3], stairs);
  shout(CUES.lunge, 1.35, 170, 0.9, 1, voices[1], stairs);
  play(
    "cri",
    CUES.lunge + 0.1,
    { level: 1.3, rate: 0.62, offset: 0.2, length: 1.3 },
    voices[1],
    stairs,
  );

  /* ---- The block above the door, dying ------------------------------------- */
  const block = placed(towards(() => [0.98, 2, 9.6]));
  const buzz = (from, to, level) => {
    for (const [f, share] of [
      [100, 1],
      [200, 0.5],
      [1500, 0.05],
    ])
      send(
        chain(
          tone("sawtooth", f, from, to),
          filter("bandpass", 420 + f, 0.8),
          envelope([
            [from, 0],
            [from + 0.02, level * share],
            [to - 0.04, level * share * 0.7],
            [to, 0],
          ]),
        ),
        block,
        stairs,
      );
  };
  for (const [out, back] of OUTAGES) {
    click(out, 0.35, [block, stairs]);
    buzz(back, back + 0.08, 0.16);
    buzz(back + 0.12, back + 0.45, 0.1);
    click(back + 0.12, 0.25, [block]);
  }
  buzz(55.8, 62.65, 0.018);
  // Something is dragged over the ceiling, long before anybody comes down.
  for (const [at, length, level] of [
    [30.9, 1.5, 0.35],
    [32.9, 1.0, 0.28],
    [59.2, 1.9, 0.5],
  ])
    play("pas-traine-2", at, { level, rate: 0.55, length }, floor);

  /* ---- Black --------------------------------------------------------------- */
  thump(CUES.end, 74, 24, 2.4, 1.3, [master, stairs]);
  // One last breath in, and nothing.
  breathe(CUES.end + 0.25, 0.9, 1.3);
  return mixer.finish();
}
