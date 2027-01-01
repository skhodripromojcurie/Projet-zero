// A residential street, Building B and flat 24, as numbers only. The street
// runs along z; he walks towards -z. The road is level 0.
export const ROAD = { left: -7.4, right: -0.4 };
export const KERB = 0.1; // How high the pavements stand.
export const PAVEMENT = { left: -10, right: 2.1 };
export const SIDE_STREET = { from: -25.2, to: -31.5 }; // On the right only.
export const END = -64;
/** Building B: its front, its door, the hall and the flight behind it. */
export const HOUSE = {
  front: -10,
  from: -23.4,
  to: -38.5,
  door: { z: -27.2, half: 0.55, height: 2.25 },
  hall: { left: -28.1, right: -26.1, height: 2.9, level: 0.16 },
  stairs: { foot: -12.5, tread: 0.26, rise: 0.17, count: 14 },
};
const { stairs, hall } = HOUSE;
export const UPPER = hall.level + stairs.count * stairs.rise; // 2.54
export const TOP = stairs.foot - stairs.count * stairs.tread;
export const LANDING_END = TOP - 1.75;
/** Flat 24: a door on the landing, one room, a large window on the street. */
export const FLAT = {
  level: UPPER,
  height: 2.5,
  near: -28.24, // The wall of the landing, seen from inside.
  far: -33.6,
  back: -17.9,
  front: -10.16,
  door: { x: -17.0, half: 0.44, height: 2.04 },
  window: { from: -29.3, to: -32.1, low: 0.12, high: 2.15 },
};
/** Height under his feet inside, in metres from the road. */
export function stepsAt(x) {
  const run = (stairs.foot - x) / stairs.tread;
  const k = Math.min(stairs.count, Math.max(0, run + 0.5));
  return hall.level + k * stairs.rise;
}
/** Cars along the left kerb: [z, colour, turn]. */
export const PARKED = { x: -6.45, near: -13.9, van: -21.2 };
