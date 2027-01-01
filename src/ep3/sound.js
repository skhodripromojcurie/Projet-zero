import { noise } from "../animations/curves.js";
import { createFoley, footfalls } from "../pov/foley.js";
import { createThroats } from "../pov/throats.js";
import { createMixer } from "../pov/mixer.js";
import { knocks, landings } from "./props.js";
import { firstAt, packAt, runnerAt, workerAt } from "./people.js";
import {
  CAPTIONS,
  CUES,
  DURATION,
  gazeAt,
  pacedAt,
  pathAt,
  sampleEpisode,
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

export async function renderSoundtrack(rate = 44100) {
  const mixer = await createMixer({
    duration: DURATION,
    captions: CAPTIONS,
    samples: SAMPLES,
    gazeAt,
    front: [-1, 0],
    rate,
  });
  const { ctx, master, glue, pink, white, random } = mixer;
  const { room, street, stairs, space, thought } = mixer;
  const { envelope, filter, air, tone, chain, send, play, placed } = mixer;
  const { creak, click, thump, appear, breathe } = mixer;
  const { clang, step, groan, carton } = createFoley(mixer);
  const { voice } = createThroats(mixer);
  const { end } = CUES;

  /** Something in the world, heard from where he is and where he looks. */
  const at = (where) =>
    placed((t) => {
      const [x, , z] = typeof where === "function" ? where(t) : where;
      const [ex, , ez] = pathAt(t);
      return [x - ex, z - ez];
    });
  const last = {};
  const follow = (name, stateAt) =>
    at((t) => {
      const state = stateAt(t);
      if (state) last[name] = state.position;
      return last[name] ?? [0, 0, 0];
    });
  const muffled = (cutoff, ...outputs) => {
    const node = filter("lowpass", cutoff, 0.6);
    send(node, ...outputs);
    return node;
  };
  /** A noise bed that comes and goes with the places. */
  const bed = (name, points, output) =>
    play(name, 0, { length: end, points }, output);

  /* ---- Places: the stairwell, the street, the shop, the storeroom -------- */
  bed(
    "couloir",
    [
      [0, 0.16],
      [CUES.exit, 0.13],
      [12.6, 0.02],
      [CUES.bell, 0.02],
      [CUES.close + 1, 0.09],
      [end, 0.13],
    ],
    master,
  );
  bed(
    "ville",
    [
      [0, 0.05],
      [9, 0.07],
      [CUES.exit, 0.13],
      [12.3, 0.42],
      [CUES.shop, 0.38],
      [CUES.close, 0.32],
      [CUES.close + 1, 0.07],
      [CUES.push, 0.05],
      [54, 0.02],
      [end, 0.02],
    ],
    master,
  );
  const outside = [
    [0, 0],
    [CUES.exit, 0.02],
    [12.5, 0.1],
    [CUES.shop, 0.09],
    [CUES.close, 0.07],
    [CUES.close + 1, 0.013],
    [40, 0.01],
    [54, 0],
    [end, 0],
  ];
  // Far away, an alarm nobody turns off, and a horn that is stuck.
  play(
    "alarme",
    0,
    { length: end, points: outside },
    muffled(1500, at([-11, 0, -60]), street),
  );
  const horn = muffled(900, at([-30, 0, 45]), street);
  for (const f of [392, 494])
    send(
      chain(
        tone("sawtooth", f, 0, end),
        filter("bandpass", 780, 1.2),
        envelope(outside.map(([t, v]) => [t, v * 0.9])),
      ),
      horn,
    );
  // Wind between the fronts.
  send(
    chain(
      air(pink, 0, end),
      filter("bandpass", 330, 0.6),
      envelope([
        [0, 0.1],
        [CUES.exit, 0.1],
        [12.6, 0.3],
        [15, 0.2],
        [18, 0.3],
        [CUES.close, 0.18],
        [CUES.close + 1, 0.05],
        [end, 0.05],
      ]),
    ),
    master,
  );
  // The tube that will not start, then the little fridge.
  const neon = at([-16.7, 0, -1.5]);
  const fridge = at([-18.7, 0, -4.5]);
  for (const [f, level, output] of [
    [100, 0.03, neon],
    [300, 0.012, neon],
    [2380, 0.0022, neon],
    [50, 0.05, fridge],
    [150, 0.012, fridge],
  ])
    send(
      chain(
        tone("sawtooth", f, CUES.bell, 66),
        filter("lowpass", Math.max(500, f * 1.5), 0.7),
        envelope([
          [CUES.bell, 0],
          [CUES.close + 0.6, level],
          [CUES.push, level],
          [53, level * 0.35],
          [66, 0],
        ]),
      ),
      output,
      room,
    );
  for (let t = CUES.bell + 0.3, was = 1; t < CUES.push; t += 1 / 30) {
    const { tube } = sampleEpisode(t);
    if (was < 0.5 && tube > 0.5) click(t, 0.06, [neon, room]);
    was = tube;
  }

  /* ---- No music: the low growl ------------------------------------------- */
  for (const [f, level] of [
    [41.2, 0.2],
    [41.9, 0.18],
    [61.9, 0.06],
    [87.8, 0.04],
  ])
    send(
      chain(
        tone("sawtooth", f, 0, end),
        filter("lowpass", 190, 1.2),
        envelope(
          [
            [0, 1.5],
            [2, 0.9],
            [6, 0.5],
            [CUES.exit, 0.4],
            [13, 0.2],
            [CUES.back, 0.45],
            [CUES.bell, 0.2],
            // It beats like an animal breathing: kept away from the throats.
            [CUES.pass, 0.07],
            [CUES.pause + 0.5, 0.1],
            [CUES.leave + 1, 0.07],
            [38, 0.08],
            [CUES.noise, 0.05],
            [CUES.noise + 1.5, 0.3],
            [CUES.shoe, 0.55],
            [CUES.surge - 0.4, 0.05],
            [CUES.surge, 1],
            [CUES.shove + 0.3, 0.8],
            [57.3, 0.2],
            [CUES.pull, 0.22],
            [CUES.crash, 0.9],
            [63.5, 0.15],
            [68, 0.05],
            [CUES.level, 0.12],
            [end - 0.02, 0.5],
            [end, 0],
          ].map(([t, v]) => [t, v * level]),
        ),
      ),
      master,
      space,
    );

  /* ---- Adam: breath, cloth, steps, heart ---------------------------------- */
  const pant = (from, offset, length, level, speed) =>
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
    [0.05, 0.1, 4.2, 0.6, 1.15],
    [6.2, 0.4, 4.6, 0.55, 1.12],
    [10.9, 2.2, 2.6, 0.45, 1.05],
    [14.6, 0.3, 2.2, 0.45, 1.05],
    [18.9, 1.1, 4.0, 0.55, 1.12],
    [24.4, 0.6, 3.6, 0.42, 1.0],
    [28.1, 3.2, 2.5, 0.26, 0.92],
    [48.0, 3.4, 1.0, 0.25, 0.95],
    [16.35, 2.0, 2.6, 0.5, 1.12],
    [CUES.surge + 0.02, 0.2, 0.45, 0.85, 1.25],
    // The air goes out of him with the blow.
    [CUES.shove + 0.02, 0.15, 0.42, 1.0, 1.05],
    [56.5, 0.9, 3.5, 0.6, 1.18],
    [60.0, 2.4, 1.6, 0.6, 1.18],
    [62.1, 0.1, 4.9, 0.6, 1.1],
    [68.8, 2.0, 3.2, 0.36, 0.98],
  ])
    pant(...breath);
  // Held while someone listens; then all of it at once.
  play("soupir", 34.45, { level: 1.0, rate: 1.0 }, master, room);
  for (const breath of [
    [37.9, 1.5, 0.5],
    [39.8, 1.5, 0.45],
    [42.7, 0.9, 0.35],
    [45.9, 1.4, 0.45],
    [51.0, 1.5, 0.6],
    [52.8, 1.3, 0.5],
    [73.5, 0.32, 0.6],
    [75.5, 0.7, 0.45],
  ])
    breathe(...breath);
  for (const [t, length, level] of [
    [0.3, 0.8, 0.5],
    [CUES.miss, 0.7, 0.7],
    [CUES.exit, 0.6, 0.4],
    [16, 0.7, 0.35],
    [27, 0.9, 0.6],
    [35, 0.8, 0.45],
    [39.4, 0.6, 0.4],
    [CUES.surge + 0.1, 0.6, 0.6],
    [CUES.shove - 0.1, 0.6, 0.7],
    [57.2, 0.8, 0.5],
    [CUES.pull - 0.1, 0.7, 0.7],
    [66.6, 0.8, 0.3],
  ])
    play("draps", t, { level, length }, master, room);
  const ground = (t) => {
    if (t < 10.2) return ["stairs", 1.18, 1.05, stairs, 1500];
    if (t < 12.2) return ["hall", 1.1, 0.7, stairs, 1200];
    if (t < CUES.bell - 0.2) return ["street", 0.92, 0.75, street, 900];
    return ["shop", 1.12, 0.5, room, 1300];
  };
  for (let count = 0, t = 0; t < end; t += 1 / 60) {
    if (Math.floor(pacedAt(t)) <= count) continue;
    count = Math.floor(pacedAt(t));
    const [, speed, level, echo, colour] = ground(t);
    const soft = 0.75 + 0.25 * noise(count, 9);
    const force =
      0.6 + 0.4 * Math.min(1, (pacedAt(t + 0.1) - pacedAt(t - 0.1)) / 0.6);
    play(
      "pas",
      t - 0.02,
      {
        offset: 0.4 * (count % 6),
        length: 0.32,
        level: level * soft * force,
        rate: speed,
      },
      master,
      echo,
    );
    step(t, 0.12 * soft * force, colour, master, echo);
    thump(t, 105, 46, 0.16, 0.3 * soft * force, [master]);
  }
  for (let t = 0.2; t < end - 0.15;) {
    const { fear } = sampleEpisode(t);
    for (const [offset, level] of [
      [0, 1],
      [0.17 - 0.04 * fear, 0.6],
    ])
      thump(t + offset, 74, 34, 0.22, level * (0.04 + 0.36 * fear));
    t += 0.95 - 0.42 * fear;
  }
  for (const { who, voice, start } of CAPTIONS)
    play(
      voice,
      start,
      {
        level:
          { "adam-14": 1.9, "adam-11": 0.95, "adam-13": 1.05 }[voice] ?? 1.3,
      },
      glue,
      who === "pensée" ? thought : start < 10 ? stairs : room,
    );

  /* ---- C01: the stairs ----------------------------------------------------- */
  const first = follow("first", firstAt);
  const pack = [0, 1, 2, 3].map((i) => follow(`pack${i}`, (t) => packAt(t)[i]));
  // Each of them has a throat of its own, and keeps it all along.
  const people = ["striped", "woman", "bald", "thin"];
  const inStairs = people.map((name, i) => voice(name, pack[i], stairs));
  const crawler = voice("first", first, stairs);
  inStairs[0].effort(0.05, 0.55, 1.0);
  crawler.rattle(0, 1.5, 0.9);
  crawler.effort(CUES.grab - 0.3, 0.8, 0.9);
  // Both hands on the first one; behind, she finds the frame of his door.
  play("draps", 0.1, { level: 1.0, length: 0.5, rate: 1.1 }, master, stairs);
  thump(0.3, 120, 50, 0.25, 0.7, [pack[0], stairs]);
  play("coup-1", CUES.blocked, { level: 0.5, rate: 0.9 }, pack[1], stairs);
  inStairs[1].gasp(CUES.seen - 0.3, 0.3, 0.7);
  inStairs[1].alarm(CUES.seen, 0.95, 1.0);
  play("draps", CUES.grab, { level: 0.9, length: 0.35, rate: 1.4 }, master);
  clang(2.6, 0.22, 240, 1.6, at([3.6, 0, 8.6]), stairs);
  // The trolley, kicked aside on the half-landing.
  const trolley = at([5.4, 0, 8]);
  for (const [t, level, pitch] of [
    [3.05, 1.0, 330],
    [3.23, 0.6, 520],
    [3.41, 0.8, 280],
  ]) {
    clang(t, level, pitch, 0.9, trolley, stairs);
    thump(t, 130, 55, 0.25, 0.5 * level, [trolley, stairs]);
  }
  // The missed step: his heel, the wall, his palm on the paint.
  thump(CUES.miss + 0.2, 110, 40, 0.4, 1.1, [master, stairs]);
  play("coup-1", CUES.miss + 0.22, { level: 0.55, rate: 1.1 }, master, stairs);
  play("draps", CUES.miss + 0.25, { level: 0.8, length: 0.5 }, master, stairs);
  voice("striped", at([4.6, 0, 8.4]), stairs).growl(8.0, 1.2, 0.4);
  play(
    "cri",
    3.6,
    { level: 0.8, rate: 0.68, offset: 0.15, length: 1.7 },
    pack[1],
    stairs,
  );
  // Through a shop window: the lows stay outside, the highs arrive worn.
  const glass = [0, 1, 2, 3].map((i) => {
    const pane = filter("highpass", 260, 0.6);
    const thick = ctx.createGain();
    thick.gain.value = 0.8;
    chain(
      pane,
      thick,
      muffled(
        1150,
        follow(`outside${i}`, (t) => packAt(t)[i]),
        room,
      ),
    );
    return pane;
  });
  for (const [i, place] of pack.entries()) {
    const steps = footfalls((t) => packAt(t)[i], 0.2, 35);
    for (const t of steps) {
      const [x] = packAt(t)[i].position;
      const out = x < -3.4;
      // On the other side of the glass, only the drag of their feet is left.
      const near = t > CUES.close + 0.9 ? 0.3 : 1;
      // Once he has shut himself in, it all comes through the window.
      const heard = near < 1 ? [glass[i]] : [place, out ? street : stairs];
      step(t, 0.22 * near, out ? 700 : 900, ...heard);
      if ((Math.round(t * 60) + i) % 3)
        play(
          "pas-traine-2",
          t,
          {
            level: (out ? 0.42 : 0.3) * (near < 1 ? 0.8 : 1),
            rate: 0.9 + 0.3 * random(),
            length: 0.55,
          },
          ...heard,
        );
    }
    const pitch = [1.1, 0.98, 0.92, 1.04][i];
    groan(0.3 * i, 3.6, 0.28, pitch * 1.1, place, stairs);
    inStairs[i].idle(0.9 + 0.45 * i, 3.8, 0.55);
    // Two flights behind him already: less of them, more of his own shoes.
    inStairs[i].idle(3.9 + 0.4 * i, 9.5, 0.26);
    groan(10, 21 + i, 0.18, pitch, place, street);
    voice(people[i], place, street).idle(15.6 + 0.3 * i, 21 + i, 0.5);
  }

  /* ---- C02: outside --------------------------------------------------------- */
  const gate = at([-3.3, 0, 8.4]);
  play("verrou", CUES.exit - 0.12, { level: 1.2, rate: 1.1 }, gate, stairs);
  play("coup-2", CUES.exit, { level: 0.9 }, gate, stairs);
  play("grincement", CUES.exit + 0.1, { level: 0.5, rate: 1.2 }, gate, stairs);
  clang(CUES.exit + 0.78, 0.35, 260, 0.9, gate, street);
  play("cri-lointain", CUES.scream, { level: 1.7 }, at([-24, 0, -20]), street);
  play(
    "cri-lointain",
    19.6,
    { level: 0.8, rate: 0.9 },
    muffled(1600, at([6, 0, -40]), street),
    street,
  );
  const runner = follow("runner", runnerAt);
  for (const t of footfalls(runnerAt, 13.1, 16.4))
    step(t, 0.3, 1100, runner, street);
  voice("woman", pack[1], street).alarm(CUES.back + 0.35, 1.0, 0.75);
  thump(CUES.back + 0.3, 92, 40, 0.4, 0.7, [gate, street]);
  play("coup-2", CUES.back + 0.3, { level: 0.9 }, gate, street);
  // The one bent behind the car: wet, busy, then it stops.
  const stooped = at([-10.7, 0, 5.4]);
  const eater = voice("thin", stooped, street);
  eater.rattle(12.8, 2.0, 0.7);
  eater.rattle(16.6, 1.8, 0.8);
  eater.gasp(18.6, 0.5, 0.5);
  eater.growl(19.05, 0.9, 0.5);
  for (let t = 17.2; t < 19.6; t += 0.24)
    if (random() > 0.35)
      play("draps", t, { level: 0.16, length: 0.12, rate: 1.7 }, master);

  /* ---- C03: the shop --------------------------------------------------------- */
  const door = at([-14.92, 0, -1.2]);
  play("poignee", CUES.shop, { level: 0.9 }, door, room);
  const ring = (t, level) => {
    for (const [f, gain, length] of [
      [2093, 1, 1.7],
      [2110, 0.6, 1.5],
      [5010, 0.5, 0.9],
      [8700, 0.22, 0.5],
    ])
      send(
        chain(
          tone("sine", f, t, t + length),
          envelope([
            [t, 0],
            [t + 0.002, 0.16 * gain * level],
            [t + length * 0.3, 0.05 * gain * level],
            [t + length, 0],
          ]),
        ),
        door,
        room,
      );
  };
  for (const [after, level] of [
    [0, 1],
    [0.17, 0.75],
    [0.36, 0.55],
    [0.58, 0.35],
  ])
    ring(CUES.bell + after, level);
  ring(CUES.close + 0.55, 0.22);
  ring(CUES.close + 0.74, 0.12);
  creak(CUES.close + 0.1, 0.8, 26, 40, 0.05, [door, room]);
  play("serrure", CUES.close + 1.05, { level: 0.6 }, door, room);
  play("verrou", CUES.bolt + 0.14, { level: 1.3 }, door, room);
  const beyond = people.map((name, i) => glass[i] && voice(name, glass[i]));
  beyond[0].moan(28.3, 0.9, 1.0);
  beyond[0].rattle(29.3, 0.7, 0.8);
  beyond[0].gasp(30.15, 0.5, 0.8);
  beyond[1].moan(CUES.pause - 0.95, 0.8, 1.0);
  // She stops, and smells: only her breath, and her teeth.
  beyond[1].whistle(CUES.pause + 0.1, 0.9, 1.3);
  beyond[1].jaws(CUES.pause + 1.05, 4, 0.9);
  beyond[1].gasp(CUES.leave - 0.45, 0.45, 0.8);
  beyond[1].gulp(CUES.leave + 0.12, 1.0);
  beyond[1].moan(CUES.leave + 0.45, 0.85, 0.8);
  beyond[1].whistle(34.5, 0.7, 1.0);
  beyond[1].rattle(35.4, 0.6, 0.5);
  beyond[2].whistle(30.5, 0.6, 0.8);
  // Shoes nobody lifts any more, each at its own pace.
  for (const [i, from, to, gap] of [
    [0, 28.4, 31.0, 0.62],
    [1, 29.0, CUES.pause, 0.74],
    [1, CUES.leave + 0.1, 36.2, 0.81],
  ])
    for (let t = from, k = 0; t < to; k++) {
      play(
        k % 2 ? "pas-traine-1" : "pas-traine-2",
        t,
        { level: 1.5 + 0.6 * random(), length: 0.55, rate: 1 + 0.2 * random() },
        glass[i],
      );
      t += gap * (0.8 + 0.5 * random());
    }
  // A finger along the window.
  creak(CUES.pause + 0.55, 0.7, 92, 120, 0.05, [glass[1]]);

  /* ---- C04: the bar ---------------------------------------------------------- */
  const shelf = at([-19.1, 0, -2.1]);
  clang(CUES.take + 0.08, 0.4, 410, 0.9, shelf, room);
  clang(CUES.take + 0.42, 0.55, 560, 1.4, shelf, room);
  // The far end drags on the tiles, then lets go.
  const tip = at([-18.9, 0, -1.85]);
  send(
    chain(
      air(white, CUES.take + 0.2, CUES.take + 0.95),
      filter("bandpass", 3100, 5),
      envelope([
        [CUES.take + 0.2, 0],
        [CUES.take + 0.3, 0.1],
        [CUES.take + 0.5, 0.05],
        [CUES.take + 0.7, 0.12],
        [CUES.take + 0.93, 0],
      ]),
    ),
    tip,
    room,
  );
  clang(CUES.take + 0.95, 0.32, 760, 1.6, tip, room);
  // An object of the System: heavier than a word, closed like a lock.
  thump(CUES.item, 58, 36, 0.9, 0.4);
  for (const [i, f] of [196, 294, 392].entries())
    send(
      chain(
        tone("triangle", f, CUES.item + 0.05 * i, CUES.item + 2.2),
        envelope([
          [CUES.item + 0.05 * i, 0],
          [CUES.item + 0.05 * i + 0.012, 0.09],
          [CUES.item + 0.6, 0.03],
          [CUES.item + 2.2, 0],
        ]),
      ),
      master,
      space,
    );
  click(CUES.item + 0.18, 0.35, [master, space]);
  appear(CUES.optional, [784, 1174.7], 0.045);

  /* ---- C05: the storeroom ------------------------------------------------------ */
  const reserve = at([-22.9, 0, -0.6]);
  const behind = muffled(1500, reserve, room);
  clang(CUES.noise, 1.0, 380, 1.0, behind, room);
  clang(CUES.noise + 0.2, 0.4, 610, 0.7, behind);
  carton(CUES.carton + 0.42, 1.4, behind, room);
  carton(CUES.carton + 0.66, 0.5, behind);
  play(
    "pas-traine-1",
    CUES.carton + 1.0,
    { level: 0.7, rate: 0.8 },
    behind,
    room,
  );
  play("draps", 50.2, { level: 0.5, length: 0.8, rate: 0.7 }, behind);
  const pass = at([-19.7, 0, -1.2]);
  play("grincement", CUES.push + 0.1, { level: 0.55, rate: 0.9 }, pass, room);
  creak(CUES.push + 0.2, 1.3, 24, 36, 0.06, [pass, room]);

  /* ---- C06: the fight ---------------------------------------------------------- */
  const worker = follow("worker", workerAt);
  carton(CUES.surge - 0.02, 1.3, reserve, room);
  carton(CUES.surge + 0.16, 0.8, reserve, room);
  play(
    "cri",
    CUES.surge,
    { level: 1.3, rate: 0.74, offset: 0.12, length: 1.5 },
    worker,
    room,
  );
  const clerk = voice("clerk", worker, room);
  clerk.gasp(CUES.surge - 0.28, 0.3, 0.9);
  clerk.alarm(CUES.surge, 1.0, 1.15);
  thump(CUES.surge, 70, 28, 0.8, 1.2, [master, space]);
  clerk.growl(CUES.surge + 1.02, CUES.shove - CUES.surge - 1.05, 1.05);
  clerk.jaws(CUES.shove - 0.34, 3, 1.1);
  for (const t of footfalls(workerAt, CUES.surge, CUES.strike)) {
    step(t, 0.3, 650, worker, room);
    play(
      "pas-traine-2",
      t,
      { level: 0.5, length: 0.5, rate: 1.1 },
      worker,
      room,
    );
  }
  // The bar in his chest: more meat than metal.
  play("coup-1", CUES.shove, { level: 1.1, rate: 0.85 }, worker, room);
  thump(CUES.shove, 130, 42, 0.35, 1.3, [worker, master]);
  clang(CUES.shove, 0.5, 470, 0.5, worker, room);
  clang(CUES.shove + 0.02, 0.22, 1130, 0.7, master, room);
  play("draps", CUES.shove + 0.2, { level: 0.9, length: 0.5 }, worker, room);
  clerk.effort(CUES.shove + 0.03, 0.55, 1.1);
  clerk.last(CUES.shove + 0.6, 0.7, 0.7);
  clerk.gulp(57.35, 1.2);
  clerk.rattle(57.65, 0.6, 0.8);
  clerk.whistle(58.45, 0.55, 1.0);
  clerk.moan(59.05, 0.9, 1.1);
  clerk.jaws(60.05, 3, 0.9);
  clerk.gasp(60.45, 0.4, 0.8);
  clerk.effort(60.95, 0.3, 0.8);
  clerk.gasp(61.3, 0.45, 0.8);
  // His shoulder against the shelf, and what it was holding.
  const rack = at([-21.6, 0, -1.9]);
  play("coup-2", CUES.shoulder, { level: 0.9 }, rack, room);
  thump(CUES.shoulder, 105, 45, 0.35, 0.9, [rack, master]);
  clang(CUES.shoulder, 0.7, 250, 1.3, rack, room);
  for (const [after, level] of [
    [0.8, 0.3],
    [1.6, 0.22],
    [2.0, 0.15],
  ])
    clang(CUES.shoulder + after, level, 300, 0.7, rack, room);
  creak(CUES.shoulder + 0.2, 1.9, 34, 28, 0.08, [rack, room]);
  // It holds; its feet let go; then all of it comes.
  clang(CUES.pull + 0.08, 0.55, 210, 0.8, rack, room);
  creak(CUES.pull + 0.05, 0.5, 26, 34, 0.14, [rack, room]);
  creak(CUES.pull + 0.45, 0.85, 34, 78, 0.24, [rack, room]);
  send(
    chain(
      air(white, CUES.pull + 0.45, CUES.pull + 1.0),
      filter("bandpass", 1500, 3),
      envelope([
        [CUES.pull + 0.45, 0],
        [CUES.pull + 0.55, 0.2],
        [CUES.pull + 1.0, 0],
      ]),
    ),
    rack,
    room,
  );
  for (const t of knocks) {
    carton(t, 1.5, worker, room);
    thump(t, 120, 50, 0.25, 0.8, [worker, master]);
  }
  clerk.effort(CUES.strike, 0.45, 1.1);
  thump(CUES.strike, 120, 44, 0.35, 1.2, [rack, master]);
  for (const [after, level, pitch, length] of [
    [0, 2.0, 190, 1.9],
    [0.03, 1.4, 330, 1.4],
    [0.13, 1.2, 260, 1.2],
    [0.27, 0.8, 420, 0.9],
    [0.44, 0.6, 520, 0.8],
    [0.7, 0.35, 380, 0.9],
  ]) {
    clang(CUES.crash + after, level, pitch, length, rack, room, stairs);
    play(
      "chaine",
      CUES.crash + after,
      { level: 0.8 * level, rate: 0.5, length: 0.6 },
      rack,
      room,
    );
  }
  thump(CUES.crash, 78, 26, 1.1, 1.9, [rack, master, space]);
  play("coup-2", CUES.crash, { level: 1.7, rate: 0.7 }, rack, room);
  for (const { at: t, x, z } of landings) {
    const place = at([x, 0, z]);
    carton(t, 1.3, place, room);
    carton(t + 0.21, 0.4, place, room);
  }
  // What goes on rolling and dropping, further and further apart.
  for (let i = 0, t = CUES.crash + 0.9; t < 69.5; i++) {
    const place = at([-21 - 1.4 * random(), 0, -0.4 - 1.4 * random()]);
    const level = 0.5 * Math.exp(-(t - CUES.crash) * 0.24);
    if (i % 3 === 0) carton(t, level, place, room);
    else clang(t, 0.45 * level, 500 + 900 * random(), 0.4, place, room);
    t += 0.25 + 0.22 * i * (0.6 + 0.8 * random());
  }
  // His hand on the concrete, and the last of his breath.
  const dying = at([-20.9, 0, -0.9]);
  const spent = voice("clerk", dying, room);
  spent.rattle(CUES.crash + 0.8, 1.1, 0.7);
  spent.last(CUES.still - 1.15, 1.25, 0.8);
  for (let t = CUES.crash + 1; t < CUES.still - 0.2; t += 0.38 + 0.2 * random())
    send(
      chain(
        air(white, t, t + 0.22),
        filter("bandpass", 2300, 2.5),
        envelope([
          [t, 0],
          [t + 0.05, 0.05],
          [t + 0.2, 0],
        ]),
      ),
      dying,
      room,
    );

  /* ---- C07, C08: experience, level --------------------------------------------- */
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
  // Counted, quick and small: three grains going up.
  for (const [i, f] of [1046.5, 1318.5, 1568].entries())
    note(CUES.xp + 0.1 + 0.07 * i, f, 0.05, 0.7);
  thump(CUES.xp, 64, 40, 0.5, 0.3);
  for (const [i, f] of [1174.7, 1568, 1975.5, 2349].entries())
    note(CUES.bonus + 0.08 + 0.055 * i, f, 0.038, 0.8);
  // The level: it comes from under him, opens, and stays a while.
  const { level } = CUES;
  send(
    chain(
      air(pink, level - 0.5, level + 0.2),
      filter("bandpass", 1200, 0.8),
      envelope([
        [level - 0.5, 0],
        [level, 0.35],
        [level + 0.18, 0],
      ]),
    ),
    master,
    space,
  );
  thump(level, 52, 30, 1.8, 0.7, [master, space]);
  for (const [i, f] of [146.8, 220, 293.7, 440, 587.3, 880].entries()) {
    note(level + 0.05 * i, f, 0.064 / (1 + 0.25 * i), 4.1, "triangle");
    note(level + 0.05 * i, f * 1.003, 0.038 / (1 + 0.25 * i), 4.1);
  }
  for (const [i, f] of [1760, 2349, 2637].entries())
    note(level + 0.35 + 0.11 * i, f, 0.03, 1.6);

  /* ---- Black ---------------------------------------------------------------- */
  thump(end, 74, 24, 1.8, 0.32, [master, space]);
  breathe(end + 0.3, 0.9, 0.6);
  return mixer.finish();
}
