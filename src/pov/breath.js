import { noise } from "../animations/curves.js";

// How he breathes, by state, for the whole series: seconds for one breath, how
// loud it is, how uneven, and how often one is skipped or caught short.
export const BREATHS = {
  repos: { length: 3.4, force: 0.26, uneven: 0.12, skip: 0 },
  reveil: { length: 2.9, force: 0.4, uneven: 0.25, skip: 0.12 },
  marche: { length: 2.1, force: 0.42, uneven: 0.22, skip: 0.12 },
  concentration: { length: 3.6, force: 0.2, uneven: 0.3, skip: 0.4 },
  inquietude: { length: 2.4, force: 0.36, uneven: 0.34, skip: 0.22 },
  peur: { length: 1.35, force: 0.62, uneven: 0.3, skip: 0.08 },
  essoufflement: { length: 1.0, force: 0.85, uneven: 0.15, skip: 0 },
};

const chance = (n, seed) => 0.5 + 0.5 * noise(n * 7.31, seed);

/**
 * passages: [[from, to, state], …] → breaths [start, length, force]. Two
 * breaths are never alike: length, level and the silence after each one vary.
 */
export function breathing(passages, seed = 1) {
  const breaths = [];
  let n = seed * 100;
  for (const [from, to, state] of passages) {
    const { length, force, uneven, skip } = BREATHS[state];
    let at = from + 0.3 * length * chance(n, 1);
    while (at < to - 0.5 * length) {
      n += 1;
      const long = length * (0.62 + uneven * (chance(n, 2) - 0.5) * 2);
      const loud = force * (1 + 1.3 * uneven * (chance(n, 3) - 0.5) * 2);
      if (chance(n, 4) >= skip)
        breaths.push([at, Math.min(long, to - at), loud]);
      at += length * (1 + uneven * (chance(n, 5) - 0.4) * 1.6);
    }
  }
  return breaths;
}
