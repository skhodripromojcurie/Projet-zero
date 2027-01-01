// Episode 4, « Le Système »: every moment and every word, in seconds.
export const DURATION = 80;
export const CUES = {
  slip: 0.55, // A small carton lets go of the fallen shelf.
  thud: 1.5,
  raise: 2.7, // His hand, in front of him.
  back: 5.0, // Puts the wall behind him and the door in sight.
  menu: 10.55,
  gains: 12.3,
  strength: 21.0,
  bar: 22.1,
  body: 24.2,
  outside: 28.7, // Something in the street reminds him.
  agility: 30.2,
  perception: 32.1,
  door: 36.4,
  again: 39.3, // Perception, for good.
  first: 40.2,
  second: 41.5,
  third: 44.3,
  ask: 46.1,
  confirm: 48.35,
  surge: 49.35,
  neon: 50.5,
  drop: 52.55, // It hits the water.
  slipOfPaper: 53.15,
  metal: 54.2,
  hand: 54.95,
  spot: 60.5, // The bag.
  grab: 63.5,
  lift: 63.75,
  set: 65.0,
  zip: 65.95,
  zipped: 66.85,
  bottle: 67.75,
  inside: 68.95,
  rub: 69.75, // Somewhere in the shop.
  clink: 71.55,
  leave: 73.5,
  cover: 75.2,
  palm: 75.75,
  other: 76.35,
  face: 76.75,
  shock: 77.3,
  last: 78.8,
  end: 78.9,
};

export const SHOTS = [
  { id: "D01", title: "Après le combat", start: 0 },
  { id: "D02", title: "« Statut »", start: 5 },
  { id: "D03", title: "Fiche de personnage", start: 12 },
  { id: "D04", title: "L’instinct du joueur", start: 21 },
  { id: "D05", title: "Réflexion", start: 30 },
  { id: "D06", title: "Trois points", start: 39 },
  { id: "D07", title: "Ce qu’il n’entendait pas", start: 49 },
  { id: "D08", title: "Un sac, de l’eau", start: 59 },
  { id: "D09", title: "Quelque chose approche", start: 69 },
  { id: "D10", title: "La vitrine", start: 75 },
];

const line = (start, end, voice, said, ...text) => ({
  who: "adam",
  start,
  end,
  voice,
  said,
  text,
});
export const CAPTIONS = [
  line(3.0, 4.9, "adam-19", 1.4, "Attends…", "Niveau deux ?"),
  line(6.6, 8.9, "adam-20", 1.69, "Si ça marche", "comme dans un RPG…"),
  line(9.7, 10.9, "adam-21", 0.57, "Statut."),
  line(14.3, 16.6, "adam-22", 1.37, "Toutes mes stats", "ont augmenté…"),
  line(17.7, 20.0, "adam-23", 1.57, "Et j’ai trois points", "à répartir."),
  line(21.7, 23.0, "adam-24", 0.73, "La force…"),
  line(
    25.0,
    28.2,
    "adam-25",
    2.72,
    "Ouais, enfin… faudrait déjà",
    "que j’arrive à les toucher.",
  ),
  line(
    33.6,
    36.4,
    "adam-26",
    1.93,
    "Si je les repère avant",
    "qu’ils me tombent dessus…",
  ),
  line(37.2, 38.7, "adam-27", 0.65, "C’est déjà mieux."),
  line(41.75, 43.4, "adam-28", 1.17, "Deux en perception…"),
  line(44.55, 46.0, "adam-29", 1.09, "Et un en agilité."),
  line(47.5, 48.6, "adam-30", 0.33, "Allez."),
  line(54.95, 56.0, "adam-31", 0.37, "Oh…"),
  line(56.9, 58.6, "adam-32", 1.25, "Je l’entendais pas, ça."),
  line(
    59.5,
    62.6,
    "adam-33",
    3.08,
    "Bon. Un sac. De l’eau.",
    "Et de quoi manger.",
  ),
  line(72.2, 73.3, "adam-34", 0.47, "Attends…"),
  line(77.5, 78.8, "adam-35", 1.25, "Ah… merde."),
];
