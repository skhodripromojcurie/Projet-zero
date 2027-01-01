import { ADAM_AFTER_EPISODE_3, REWARDS } from "./items.js";

// The sheet of a character: one object, everything else is computed from it.
// Values are meant to be edited here and nowhere else.
export const STATS = {
  strength: {
    name: "Force",
    effect: ["Augmente la puissance physique."],
  },
  agility: {
    name: "Agilité",
    effect: ["Améliore la mobilité,", "la coordination et l’équilibre."],
  },
  endurance: {
    name: "Endurance",
    effect: ["Améliore la résistance", "à l’effort et à la fatigue."],
  },
  vitality: {
    name: "Vitalité",
    effect: ["Améliore la résistance physique", "et la récupération."],
  },
  intelligence: {
    name: "Intelligence",
    effect: ["Améliore l’analyse", "et l’apprentissage."],
  },
  perception: {
    name: "Perception",
    effect: ["Améliore l’acuité des sens", "et l’attention aux détails."],
  },
};
export const STAT_IDS = Object.keys(STATS);

/** Adam the day it began. */
export const ADAM = {
  name: "Adam Morel",
  level: 1,
  class: null,
  profession: null,
  stats: {
    strength: 5,
    agility: 5,
    endurance: 5,
    vitality: 5,
    intelligence: 7,
    perception: 6,
  },
  freePoints: 0,
  skills: [{ name: "Identification", rarity: "commun" }],
  equipment: { hands: null, back: null },
};

/** One level: +1 everywhere, and points he may spend now or keep. */
export const levelUp = (sheet) => ({
  ...sheet,
  level: sheet.level + 1,
  stats: Object.fromEntries(
    Object.entries(sheet.stats).map(([id, value]) => [id, value + 1]),
  ),
  freePoints: sheet.freePoints + REWARDS.pointsPerLevel,
});

/** One free point into one characteristic. */
export function spend(sheet, id) {
  if (sheet.freePoints < 1) throw new Error("Aucun point disponible");
  if (!(id in sheet.stats)) throw new Error(`Caractéristique inconnue : ${id}`);
  return {
    ...sheet,
    stats: { ...sheet.stats, [id]: sheet.stats[id] + 1 },
    freePoints: sheet.freePoints - 1,
  };
}

export const ADAM_LEVEL_2 = {
  ...levelUp(ADAM),
  equipment: { hands: ADAM_AFTER_EPISODE_3.equipped, back: null },
};
/** What he chooses in episode 4, in this order. */
export const CHOICES = ["perception", "perception", "agility"];
export const ADAM_AFTER_EPISODE_4 = {
  ...CHOICES.reduce(spend, ADAM_LEVEL_2),
  equipment: { hands: ADAM_AFTER_EPISODE_3.equipped, back: "sac-a-dos" },
};
