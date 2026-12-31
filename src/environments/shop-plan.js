// The newsagent's across the street, as numbers: shared by the scenery, the
// actors and the tests. World x and z; heights from its own floor.
import { STREET } from "./stairs-plan.js";

export const SHOP = {
  floor: STREET.pavement,
  height: 2.7,
  front: -14.92,
  back: -19.6,
  left: -0.1, // On one's left when coming in.
  right: -4.9,
  door: { z: -1.05, half: 0.46, height: 2.1 },
  window: { from: -1.75, to: -4.7, low: 0.5, high: 2.35 },
  counter: { x: -17.1, from: -2.55, to: -4.55, height: 1.0, depth: 0.55 },
  inner: { z: -1.0, half: 0.44, height: 2.05 }, // Door to the storeroom.
};
export const STORE = {
  front: -19.72,
  back: -24.3,
  left: 0.55,
  right: -4.4,
  height: 2.55,
};
/** The loose shelving unit: stands along x, tips over its edge towards +z. */
export const RACK = {
  x: -21.75,
  z: -1.9, // The edge it turns on.
  length: 1.8,
  depth: 0.42,
  height: 2.0,
  tiers: [0.12, 0.66, 1.2, 1.74],
};
/** [tier, along the shelf, depth in it, [width, height, depth], kind] */
export const LOAD = [
  [0, -0.6, -0.21, [0.42, 0.3, 0.34], 0],
  [0, 0.1, -0.2, [0.5, 0.36, 0.36], 1],
  [0, 0.66, -0.22, [0.36, 0.26, 0.32], 0],
  [1, -0.52, -0.2, [0.48, 0.3, 0.34], 1],
  [1, 0.12, -0.21, [0.4, 0.26, 0.3], 0],
  [1, 0.62, -0.19, [0.34, 0.34, 0.34], 2],
  [2, -0.62, -0.2, [0.36, 0.28, 0.32], 2],
  [2, -0.1, -0.2, [0.44, 0.34, 0.34], 0],
  [2, 0.56, -0.21, [0.46, 0.24, 0.32], 1],
  [3, -0.45, -0.2, [0.4, 0.22, 0.32], 0],
  [3, 0.2, -0.2, [0.34, 0.2, 0.3], 1],
  [3, 0.68, -0.19, [0.32, 0.26, 0.3], 0],
];
/** Where the bar waits: low end on the floor, high end on the broken unit. */
export const BAR_HOME = {
  low: [-18.88, 0.02, -1.86],
  high: [-19.12, 0.77, -2.12],
};
