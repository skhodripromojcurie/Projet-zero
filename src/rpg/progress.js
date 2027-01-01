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
