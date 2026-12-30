// Where things are on this landing, in metres: shared by everyone who touches
// them. Adam's door is hinged on his right and opens towards him.
import { CHAIN, FRONT_DOOR_Z } from "../environments/hallway.js";

export const DOOR_X = 0.98;
const HINGE_X = DOOR_X - 0.46;

/** A point of the leaf (metres from its hinge, height, depth) once it turned. */
export function onLeaf(angle, [x, y, z]) {
  return [
    HINGE_X + x * Math.cos(angle) + z * Math.sin(angle),
    y,
    FRONT_DOOR_Z - x * Math.sin(angle) + z * Math.cos(angle),
  ];
}
/** Head of the chain in its slide: 0 at the leaf's edge, -0.12 at the exit. */
export const SLIDE = [0.82, 1.36, -0.045];
export const PLATE = [DOOR_X + 0.475, 1.36, FRONT_DOOR_Z - 0.042];

/** How far the door opens before the chain stops it. */
export const TAUT = (() => {
  let low = 0;
  let high = 0.8;
  for (let i = 0; i < 40; i++) {
    const angle = (low + high) / 2;
    const [x, , z] = onLeaf(angle, SLIDE);
    if (Math.hypot(x - PLATE[0], z - PLATE[2]) < CHAIN) low = angle;
    else high = angle;
  }
  return low;
})();
