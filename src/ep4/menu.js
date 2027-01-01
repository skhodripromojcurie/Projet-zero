import { clamp, pulse, smooth, smoother } from "../animations/curves.js";
import {
  ADAM,
  ADAM_LEVEL_2,
  CHOICES,
  STAT_IDS,
  spend,
} from "../rpg/character.js";
import { CUES } from "./cues.js";

// What the sheet shows, moment by moment. He chooses by looking and wanting:
// no cursor, no finger.
const SPENT = [CUES.first, CUES.second, CUES.third];
const SELECTED = [
  [CUES.strength, "strength"],
  [CUES.agility, "agility"],
  [CUES.perception, "perception"],
  [CUES.third - 0.75, "agility"],
  [CUES.ask - 0.1, null],
];
export const MENU = { open: CUES.menu, close: CUES.confirm + 0.55 };

/** His sheet at t: what is spent is spent. */
export function sheetAt(t) {
  let sheet = { ...ADAM_LEVEL_2, stats: { ...ADAM_LEVEL_2.stats } };
  SPENT.forEach((at, i) => {
    if (t >= at) sheet = spend(sheet, CHOICES[i]);
  });
  // The six « +1 » are counted one by one in front of him.
  STAT_IDS.forEach((id, i) => {
    if (t < CUES.gains + 0.22 * i) sheet.stats[id] = ADAM.stats[id];
  });
  return sheet;
}

/** Everything the pane needs at t, or null when it is closed. */
export function menuAt(t) {
  const { open, close } = MENU;
  if (t < open || t > close) return null;
  const last = SELECTED.findLast(([at]) => t >= at);
  const selected = last?.[1] ?? null;
  const spent = {};
  SPENT.forEach((at, i) => {
    if (t >= at) spent[CHOICES[i]] = (spent[CHOICES[i]] ?? 0) + 1;
  });
  const flicker =
    t < open + 0.3 ? 0.72 + 0.28 * Math.sign(Math.sin(t * 85)) : 1;
  return {
    sheet: sheetAt(t),
    gains: STAT_IDS.map(
      (_, i) =>
        smooth(CUES.gains + 0.22 * i, CUES.gains + 0.22 * i + 0.15, t) *
        (1 - smooth(19.6, 20.5, t)),
    ),
    selected,
    spent,
    told: last ? smooth(last[0] + 0.08, last[0] + 0.35, t) : 0,
    ask: smooth(CUES.ask, CUES.ask + 0.25, t),
    choice: smoother(CUES.confirm - 0.65, CUES.confirm - 0.15, t),
    opacity:
      smoother(open, open + 0.4, t) *
      (1 - smoother(CUES.confirm + 0.12, close, t)) *
      flicker,
    glow: clamp(
      0.8 * pulse(t, open + 0.1, 0.12, 0.6) +
        SPENT.reduce((sum, at) => sum + 0.3 * pulse(t, at, 0.05, 0.4), 0) +
        0.6 * pulse(t, CUES.confirm, 0.07, 0.4),
      0,
      1,
    ),
  };
}
