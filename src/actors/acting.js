import { createPose } from "../animations/humanoid.js";
import {
  clamp,
  mix,
  noise,
  pulse,
  smooth,
  smoother,
} from "../animations/curves.js";
import { createRoute, flow, footprints, gaitAt } from "./route.js";

// How people move once their feet are taken care of. Pure functions of time.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Turn the head, then the chest, then the eyes, towards a point. */
export function lookAt(pose, { eye, yaw, target, weight = 1, chest = 0.22 }) {
  if (!target || weight <= 0) return;
  const j = pose.joints;
  const [dx, dy, dz] = target.map((v, i) => v - eye[i]);
  const side = clamp(wrap(Math.atan2(dx, dz) - yaw), -1.75, 1.75) * weight;
  // However far he leans forward, the face comes back up to its target.
  const lean = j.hips[0] + j.spine[0] + j.chest[0];
  const up =
    clamp(Math.atan2(dy, Math.hypot(dx, dz)) + lean, -0.9, 1.35) * weight;
  j.chest[1] += chest * side;
  j.neck[1] += 0.3 * side;
  j.head[1] += 0.38 * side;
  j.neck[0] -= 0.42 * up;
  j.head[0] -= 0.52 * up;
  pose.gaze.yaw += clamp((1 - chest - 0.68) * side, -0.4, 0.4);
  pose.gaze.pitch += 0.06 * up;
}

function arms(j, side, swing, elbow, out = 0.06) {
  const sign = side === "L" ? 1 : -1;
  j[`upperArm${side}`][0] += swing;
  j[`upperArm${side}`][2] += sign * out;
  j[`forearm${side}`][0] += elbow;
}

/** Someone alive: `fear` 0–1, `speed` in m/s. */
export function living(t, { phase, speed, fear, seed }) {
  const pose = createPose();
  const j = pose.joints;
  const run = smooth(1.2, 2.6, speed);
  const walk = smooth(0.1, 0.7, speed);
  const beat = Math.PI * phase;
  const s = Math.sin(beat - Math.PI / 2) * walk;
  const breath = Math.sin(t * mix(2.2, 9.5, fear) + seed);
  j.hips[0] = 0.05 * walk + 0.12 * run;
  j.hips[1] = -0.1 * s;
  j.spine[0] = 0.03 + 0.05 * run + 0.012 * breath;
  j.chest[0] = 0.02 + 0.045 * (0.4 + fear) * breath;
  j.chest[1] = 0.18 * s;
  j.clavicleL[2] = 0.05 * fear + 0.05 * fear * breath;
  j.clavicleR[2] = -j.clavicleL[2];
  for (const side of ["L", "R"]) {
    const sign = side === "L" ? 1 : -1;
    arms(
      j,
      side,
      sign * s * mix(0.38, 0.75, run) + 0.05 * noise(t * 0.7, seed + sign),
      -mix(0.22, 1.35, run) -
        0.16 * fear * (0.6 + 0.4 * noise(t * 1.1, seed + 3 * sign)),
      0.1,
    );
  }
  // Nobody stands like a statue: weight shifts from one hip to the other.
  const rest = 1 - walk;
  j.hips[2] += 0.035 * rest * noise(t * 0.55, seed + 9);
  j.spine[2] -= 0.045 * rest * noise(t * 0.55, seed + 9);
  j.head[2] += 0.05 * noise(t * 0.8, seed + 5);
  j.neck[0] += 0.04 * noise(t * 1.3, seed + 6);
  const f = pose.face;
  f.browInnerUp = 0.75 * fear + 0.15 * noise(t, seed);
  f.eyeWideLeft = f.eyeWideRight = 0.55 * fear;
  f.mouthFrownLeft = f.mouthFrownRight = 0.35 * fear;
  f.jawOpen = 0.12 * fear * (0.5 + 0.5 * breath);
  for (let k = 0; k < 40; k++) {
    const at = 2.7 * k + 1.1 * noise(k, seed);
    const blink = pulse(t, at, 0.06, 0.12);
    if (blink) f.eyeBlinkLeft = f.eyeBlinkRight = blink;
  }
  return pose;
}

/**
 * Someone who is not, any more. `hunt` 0–1: drifting, then after somebody.
 * `lame`: the bad side (+1 left), `hang`: how the head falls.
 */
export function infected(
  t,
  { phase, hunt, seed, lame = 1, hang = 1, speed = 1 },
) {
  const pose = createPose();
  const j = pose.joints;
  const move = smooth(0.03, 0.3, speed);
  const beat = Math.PI * phase;
  const s = Math.sin(beat - Math.PI / 2) * move;
  const late = Math.sin(beat - Math.PI / 2 - 0.9) * move;
  // The weight falls on the bad side, and the chest follows a beat later.
  const sink = Math.max(0, lame * s);
  // Thrown forward by each step, the trunk is always late on the legs.
  const thrown = Math.sin(2 * beat - 1.1) * move;
  j.hips[1] = -0.2 * s;
  j.hips[2] = lame * (-0.06 - 0.17 * sink);
  j.hips[0] = 0.08 + 0.12 * hunt;
  j.spine[0] = 0.16 + 0.12 * hunt + 0.13 * sink + 0.05 * thrown;
  j.spine[2] = lame * (0.12 + 0.12 * late * lame) + 0.05 * noise(t * 0.9, seed);
  j.chest[0] = 0.1 + 0.05 * Math.sin(t * 3.1 + seed) + 0.05 * thrown;
  j.chest[1] = 0.24 * late + 0.12 * noise(t * 0.6, seed + 1);
  // One shoulder lower than the other.
  j[lame > 0 ? "clavicleL" : "clavicleR"][2] = -0.2 * lame;
  // Tics: too quick to be a gesture.
  let tic = 0;
  for (let k = 0; k < 44; k++) {
    const at = 1.9 * k + 1.3 * noise(k, seed + 20);
    tic += (k % 2 ? -1 : 1) * pulse(t, at, 0.05, 0.17);
  }
  const good = lame > 0 ? "R" : "L";
  const bad = lame > 0 ? "L" : "R";
  const reach = smoother(0.15, 0.9, hunt);
  const out = (side) => (side === "L" ? 1 : -1);
  // Drifting: one arm dead, one curled. Hunting: both come up, never level.
  arms(
    j,
    good,
    mix(
      -0.1 + 0.42 * late,
      -1.32 + 0.12 * noise(t * 2.1, seed + 4) + 0.12 * thrown,
      reach,
    ),
    mix(-0.25, -0.42 + 0.25 * noise(t * 1.7, seed + 5), reach),
    mix(0.1, 0.12, reach),
  );
  arms(
    j,
    bad,
    mix(
      -0.28 - 0.22 * late,
      -0.82 + 0.16 * noise(t * 1.6, seed + 6) + 0.2 * late,
      reach,
    ),
    mix(-0.95, -0.85 + 0.2 * noise(t * 2.3, seed + 7), reach),
    mix(0.2, 0.26, reach),
  );
  j[`forearm${bad}`][0] -= 0.35 * Math.abs(tic);
  j[`hand${good}`][0] = mix(0.35, -0.35, reach);
  j[`hand${bad}`][0] = mix(0.9, 0.5, reach);
  j[`upperArm${bad}`][1] = 0.2 * out(bad);
  const fall = 1 - smoother(0.2, 0.75, hunt);
  j.neck[0] = 0.32 * hang * fall - 0.18 * reach + 0.06 * late - 0.09 * thrown;
  j.head[0] = 0.22 * hang * fall - 0.1 * reach;
  j.head[2] = lame * (0.3 * hang) + 0.14 * late + 0.34 * tic;
  j.head[1] = 0.1 * noise(t * 0.8, seed + 8) + 0.2 * tic;
  j.chest[1] += 0.12 * tic;
  const f = pose.face;
  f.jawOpen = clamp(
    0.22 +
      0.16 * noise(t * 1.2, seed + 9) +
      0.42 * hunt * (0.6 + 0.4 * noise(t * 2.6, seed + 10)),
    0,
    1,
  );
  f.browDownLeft = 0.5 * hunt;
  f.browDownRight = 0.35 * hunt;
  f.mouthFrownLeft = 0.6;
  f.mouthFrownRight = 0.25;
  f.eyeBlinkLeft = 0.12;
  f.eyeBlinkRight = 0.04;
  return pose;
}

/**
 * An actor walks a route: `pace` is [[time, metres], …]. `play(t, walk)` returns
 * his pose; `walk` has phase, speed, position, yaw. Everything is absolute.
 * `lame` (+1: left leg), `lurch` 0–1 and `sway` (metres): he goes by fits and
 * starts, thrown forward by the good leg and held back by the other.
 * `stair`: his step on stairs, in metres (one tread is 0.28). `plunge` 0–1: he
 * does not ease himself down, he drops from one tread to the next.
 */
export function createActor({
  points,
  near = 0,
  pace,
  step = 0.62,
  stair = step,
  plunge = 0,
  width = 0.09,
  splay = 0.12,
  lift = 0.07,
  crouch = 0.03,
  lame = 0,
  lurch = 0,
  sway = 0,
  facing,
  play,
}) {
  const route = createRoute(points, { near });
  const total = pace.at(-1)[1];
  // `pace` may be written in shares of the way: the last one is the whole.
  const steady = flow(pace.map(([t, d]) => [t, (d / total) * route.length]));
  const prints = footprints(route, { step, stair, width, splay });
  const walked = (t) => {
    const d = steady(t);
    if (!lurch) return d;
    const beat = Math.PI * gaitAt(route, prints, d).phase;
    // Never backwards: the two swings together stay below the pace itself.
    const uneven = -0.55 * lame * Math.sin(beat) - 0.22 * Math.sin(2 * beat);
    return (
      d +
      ((lurch * step) / Math.PI) *
        uneven *
        smooth(0, 0.3, d) *
        smooth(0, 0.3, route.length - d)
    );
  };
  return {
    route,
    walked,
    at(t) {
      const d = walked(t);
      const speed = (walked(t + 0.06) - walked(t - 0.06)) / 0.12;
      const here = route.at(d);
      const settle = 1 - smooth(0.05, 0.35, Math.abs(speed));
      const { phase, feet } = gaitAt(route, prints, d, { lift, settle, lame });
      const wanted = facing?.(t, here);
      const yaw = wanted ?? here.yaw;
      const stairs = Math.abs(route.at(d + 0.25).y - route.at(d - 0.25).y);
      const bob = 0.018 * Math.cos(2 * Math.PI * phase) * (1 - settle);
      // Held up by the foot behind, then all of him on the one in front.
      const k = Math.floor(phase);
      const [a, b] = [prints[k], prints[Math.min(k + 1, prints.length - 1)]];
      const fall = plunge * Math.max(0, a.y - b.y) * (1 - settle);
      const late = fall * (phase - k - smoother(0.3, 0.85, phase - k));
      // The weight goes over the foot that carries it.
      const over = -sway * Math.cos(Math.PI * phase) * (1 - 0.6 * settle);
      const walk = {
        phase,
        speed,
        settle,
        x: here.x + over * Math.cos(yaw),
        y: here.y + late,
        z: here.z - over * Math.sin(yaw),
        yaw,
      };
      const acted = play(t, walk);
      return {
        position: [
          walk.x,
          here.y + late - crouch - 0.22 * stairs - bob,
          walk.z,
        ],
        yaw,
        feet,
        grip: 1,
        ...acted,
      };
    },
  };
}

/** Weighted mean of states of the same shape; angles near the first one. */
function blend(states, weights, key = "") {
  const [one] = states;
  if (typeof one === "number") {
    const turn = /yaw/i.test(key) ? wrap : (d) => d;
    return states.reduce((sum, v, i) => sum + weights[i] * turn(v - one), one);
  }
  if (Array.isArray(one))
    return one.map((_, i) =>
      states.every((s) => s.length === one.length)
        ? blend(
            states.map((s) => s[i]),
            weights,
          )
        : one[i],
    );
  if (one && typeof one === "object")
    return Object.fromEntries(
      Object.keys(one).map((k) => [
        k,
        states.every((s) => s[k] !== undefined)
          ? blend(
              states.map((s) => s[k]),
              weights,
              k,
            )
          : one[k],
      ]),
    );
  return one;
}

/**
 * A body has weight: a jolt takes a few images, never a single one. Still a
 * pure function of time, `width` seconds on each side.
 */
export const weighty =
  (at, width = 0.07) =>
  (t) =>
    blend(
      [0, -0.5, 0.5, -1, 1].map((k) => at(t + k * width)),
      [0.3, 0.23, 0.23, 0.12, 0.12],
    );
