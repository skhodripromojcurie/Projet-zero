// Episode 6, « Un toit pour la nuit »: every moment, in seconds.
export const DURATION = 80;
export const CUES = {
  hear: 9.9, // Before he sees it.
  hide: 11.6, // Crouched at the corner of a bonnet.
  corner: 12.4, // It comes out of the side street.
  stops: 14.0,
  leaves: 16.6,
  surge: 19.0, // Another one, between the car and the van.
  seize: 20.9,
  shove: 21.9,
  bump: 23.95, // It runs into the bonnet he put between them.
  first: 25.0, // A clumsy blow.
  second: 27.4, // The head.
  down: 28.35,
  kill: 30.3,
  bonus: 31.9,
  go: 31.2,
  found: 37.4, // A man sitting against the wall.
  name: 38.9,
  loot: 41.0,
  kneel: 43.6,
  effects: 44.7,
  credits: 46.9,
  take: 49.1, // The keys.
  sign: 51.5,
  rise: 52.5,
  push: 55.6, // The door of the building.
  stairs: 57.6,
  landing: 60.5,
  listen: 60.9,
  key: 62.3,
  turn: 62.75,
  lever: 63.15,
  ajar: 63.5,
  inside: 64.9,
  shut: 67.9,
  bolt: 68.5,
  lay: 69.75, // The bar on the chest of drawers.
  heave: 70.6,
  wedged: 72.65,
  feat: 73.9,
  level: 76.0,
  end: 79.2,
};
export const SHOTS = [
  { id: "F01", title: "Fin d’après-midi", start: 0 },
  { id: "F02", title: "La rue résidentielle", start: 8 },
  { id: "F03", title: "Entre deux voitures", start: 18 },
  { id: "F04", title: "Un homme", start: 31 },
  { id: "F05", title: "Effets personnels", start: 42 },
  { id: "F06", title: "Bâtiment B", start: 54 },
  { id: "F07", title: "Appartement 24", start: 64 },
  { id: "F08", title: "À l’abri", start: 73 },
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
  line(
    4.3,
    7.9,
    "adam-45",
    2.53,
    "J’aurais jamais cru",
    "qu’une journée pouvait",
    "être aussi longue.",
  ),
  line(14.7, 15.9, "adam-46", 0.51, "Doucement…"),
  line(28.95, 30.6, "adam-47", 1.44, "La tête… évidemment."),
  line(41.5, 43.4, "adam-48", 1.48, "Attends… je peux", "le fouiller ?"),
  line(45.6, 46.8, "adam-49", 0.81, "Des crédits…"),
  line(52.1, 54.6, "adam-50", 1.92, "Désolé… je vais", "en avoir besoin."),
  line(72.8, 73.9, "adam-51", 0.81, "Ça fera l’affaire."),
  line(77.5, 78.9, "adam-52", 0.65, "Niveau trois…"),
];
