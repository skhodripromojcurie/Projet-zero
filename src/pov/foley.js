// Steps, groans and struck metal: gestures the episodes have in common, played
// on the mixer's instruments. `echo`: the room they ring in, now.
export function footfalls(at, from, to) {
  // Moments when a foot comes down, from the same steps as the picture.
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

export function createFoley(mixer) {
  const { white, random, envelope, filter, air, tone, chain, send, play } =
    mixer;
  const { cry, click, thump } = mixer;

  /** Struck wire and tube: many partials that belong to no chord. */
  const clang = (at, level, pitch, length, ...output) => {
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
  const step = (at, level, colour, ...output) => {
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
      ...output,
    );
    thump(at, 120, 52, 0.14, 0.5 * level, output);
  };
  const groan = (from, to, level, speed, ...output) => {
    const length = to - from;
    play(
      "rale",
      from,
      {
        rate: speed,
        length,
        level,
        points: [
          [0, 0],
          [Math.min(0.5, length / 4), 1],
          [length * 0.7, 0.8],
          [length, 0],
        ],
      },
      ...output,
    );
  };
  const shout = (at, length, pitch, level, ...output) =>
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
      rough: 1,
      output,
    });
  /** Cardboard: a dull box full of things. */
  const carton = (at, level, ...output) => {
    thump(at, 125, 58, 0.2, 0.8 * level, output);
    for (const [f, q, gain] of [
      [260, 2, 1.1],
      [720, 1.4, 0.6],
      [1900, 1, 0.22],
    ])
      send(
        chain(
          air(white, at, at + 0.16),
          filter("bandpass", f * (0.9 + 0.2 * random()), q),
          envelope([
            [at, 0],
            [at + 0.003, gain * level],
            [at + 0.05, gain * level * 0.3],
            [at + 0.15, 0],
          ]),
        ),
        ...output,
      );
  };
  return { clang, step, groan, shout, carton };
}
