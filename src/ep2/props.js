import {
  clamp,
  mix,
  noise,
  pulse,
  smooth,
  smoother,
  track,
} from "../animations/curves.js";
import { flow } from "../actors/route.js";
import { CUES } from "./cues.js";
import { onLeaf, PLATE, SLIDE, TAUT } from "./set.js";

// Doors, chain and trolley: absolute functions of time, like everything else.

/** Adam's door: sprung by the neighbour, stopped by the chain, then opened. */
export function doorAt(t) {
  const { burst, snap } = CUES;
  if (t < burst) return 0;
  if (t < snap) return TAUT * ((t - burst) / (snap - burst)) ** 1.6;
  const u = t - snap;
  // The leaf bounces against the chain, then is leaned upon.
  const bounce = 0.085 * Math.exp(-u * 5.5) * Math.abs(Math.sin(u * 15));
  const lean =
    0.012 * (0.5 + 0.5 * noise(t * 1.9, 4)) * (1 - smooth(21.8, 22.4, t));
  const held = TAUT - bounce - lean * smooth(1.8, 2.6, t);
  const eased = mix(held, 0.1, smoother(CUES.slack, CUES.slack + 0.9, t));
  return mix(eased, 1.52, smoother(CUES.open, CUES.open + 1.9, t));
}

export function latchAt(t) {
  const { burst, handle } = CUES;
  return (
    0.76 * (1 - smooth(burst + 0.25, burst + 0.6, t)) +
    0.55 *
      smooth(handle + 0.18, handle + 0.42, t) *
      (1 - smooth(handle + 0.9, handle + 1.3, t))
  );
}

/** Along the slide: 0 at the leaf's edge, -0.12 where it comes out. */
export const slideAt = (t) =>
  -0.1 * (1 - smooth(CUES.burst, CUES.snap, t)) -
  0.12 * smoother(CUES.unhook - 0.1, CUES.unhook + 0.45, t);

/** World position of the free end of the chain. */
export function chainAt(t) {
  const [x, y, z] = SLIDE;
  const hook = onLeaf(doorAt(Math.min(t, CUES.handle)), [
    x + slideAt(t),
    y,
    z - 0.035 * smooth(CUES.unhook + 0.4, CUES.unhook + 0.6, t),
  ]);
  const drop = CUES.unhook + 0.68;
  if (t < drop) return hook;
  // Let go, it swings down below its plate and dies out.
  const u = t - drop;
  const fall = smooth(0, 0.24, u);
  const swing = 0.55 * Math.exp(-u * 1.5) * Math.cos(u * 6.2 - 0.6) * fall;
  const hung = [
    PLATE[0] - 0.02 - 0.24 * Math.sin(swing) * 0.6,
    PLATE[1] - 0.265 * Math.cos(swing),
    PLATE[2] - 0.02 - 0.03 * fall,
  ];
  return hook.map((v, i) => mix(v, hung[i], fall));
}

/** Rattle of the links: at the snap, then whenever something moves the door. */
export const rattleAt = (t) =>
  pulse(t, CUES.snap, 0.02, 1.1) +
  0.25 * pulse(t, 6.2, 0.05, 0.4) +
  0.4 * pulse(t, CUES.unhook + 0.7, 0.05, 0.8);

/** The neighbour left his own door wide open. */
export const neighbourDoorAt = (t) =>
  1.25 * (1 - smoother(CUES.shut, CUES.shut + 0.75, t));

/* ---- The trolley ------------------------------------------------------- */
export const CART = { x: 2.02, z: 7.86, handle: -0.46 };
const { shove, hit } = CUES;
const roll = {
  x: flow([
    [shove - 0.35, CART.x],
    [shove, CART.x - 0.05],
    [shove + 0.5, 2.35],
    [hit, 2.72],
    [hit + 0.5, 3.45],
    [hit + 1.15, 4.65],
    [hit + 1.75, 5.18],
  ]),
};
export function cartAt(t) {
  const x = roll.x(t);
  const over = smooth(shove + 0.35, hit, t);
  const slide = smooth(hit, hit + 1.2, t);
  // It noses over the first step, is thrown on its side, goes down like that.
  const y = track(
    [
      [shove + 0.38, 0],
      [hit, -0.12],
      [hit + 0.5, -0.5],
      [hit + 1.2, -1.2],
      [hit + 1.45, -1.13],
      [hit + 1.75, -1.13],
    ],
    t,
  );
  const jolt = Math.exp(-Math.max(0, t - hit - 1.2) * 4) * slide;
  return {
    position: [
      x,
      y + 0.05 * slide * Math.abs(Math.sin((t - hit) * 9)) * jolt,
      CART.z +
        0.38 * smooth(hit - 0.02, hit + 0.4, t) +
        0.012 * noise(t * 9, 1) * over,
    ],
    pitch: track(
      [
        [shove + 0.4, 0],
        [hit, -0.34],
        [hit + 0.5, -0.62],
        [hit + 1.2, -0.25],
        [hit + 1.6, 0],
      ],
      t,
    ),
    roll: track(
      [
        [hit - 0.05, 0],
        [hit + 0.5, 0.95],
        [hit + 1.2, 1.75],
        [hit + 1.45, 1.5],
        [hit + 1.75, 1.57],
      ],
      t,
    ),
    yaw: track(
      [
        [hit - 0.03, 0],
        [hit + 0.25, -0.4],
        [hit + 1.6, 0.5],
      ],
      t,
    ),
    spin: -(clamp(x, 0, 9) - CART.x) / 0.06 - 9 * smooth(hit, hit + 3.5, t),
  };
}
/** Middle of its handle while he holds it. */
export function gripAt(t) {
  const { position, pitch } = cartAt(t);
  return [
    position[0] + CART.handle * Math.cos(pitch) - 1.0 * Math.sin(pitch) * 0,
    position[1] + 1.0,
    position[2],
  ];
}
