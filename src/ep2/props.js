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
import { chainLine } from "../environments/chain.js";
import { LINKS } from "../environments/hallway.js";
import { CHAIN, onLeaf, PLATE, roundLeaf, SLIDE, TAUT } from "./set.js";

// Doors, chain and trolley: absolute functions of time, like everything else.

/** Adam's door: sprung by the neighbour, stopped by the chain, then opened. */
export function doorAt(t) {
  const { burst, snap } = CUES;
  if (t < burst) return 0;
  if (t < snap) return TAUT * ((t - burst) / (snap - burst)) ** 1.6;
  const u = t - snap;
  // The leaf bounces against the chain, then is leaned upon.
  const bounce = 0.085 * Math.exp(-u * 5.5) * Math.abs(Math.sin(u * 15));
  const lean = 0.0022 * (0.5 + 0.5 * noise(t * 1.9, 4));
  const held = TAUT - bounce - lean * smooth(1.8, 2.6, t);
  // Nobody pushes any more: it swings back a little, and settles.
  const gone = t - CUES.leaves - 0.1;
  const left =
    0.2 + 0.03 * Math.exp(-Math.max(0, gone) * 2.2) * Math.cos(gone * 6) - 0.03;
  const alone = mix(held, left, smooth(0, 0.7, gone));
  // Adam pushes it to: the chain can only be freed with the door closed.
  const eased = mix(alone, 0.022, smoother(CUES.slack, CUES.slack + 0.8, t));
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
  0.12 * smoother(CUES.unhook, CUES.free - 0.1, t);

/** World position of the free end of the chain. */
export function chainAt(t) {
  const [x, y, z] = SLIDE;
  const hook = onLeaf(doorAt(Math.min(t, CUES.handle)), [
    x + slideAt(t),
    y,
    z - 0.035 * smooth(CUES.free - 0.15, CUES.free + 0.1, t),
  ]);
  const drop = CUES.free + 0.15;
  if (t < drop) return hook;
  // Let go, it swings down below its plate and dies out.
  const u = t - drop;
  const fall = smooth(0, 0.24, u);
  const swing = 0.55 * Math.exp(-u * 1.5) * Math.cos(u * 6.2 - 0.6) * fall;
  // Along the frame and towards the room, never back into the leaf.
  const hung = [
    PLATE[0] + 0.05 * Math.sin(swing),
    PLATE[1] - (CHAIN - 0.004) * Math.cos(0.4 * swing),
    PLATE[2] - 0.012 - 0.06 * Math.abs(Math.sin(swing)),
  ];
  return hook.map((v, i) => mix(v, hung[i], fall));
}
/** Every link, from the free end to the plate, round the edge of the door. */
export function chainLineAt(t) {
  const [head, corner, plate] = roundLeaf(doorAt(t), chainAt(t));
  const drop = CUES.free + 0.15;
  // Door nearly shut, its edge is out of the way: the chain hangs freely.
  const loose = Math.max(
    smooth(0.09, 0.04, doorAt(t)),
    smooth(drop, drop + 0.2, t),
  );
  const bend = corner.map((v, i) =>
    mix(v, (head[i] + plate[i]) / 2, i === 1 ? 1 : loose),
  );
  return chainLine([head, bend, plate], CHAIN, LINKS);
}

/** Rattle of the links: at the snap, then whenever something moves the door. */
export const rattleAt = (t) =>
  pulse(t, CUES.snap, 0.02, 1.1) +
  0.25 * pulse(t, 6.2, 0.05, 0.4) +
  0.3 * pulse(t, CUES.leaves + 0.3, 0.1, 0.9) +
  0.25 * pulse(t, CUES.unhook - 0.3, 0.05, 0.4) +
  0.45 * pulse(t, CUES.free + 0.4, 0.05, 1);

/** The neighbour left his own door wide open. */
export const neighbourDoorAt = (t) =>
  1.25 * (1 - smoother(CUES.shut, CUES.shut + 0.5, t));

/* ---- The trolley ------------------------------------------------------- */
export const CART = { x: 2.02, z: 7.86, handle: -0.46 };
const { shove, hit, topple } = CUES;
// Where the front of the basket meets a stomach: x and height on the trolley.
const BUMPER = [0.44, 0.82];
const nose = (t) =>
  track(
    [
      [shove + 0.42, 0],
      // Front wheels over the edge, then all four on the slope.
      [hit, -0.24],
      [topple, -0.44],
      [topple + 0.35, -0.62],
      [topple + 0.85, -0.25],
      [topple + 1.3, 0],
    ],
    t,
  );
const roll = flow([
  // Drawn back, then thrown.
  [shove - 0.4, CART.x],
  [shove, CART.x - 0.12],
  [shove + 0.4, 2.13],
  [hit, 2.4],
  [topple, 2.8],
  [topple + 0.25, 3.2],
  [topple + 0.75, 4.55],
  [topple + 1.25, 5.18],
]);
export function cartAt(t) {
  const x = roll(t);
  const slide = smooth(topple, topple + 0.7, t);
  // It noses over the first step with him against it, slips by on the side of
  // the rail, goes down alone and ends up on its side.
  const y = track(
    [
      [shove + 0.45, 0],
      [hit, -0.086],
      [topple, -0.24],
      [topple + 0.3, -0.42],
      [topple + 0.8, -1.2],
      [topple + 1.0, -1.13],
      [topple + 1.35, -1.13],
    ],
    t,
  );
  const rattled =
    0.012 *
    smooth(hit, hit + 0.1, t) *
    (1 - smooth(topple + 0.9, topple + 1.3, t));
  return {
    position: [
      x,
      y + rattled * Math.abs(Math.sin((t - hit) * 21)),
      CART.z +
        track(
          [
            [topple - 0.12, 0],
            [topple + 0.16, 0.36],
            [topple + 0.5, 0.38],
          ],
          t,
        ) +
        0.01 * noise(t * 9, 1) * smooth(shove, hit, t) * (1 - slide),
    ],
    pitch: nose(t),
    roll: track(
      [
        // Upright as far as the half-landing, then over, in two bounces.
        [topple + 0.3, 0],
        [topple + 0.55, 0.16],
        [topple + 0.85, 1.1],
        [topple + 1.1, 1.72],
        [topple + 1.25, 1.5],
        [topple + 1.45, 1.57],
      ],
      t,
    ),
    yaw: track(
      [
        [topple - 0.15, 0],
        [topple + 0.1, -0.24],
        [topple + 0.35, 0],
        [topple + 0.6, 0],
        [topple + 1.3, 0.5],
      ],
      t,
    ),
    spin: -(clamp(x, 0, 9) - CART.x) / 0.06 - 9 * smooth(hit, hit + 3.5, t),
  };
}
/** A point of the trolley, in the world, while it is on its wheels. */
export function onCart(t, [x, y, z]) {
  const { position, pitch, yaw } = cartAt(t);
  const along = x * Math.cos(pitch) - y * Math.sin(pitch);
  return [
    position[0] + along * Math.cos(yaw) + z * Math.sin(yaw),
    position[1] + x * Math.sin(pitch) + y * Math.cos(pitch),
    position[2] - along * Math.sin(yaw) + z * Math.cos(yaw),
  ];
}
/** Front of the basket. */
export const bumperAt = (t) => onCart(t, [...BUMPER, 0]);
/** Middle of its handle while he holds it. */
export const gripAt = (t) => onCart(t, [CART.handle, 1, 0]);
/** What was left in it slides, jumps, and falls against the lower side. */
export function parcelAt(t) {
  const forward =
    smooth(hit - 0.15, hit + 0.12, t) + 0.55 * smooth(topple, topple + 0.3, t);
  const over = smooth(topple + 0.6, topple + 0.95, t);
  const hop =
    0.1 * pulse(t, hit + 0.02, 0.07, 0.16) +
    0.13 * pulse(t, topple + 0.25, 0.09, 0.2) +
    0.1 * pulse(t, topple + 0.75, 0.08, 0.2);
  return {
    position: [0.24 * forward, hop, 0.1 * over],
    turn: 0.5 * forward + 0.8 * over,
  };
}
