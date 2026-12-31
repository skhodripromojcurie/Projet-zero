import { createPose } from "../animations/humanoid.js";
import { clamp, mix, smooth, track } from "../animations/curves.js";

// What every episode seen through his eyes needs: steps, legs, timed words.
export const STRIDE = 0.58;
const STEP = 1 / 30;

/**
 * pathAt(t) → [x, height, z] of his eyes; turns: keys of the body's yaw, or a
 * function; stride: length of a step at a given speed (longer when he runs).
 */
export function createWalker(pathAt, turns, duration, stride = () => STRIDE) {
  const facing = typeof turns === "function" ? turns : (t) => track(turns, t);
  // Distance walked, so that steps follow the path and never the clock.
  const walked = [0];
  const paces = [0];
  for (let i = 1; i * STEP <= duration; i++) {
    const [ax, , az] = pathAt((i - 1) * STEP);
    const [bx, , bz] = pathAt(i * STEP);
    const step = Math.hypot(bx - ax, bz - az);
    walked.push(walked[i - 1] + step);
    paces.push(paces[i - 1] + step / stride(step / STEP));
  }
  const read = (list) => (t) => {
    const i = clamp(t / STEP, 0, list.length - 1.001);
    const k = Math.floor(i);
    return mix(list[k], list[k + 1], i - k);
  };
  const walkedAt = read(walked);
  /** Steps taken so far: one foot lands at every whole number. */
  const pacedAt = read(paces);

  /** Standing body: which way it faces, legs swung by the distance walked. */
  const standing = (t, breath) => {
    const pose = createPose();
    const j = pose.joints;
    const phase = pacedAt(t) * Math.PI;
    const speed = (walkedAt(t + 0.1) - walkedAt(t - 0.1)) / 0.2;
    const gait = smooth(0.05, 0.6, speed);
    const swing = 0.36 * Math.sin(phase) * gait;
    for (const [side, sign] of [
      ["L", 1],
      ["R", -1],
    ]) {
      j[`thigh${side}`][0] = -sign * swing;
      j[`shin${side}`][0] =
        0.12 + 0.5 * gait * Math.max(0, sign * Math.cos(phase));
      j[`foot${side}`][0] = -0.1;
      j[`upperArm${side}`][0] = sign * swing * 0.7;
      j[`forearm${side}`][0] = -0.35;
    }
    j.chest[0] = 0.03 * breath;
    return { pose, yaw: facing(t), phase, gait };
  };
  return { walkedAt, pacedAt, standing };
}

// Palms towards his face, then the backs of his hands.
export function mixTurn(turn, side) {
  const a = Math.PI * turn;
  return [side * Math.sin(a), 0.25 * Math.cos(a), -Math.cos(a)];
}

/** The line on screen at t, each word with the moment it is heard. */
export function timeWords(captions, t) {
  const caption = captions.find(
    ({ start, end }) => t > start - 0.05 && t < end,
  );
  if (!caption) return null;
  const { start, end, text, said } = caption;
  // No-break space: « ? » and « ! » never stand alone.
  const lines = text.map((line) =>
    line.replace(/ ([?!])/g, "\u00a0$1").split(" "),
  );
  const weight = (word) => word.length + 1.5;
  const total = lines.flat().reduce((sum, word) => sum + weight(word), 0);
  let at = start;
  return {
    opacity: 1 - smooth(end - 0.2, end, t),
    lines: lines.map((words) =>
      words.map((word) => {
        const length = (said * weight(word)) / total;
        at += length;
        return { text: word, start: at - length, end: at };
      }),
    ),
  };
}
