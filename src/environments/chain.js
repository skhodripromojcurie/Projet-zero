// A safety chain as numbers: a line of constant length between two ends, that
// goes round the corners it is given and hangs under its own weight.
const STEPS = 48;

/**
 * `path`: [[x, y, z], …], from one end to the other round the obstacles.
 * Returns `count` points evenly spread along a chain `length` metres long.
 */
export function chainLine(path, length, count) {
  const far = [0];
  for (let i = 1; i < path.length; i++)
    far.push(
      far[i - 1] + Math.hypot(...path[i].map((v, k) => v - path[i - 1][k])),
    );
  const total = far.at(-1);
  const at = (u, sag) => {
    const s = u * total;
    let i = 1;
    while (i < far.length - 1 && far[i] < s) i++;
    const w = (s - far[i - 1]) / (far[i] - far[i - 1] || 1);
    const p = path[i].map((v, k) => path[i - 1][k] + (v - path[i - 1][k]) * w);
    p[1] -= 4 * u * (1 - u) * sag;
    return p;
  };
  // How low it hangs for its length to be the right one.
  const lay = (sag) => {
    const points = [];
    const run = [0];
    for (let i = 0; i <= STEPS; i++) {
      points.push(at(i / STEPS, sag));
      if (i)
        run.push(
          run[i - 1] +
            Math.hypot(...points[i].map((v, k) => v - points[i - 1][k])),
        );
    }
    return { points, run };
  };
  let low = 0;
  let high = length;
  for (let i = 0; i < 24; i++) {
    const sag = (low + high) / 2;
    if (lay(sag).run.at(-1) < length) low = sag;
    else high = sag;
  }
  const { points, run } = lay(low);
  return Array.from({ length: count }, (_, n) => {
    const s = (n / (count - 1)) * run.at(-1);
    let i = 1;
    while (i < STEPS && run[i] < s) i++;
    const w = (s - run[i - 1]) / (run[i] - run[i - 1] || 1);
    return points[i].map(
      (v, k) => points[i - 1][k] + (v - points[i - 1][k]) * w,
    );
  });
}
