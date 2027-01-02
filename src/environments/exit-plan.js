// Behind the storeroom: a passage, the emergency exit, the yard and its lane.
// World x and z; heights from the floor of the shop.
import { STORE } from "./shop-plan.js";

export const SERVICE = { z: -1.6, half: 0.4, height: 2.04, x: STORE.back };
export const PASSAGE = {
  front: STORE.back - 0.1,
  back: -27.6,
  left: -0.35,
  right: -2.05,
  height: 2.35,
};
/** Opens outwards, hinged on his right as he leaves. */
export const EXIT = {
  x: PASSAGE.back - 0.06,
  z: -1.5,
  half: 0.45,
  height: 2.08,
  bar: 1.0,
};
export const YARD = {
  front: -27.76,
  back: -33.2,
  left: 3.2,
  right: -4.6,
  // The lane leaves by the far right corner, towards -z.
  lane: { from: -33.2, to: -30.2, end: -24 },
};
/** What fell on his legs. */
export const LOCKER = { at: [-26.72, 0.13, -0.82], size: [0.5, 0.9, 0.36] };
