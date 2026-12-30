import { createPose } from "../animations/humanoid.js";
import { mix, noise, smooth, smoother, pulse } from "../animations/curves.js";

// Who Adam sees in the street. Pure functions of time, like everything else.
const THIGH = 0.43;
const SHIN = 0.42;
const HIP = 0.86;

/** Two-bone leg: the ankle at `ahead` metres, `up` above its resting height. */
function leg(joints, side, { ahead, up = 0, drop = 0, toe = 0, turn = 0 }) {
  const down = HIP - drop - up;
  const reach = Math.min(Math.hypot(ahead, down), THIGH + SHIN - 0.002);
  const angle = (a, b, c) =>
    Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - c * c) / (2 * a * b))));
  const knee = Math.PI - angle(THIGH, SHIN, reach);
  const thigh = -(Math.atan2(ahead, down) + angle(THIGH, reach, SHIN));
  joints[`thigh${side}`][0] = thigh;
  joints[`thigh${side}`][1] = turn;
  joints[`shin${side}`][0] = knee;
  joints[`foot${side}`][0] = -(thigh + knee) + toe;
}

/** A man in flight: he runs, looks back once, and does not stop. */
export function runner(s) {
  const pose = createPose();
  const j = pose.joints;
  const phase = s * 9.2;
  for (const [side, sign] of [
    ["L", 1],
    ["R", -1],
  ]) {
    const swing = sign * Math.sin(phase);
    j[`thigh${side}`][0] = -0.15 - 0.75 * swing;
    j[`shin${side}`][0] = 0.35 + 0.85 * Math.max(0, sign * Math.cos(phase));
    j[`upperArm${side}`][0] = 0.75 * swing;
    j[`forearm${side}`][0] = -1.45;
  }
  j.hips[0] = 0.16;
  j.head[1] = 0.7 * pulse(s, 1.2, 0.3, 0.6);
  return {
    pose,
    torn: false,
    position: [-7 - 0.1 * s, 0.05 * Math.abs(Math.sin(phase)), 9.5 - 5.2 * s],
    yaw: Math.PI,
  };
}

export const LIMP = { period: 1.45, stride: 0.98 };
const PLANT = 0.62; // Share of the cycle carried by the good leg.

// Ground covered within one cycle: the body falls forward over the good leg,
// then stalls while the other one is hauled along.
const covered = (p) =>
  p < PLANT ? 0.74 * (p / PLANT) ** 1.5 : 0.74 + 0.26 * smooth(PLANT, 1, p);
const travel = (cycle) =>
  LIMP.stride * (Math.floor(cycle) + covered(cycle - Math.floor(cycle)));

/**
 * s: seconds since he came into sight; halt: when he stops; stare: when he
 * looks up. One foot is planted and never slides; the other never leaves the
 * ground. The upper body is late on the legs, and nothing in it is held.
 */
export function limper(s, { halt, stare }) {
  const pose = createPose();
  const j = pose.joints;
  // He does not brake, he runs down.
  const over = Math.max(0, s - halt + 0.4);
  const cycle = (s - over + 0.4 * (1 - Math.exp(-over / 0.4))) / LIMP.period;
  const k = Math.floor(cycle);
  const p = cycle - k;
  const still = smooth(halt, halt + 0.5, s);
  const at = travel(cycle);
  // Good leg: planted half a stride ahead, then a short, hurried step.
  const from = LIMP.stride * k + 0.36;
  const step = smooth(PLANT, 0.97, p);
  const good = from + LIMP.stride * step - at;
  // Bad leg: left behind, then pulled up level, scraping.
  const drag = smoother(0.22, PLANT + 0.08, p);
  const bad = LIMP.stride * (k - 0.62 + drag) + 0.5 - at;
  const fall = Math.sin(Math.PI * Math.min(1, p / PLANT)); // Over the good leg.
  const sink = smooth(PLANT - 0.06, PLANT + 0.1, p) * (1 - smooth(0.88, 1, p));
  const drop = 0.035 + 0.035 * sink * (1 - still) + 0.02 * still;
  leg(j, "L", {
    ahead: good,
    up: 0.09 * Math.sin(Math.PI * step),
    drop,
    toe: -0.25 * Math.sin(Math.PI * step),
  });
  leg(j, "R", {
    ahead: Math.max(-0.42, bad),
    drop,
    toe: 0.42 * (1 - 0.5 * drag),
    turn: -0.75,
  });
  // The weight drops on the bad side; the chest follows a beat later.
  const late = Math.sin((p - 0.16) * Math.PI * 2);
  const later = Math.sin((p - 0.34) * Math.PI * 2);
  const sway = 1 - still;
  j.hips[1] = 0.16 * late * sway;
  j.hips[2] = 0.05 + (0.13 * sink - 0.05 * fall) * sway;
  j.spine[0] = 0.2 + 0.09 * sink * sway;
  j.spine[1] = -0.2 * late * sway;
  j.spine[2] = -0.16 - 0.14 * later * sway;
  j.chest[0] = 0.15 + 0.08 * later * sway;
  j.chest[1] = 0.14 - 0.12 * later * sway;
  j.clavicleR[2] = 0.18;
  // Arms are dead weight: one swings from the shoulder, one is curled, broken.
  j.upperArmL[0] = -0.3 - 0.34 * later * sway + 0.05 * noise(s * 1.3, 81);
  j.upperArmL[2] = 0.12 + 0.1 * late * sway;
  j.forearmL[0] = -0.16 - 0.16 * Math.max(0, late) * sway;
  j.handL[0] = 0.35;
  j.upperArmR[0] = -0.12 + 0.14 * late * sway;
  j.upperArmR[2] = -0.22;
  j.forearmR[0] = -1.12 + 0.12 * later * sway;
  j.handR[0] = 1.05;
  // A spasm now and then, too quick to be a gesture.
  const jerk = [1.9, 3.55, halt + 0.8, stare + 0.95].reduce(
    (sum, t, i) => sum + (i % 2 ? -1 : 1) * pulse(s, t, 0.05, 0.16),
    0,
  );
  j.head[2] = 0.42 + 0.2 * later * sway + 0.34 * jerk;
  j.chest[1] += 0.16 * jerk;
  j.forearmR[0] -= 0.4 * Math.abs(jerk);
  // The head hangs; then it comes up in two notches, and stays.
  const up =
    0.45 * smoother(stare, stare + 0.12, s) +
    0.55 * smoother(stare + 0.42, stare + 0.56, s);
  j.spine[0] -= 0.12 * up;
  j.chest[0] -= 0.12 * up;
  j.neck[0] = mix(0.42 + 0.08 * later * sway, -0.5, up);
  j.head[0] = mix(0.34, -0.55, up);
  j.chest[1] -= 0.3 * up;
  j.neck[1] = -0.55 * up;
  j.head[1] = mix(-0.15, -0.7, up);
  j.head[2] = mix(j.head[2], 0.3 + 0.12 * jerk, up);
  return { pose, torn: true, travelled: at, drop };
}
