import { clamp, mix, smoother } from "../animations/curves.js";

export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const FINE = 1 / 60;

/**
 * What he looks at, as a list: [time, seconds to get there, target]. A target
 * is a point of the room, a function of time, or angles { yaw, pitch }.
 * `first`: which way his body faces at 0.
 */
export function createGaze({ looks, pathAt, duration, first }) {
  const angles = (target, t) => {
    const at = typeof target === "function" ? target(t) : target;
    if (!Array.isArray(at)) return at;
    const [x, y, z] = pathAt(t);
    return {
      yaw: Math.atan2(at[0] - x, at[2] - z),
      pitch: Math.atan2(at[1] - y, Math.hypot(at[0] - x, at[2] - z)),
    };
  };
  function look(t) {
    const last = Math.max(
      0,
      looks.findLastIndex(([at]) => at <= t),
    );
    const from = Math.max(0, last - 2);
    let { yaw, pitch } = angles(looks[from][2], t);
    for (let i = from + 1; i <= last; i++) {
      const [at, length, target] = looks[i];
      const next = angles(target, t);
      const w = smoother(at, at + length, t);
      yaw += wrap(next.yaw - yaw) * w;
      pitch = mix(pitch, next.pitch, w);
    }
    return { yaw, pitch };
  }
  // The same turns, counted without ever jumping by a full circle.
  const wound = [look(0).yaw];
  for (let i = 1; i * FINE <= duration + 1; i++)
    wound.push(wound[i - 1] + wrap(look(i * FINE).yaw - wound[i - 1]));
  // His body follows his eyes, later and more smoothly than they move.
  const eased = wound.map((_, i) => {
    let sum = 0;
    let total = 0;
    for (let k = -46; k <= 22; k++) {
      const w = 1 + Math.cos((Math.PI * (k + 12)) / 35);
      sum += w * wound[clamp(i + k, 0, wound.length - 1)];
      total += w;
    }
    return sum / total;
  });
  const read = (t) => {
    const i = clamp(t / FINE, 0, eased.length - 1.001);
    const k = Math.floor(i);
    return mix(eased[k], eased[k + 1], i - k);
  };
  const facing = (t) => {
    const natural = read(t);
    return natural + wrap(first - natural) * (1 - smoother(0, 1, t));
  };
  return { look, facing };
}
