import { clamp, pulse, smooth, smoother } from "../animations/curves.js";
import { gazeFrame } from "../pov/held.js";
import { menuHeight } from "../pov/book.js";
import { FIRST, H, ROW, SHEET } from "../pov/sheet-plan.js";
import { UPPER } from "../environments/residence-plan.js";
import { ITEMS } from "../rpg/items.js";
import { ADAM_AFTER_EPISODE_6, QUEST } from "../rpg/progress.js";
import { CUES as C } from "./cues.js";

// Everything he opens, by looking and wanting. The pane hangs in front of the
// sofa and never follows his eyes.
export const PANE = { yaw: 0.05, pitch: 0.0, reach: 0.68 };
const SEAT = [-12.1, UPPER + 1.26, -32.74];
export const paneAt = () => gazeFrame(PANE, SEAT).point([0, 0.055, PANE.reach]);

/** [from, page, line of the menu under his eyes at the end of it] */
const STAGES = [
  [
    C.menu,
    "menu",
    [
      [0, 0],
      [1.1, 0],
      [1.6, 1],
    ],
  ],
  [C.sheet, "sheet"],
  [
    27.3,
    "menu",
    [
      [0, 1],
      [0.75, 2],
    ],
  ],
  [C.skill, "skill"],
  [
    34.8,
    "menu",
    [
      [0, 2],
      [0.6, 3],
    ],
  ],
  [C.item, "item"],
  [
    39.8,
    "menu",
    [
      [0, 3],
      [0.55, 4],
    ],
  ],
  [C.quest, "quest"],
  [
    46.4,
    "menu",
    [
      [0, 4],
      [0.65, 5],
      [1.25, 6],
    ],
  ],
  [C.report, "report"],
  [C.shut, null],
];
export const openAt = (name) => STAGES.find(([, page]) => page === name)[0];
const height = (y) => ((H / 2 - y) / H) * SHEET.height;
const line = (v, side = 0) => ({
  yaw: PANE.yaw + side,
  pitch: PANE.pitch + 0.07 + 0.55 * Math.atan(v / PANE.reach),
});
const pointsRow = height(FIRST + 6 * ROW + 30);
/** Where his eyes rest, page after page. */
export const pageLook = [
  [C.menu - 0.1, 0.5, line(0.05)],
  [C.menu + 1.5, 0.4, line(menuHeight(1))],
  [C.sheet + 0.3, 0.6, line(height(FIRST + 1 * ROW))],
  [22.3, 0.6, line(height(FIRST + 4 * ROW))],
  [23.7, 0.5, line(pointsRow)],
  [26.7, 0.5, line(0.03)],
  [28.0, 0.4, line(menuHeight(2))],
  [C.skill + 0.3, 0.5, line(height(220))],
  [30.3, 0.6, line(height(640))],
  [31.4, 0.5, line(height(930))],
  [C.item - 1.15, 0.5, line(menuHeight(3))],
  [C.item + 0.3, 0.5, line(height(350))],
  [37.5, 0.5, line(height(960))],
  [39.9, 0.5, line(menuHeight(4))],
  [C.quest + 0.3, 0.5, line(height(350))],
  [42.6, 0.5, line(height(590))],
  [43.9, 0.5, line(height(760))],
  [45.1, 0.5, line(height(1000))],
  [46.6, 0.5, line(menuHeight(5))],
  [47.6, 0.4, line(menuHeight(6))],
  [C.report + 0.3, 0.6, line(height(260))],
  [C.alive, 0.5, line(height(600))],
  [C.ill, 0.5, line(height(800))],
  [C.dead, 0.5, line(height(1000))],
  [60.4, 0.9, line(height(900))],
];

export function pagesAt(t) {
  const i = STAGES.findLastIndex(([from]) => t >= from);
  const none = { sheet: null, book: null };
  if (i < 0) return none;
  const [from, page, moves] = STAGES[i];
  const before = STAGES[i - 1];
  if (!page) return closing(t, from, none);
  const until = STAGES[i + 1][0];
  const opened = i === 0;
  const flicker =
    opened && t < from + 0.3 ? 0.72 + 0.28 * Math.sign(Math.sin(t * 85)) : 1;
  const opacity =
    smoother(from, from + (opened ? 0.4 : 0.22), t) *
    (1 - (page === "report" ? 0 : smoother(until - 0.12, until, t))) *
    flicker;
  const glow = clamp(
    (opened ? 0.7 : 0.25) * pulse(t, from + 0.05, 0.08, 0.5),
    0,
    1,
  );
  return {
    ...none,
    ...content(t, page, from, moves),
    before: before?.[1],
    opacity,
    glow,
  };
}
function closing(t, from, none) {
  const opacity = 1 - smoother(from, from + 0.7, t);
  if (opacity <= 0) return none;
  return {
    ...none,
    ...content(t, "report", openAt("report")),
    opacity,
    glow: 0,
  };
}
function content(t, page, from, moves) {
  if (page === "sheet")
    return {
      sheet: {
        sheet: ADAM_AFTER_EPISODE_6,
        gains: [0, 0, 0, 0, 0, 0],
        selected: null,
        spent: {},
        told: 0,
        ask: 0,
        choice: 0,
      },
    };
  const book = { page };
  if (page === "menu")
    book.selected = moves.findLast(([after]) => t >= from + after)[1];
  if (page === "skill") book.told = smooth(31.3, 31.8, t);
  if (page === "item") {
    book.told = smooth(37.5, 37.9, t);
    book.worn = ITEMS["barre-de-fer"].wornAfterEpisode6;
  }
  if (page === "quest") book.left = QUEST.left - Math.floor(t);
  if (page === "report")
    book.shown = [C.people, C.alive, C.ill, C.dead].map((at) =>
      smoother(at, at + 0.9, t),
    );
  return { book };
}
/** Every page that opens and every line his eyes move to, for the sound. */
export const pageTurns = () =>
  STAGES.flatMap(([from, page, moves]) => [
    { t: from, page },
    ...(moves ?? []).slice(1).map(([after]) => ({ t: from + after, moved: 1 })),
  ]).filter(({ t, moved }, i, all) => !moved || t !== all[i - 1].t);
