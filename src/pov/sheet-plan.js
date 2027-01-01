import { STAT_IDS } from "../rpg/character.js";

// The character sheet in numbers: shared by the drawing and by his eyes.
export const W = 1024;
export const H = 1210;
const WIDTH = 0.33;
export const SHEET = { width: WIDTH, height: (WIDTH * H) / W };
export const FIRST = 372;
export const ROW = 84;
/** Height of a row above the middle of the pane, in metres. */
export const rowHeight = (id) =>
  ((H / 2 - (FIRST - 18 + ROW * STAT_IDS.indexOf(id))) / H) * SHEET.height;
