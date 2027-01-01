// The voices of the infected: eight sounds made from nothing but breath, cords
// and filters, and a throat for each of them so that no two sound alike.
// `who`: { pitch, size (length of the throat), wet, hiss, pace }.
import { noise } from "../animations/curves.js";

export const THROATS = {
  striped: { pitch: 106, size: 1.0, wet: 0.4, hiss: 0.5, pace: 1.0 },
  woman: { pitch: 168, size: 0.82, wet: 0.25, hiss: 1.0, pace: 1.25 },
  bald: { pitch: 88, size: 1.08, wet: 0.7, hiss: 0.3, pace: 0.75 },
  thin: { pitch: 118, size: 0.94, wet: 0.55, hiss: 0.8, pace: 1.1 },
  first: { pitch: 94, size: 1.03, wet: 0.9, hiss: 0.35, pace: 0.85 },
  clerk: { pitch: 104, size: 0.98, wet: 0.65, hiss: 0.6, pace: 1.0 },
};

export function createThroats(mixer) {
  const { ctx, white, random, envelope, filter, air, chain, send, cry, click } =
    mixer;

  const breath = (at, length, level, tones, who, output) => {
    for (const [from, to, q, gain] of tones) {
      const band = filter("bandpass", from / who.size, q);
      band.frequency.setValueAtTime(from / who.size, at);
      band.frequency.linearRampToValueAtTime(to / who.size, at + length);
      send(
        chain(
          air(white, at, at + length),
          band,
          envelope([
            [at, 0],
            [at + 0.35 * length, level * gain],
            [at + 0.7 * length, level * gain * 0.7],
            [at + length, 0],
          ]),
        ),
        ...output,
      );
    }
  };
  /** Bubbles in the throat: short resonant drops, closer and further apart. */
  const bubbles = (at, length, level, who, output) => {
    // Three sizes of drops, each opened and closed along one single breath:
    // hundreds of them cost no more than three.
    const sizes = [300, 430, 610].map((f) => ({ f, points: [[at, 0]] }));
    for (let t = at + 0.01; t < at + length - 0.06;) {
      const u = (t - at) / length;
      const swell = Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08));
      const { points } = sizes[Math.floor(3 * random())];
      points.push(
        [t, 0],
        [t + 0.004, 2.6 * level * swell * (0.4 + 0.6 * random())],
        [t + 0.045, 0],
      );
      t += 0.047 + (0.045 * random()) / who.pace;
    }
    for (const { f, points } of sizes) {
      if (points.length < 2) continue;
      const drop = filter("bandpass", f / who.size, 8);
      drop.frequency.setValueAtTime(f / who.size, at);
      drop.frequency.linearRampToValueAtTime(
        (1.35 * f) / who.size,
        at + length,
      );
      send(
        chain(air(white, at, at + length), drop, envelope(points)),
        ...output,
      );
    }
  };
  const cords = (
    at,
    length,
    pitch,
    level,
    rough,
    vowels,
    who,
    output,
    under = 0.12,
  ) =>
    cry({
      at,
      length,
      pitch: pitch.map(([u, f]) => [
        u,
        f * who.pitch * (1 + 0.04 * noise(at * 7 + u, 31)),
      ]),
      vowels: vowels.map(([a, b, q, g]) => [a / who.size, b / who.size, q, g]),
      level,
      rough,
      under,
      output,
    });

  const voice = (name, ...output) => {
    const who = THROATS[name];
    // Loud enough to be told apart from the bed of the place they are in.
    const near = ctx.createGain();
    near.gain.value = 2.3;
    send(near, ...output);
    const to = [near];
    const self = {
      /** Air through a windpipe that has closed by half. */
      whistle(at, length, level) {
        breath(
          at,
          length,
          level * (0.3 + 0.7 * who.hiss),
          [
            [1900, 2300, 14, 1.1],
            [3100, 2700, 9, 0.5],
            [700, 600, 2, 0.35],
          ],
          who,
          to,
        );
      },
      growl(at, length, level) {
        cords(
          at,
          length,
          [
            [0, 0.78],
            [0.3, 1.0],
            [0.65, 0.88],
            [1, 0.62],
          ],
          level,
          1,
          [
            [330, 420, 4, 1.7],
            [820, 700, 5, 0.8],
            [2200, 2000, 6, 0.2],
          ],
          who,
          to,
        );
        bubbles(at, length, 0.35 * level * who.wet, who, to);
      },
      /** Somebody who would like to speak and has forgotten how: three or four
       * pieces of a voice, broken by the breath, never twice the same. */
      moan(at, length, level) {
        const pieces = 2 + Math.floor(3 * random());
        const open = random() < 0.5;
        for (let i = 0, t = at; i < pieces; i++) {
          const long = (length / pieces) * (0.45 + 0.5 * random());
          const rise = 1.05 + 0.5 * random();
          cords(
            t,
            long,
            [
              [0, rise * 0.9],
              [0.3, rise * 1.12],
              [0.75, rise],
              [1, rise * 0.72],
            ],
            level * (0.6 + 0.5 * random()),
            0.75,
            open
              ? [
                  [690, 560, 5, 1.5],
                  [1150, 980, 6, 1.0],
                  [2600, 2450, 7, 0.45],
                ]
              : [
                  [430, 520, 5, 1.6],
                  [1480, 1250, 6, 0.8],
                  [2500, 2400, 7, 0.45],
                ],
            who,
            to,
            0,
          );
          breath(
            t + 0.6 * long,
            0.6 * long,
            0.5 * level,
            [[1700, 1200, 2, 1]],
            who,
            to,
          );
          t += length / pieces;
        }
      },
      /** A swallow, a click at the back of the throat. */
      gulp(at, level) {
        for (const [after, f] of [
          [0, 340],
          [0.07, 520],
          [0.19, 410],
        ])
          send(
            chain(
              air(white, at + after, at + after + 0.05),
              filter("bandpass", f / who.size, 7),
              envelope([
                [at + after, 0],
                [at + after + 0.005, 2.2 * level],
                [at + after + 0.045, 0],
              ]),
            ),
            ...to,
          );
      },
      /** Teeth that meet without meaning to, never at the same interval. */
      jaws(at, count, level) {
        for (let i = 0, t = at; i < count; i++) {
          click(t, level * (0.5 + 0.7 * random()), to);
          t += (0.07 + 0.19 * random()) / who.pace;
        }
      },
      rattle(at, length, level) {
        bubbles(at, length, level * (0.5 + who.wet), who, to);
        breath(at, length, 0.5 * level, [[520, 380, 2.5, 1]], who, to);
      },
      /** In, against the grain: what makes the back of the neck cold. */
      gasp(at, length, level) {
        breath(
          at,
          length,
          level,
          [
            [900, 1700, 5, 1],
            [2400, 3600, 7, 0.5],
          ],
          who,
          to,
        );
        cords(
          at + 0.15 * length,
          0.8 * length,
          [
            [0, 1.5],
            [0.5, 2.3],
            [1, 2.9],
          ],
          0.35 * level,
          0.9,
          [
            [500, 900, 5, 1],
            [1500, 2100, 6, 0.7],
          ],
          who,
          to,
        );
      },
      /** He has seen you. */
      alarm(at, length, level) {
        level *= 0.62;
        cords(
          at,
          length,
          [
            [0, 1.1],
            [0.12, 2.5],
            [0.45, 2.9],
            [0.8, 2.0],
            [1, 1.1],
          ],
          level,
          1,
          [
            [620, 980, 4, 1.7],
            [1350, 1650, 5, 1.3],
            [2900, 2700, 6, 0.7],
          ],
          who,
          to,
          1,
        );
        breath(at, length, 0.5 * level, [[2600, 1900, 2, 1]], who, to);
      },
      effort(at, length, level) {
        cords(
          at,
          length,
          [
            [0, 1.5],
            [0.15, 1.9],
            [0.5, 1.2],
            [1, 0.8],
          ],
          level,
          0.9,
          [
            [480, 340, 4, 1.8],
            [1100, 800, 5, 0.9],
            [2400, 2100, 6, 0.3],
          ],
          who,
          to,
        );
      },
      /** The chest empties by itself. */
      last(at, length, level) {
        breath(
          at,
          length,
          level,
          [
            [1000, 420, 2, 1],
            [2300, 1300, 5, 0.4],
          ],
          who,
          to,
        );
        bubbles(at + 0.25 * length, 0.6 * length, 0.5 * level, who, to);
      },
      /** What he does when nothing happens: his own order, his own pauses. */
      idle(from, until, level) {
        const acts = [
          "moan",
          "whistle",
          "rattle",
          "gasp",
          "moan",
          "growl",
          "rattle",
        ];
        let k = Math.floor(acts.length * random());
        for (let t = from; t < until - 0.4;) {
          const length = Math.min(until - t, (0.8 + 0.9 * random()) / who.pace);
          self[acts[k % acts.length]](
            t,
            length,
            level * (0.7 + 0.4 * random()),
          );
          if (random() < 0.3)
            self.jaws(t + length, 2 + 3 * random(), 0.35 * level);
          if (random() < 0.35) self.gulp(t + length + 0.05, 0.6 * level);
          k += 1 + Math.floor(2 * random());
          t += length + (0.1 + 0.7 * random()) / who.pace;
        }
      },
    };
    return self;
  };
  return { voice };
}
