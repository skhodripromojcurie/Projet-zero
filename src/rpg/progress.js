import { ADAM_AFTER_EPISODE_4, levelUp } from "./character.js";
import { LOOT } from "./items.js";

// Adam at the end of each episode of the first night. Each state is computed
// from the one before: nothing is ever typed twice.
export const ADAM_AFTER_EPISODE_5 = {
  ...ADAM_AFTER_EPISODE_4,
  wallet: 0,
  bag: [
    "bouteille-eau",
    "trousse-de-secours",
    "lampe-torche",
    "piles",
    "couteau",
    "briquet",
    "barres-de-chocolat",
  ],
  quests: {
    active: ["Les 72 premières heures"],
    objectivesDone: ["Trouver des objets de premiers secours"],
  },
  place: "cour arrière du commerce",
};

/** One kill, one feat, and the third level: the points are kept. */
export const ADAM_AFTER_EPISODE_6 = {
  ...levelUp(ADAM_AFTER_EPISODE_5),
  wallet: ADAM_AFTER_EPISODE_5.wallet + LOOT.credits,
  keys: LOOT.keys,
  feats: ["À l’abri"],
  place: "appartement 24, bâtiment B",
};

/** The quest began a little after he woke; this is how late it is now. */
const clock = (h, m, s = 0) => 3600 * h + 60 * m + s;
export const QUEST = {
  hours: 72,
  began: clock(6, 43),
  // Seconds left when episode 7 opens, at 22 h 51 the same day.
  left: 72 * 3600 - (clock(22, 51) - clock(6, 43)),
};
/** The night: nothing is won, nothing is spent, a number is learnt. */
export const ADAM_AFTER_EPISODE_7 = {
  ...ADAM_AFTER_EPISODE_6,
  bag: ADAM_AFTER_EPISODE_6.bag, // One chocolate bar less, out of three.
  knows: ["Rapport mondial", "Variante inconnue"],
};

/** The world as the System counts it, on the evening of the first day. */
export const WORLD = {
  day: 1,
  reference: 8.2e9,
  shares: { alive: 0.5, infected: 0.4, dead: 0.1 },
};
export const headcount = (id) => Math.round(WORLD.reference * WORLD.shares[id]);
