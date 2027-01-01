// Where things are on this landing, in metres: shared by everyone who touches
// them. Adam's door is hinged on his right and opens towards him.
import { FRONT_DOOR_Z } from "../environments/hallway.js";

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
export const PLATE = [DOOR_X + 0.475, 1.36, FRONT_DOOR_Z - 0.074];
/** The corner of the leaf the chain bears on, a link's thickness away. */
export const CORNER = [0.93, 1.36, -0.016];

/** How far the door opens before the chain stops it. */
export const TAUT = 0.27;

const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
/** From the head of the chain to its plate, round the edge of the leaf. */
export const roundLeaf = (angle, head) => {
  const corner = onLeaf(angle, CORNER);
  // Shut, or nearly, there is no corner in the way.
  corner[2] = Math.min(corner[2], PLATE[2] + 0.004);
  return [head, corner, PLATE];
};
export const CHAIN = (() => {
  const [a, b, c] = roundLeaf(TAUT, onLeaf(TAUT, SLIDE));
  return apart(a, b) + apart(b, c);
})();
