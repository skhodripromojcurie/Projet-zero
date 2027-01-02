// Episode 7, « État du monde »: every moment, in seconds.
export const DURATION = 80;
export const CUES = {
  open: 0.3,
  tear: 1.0, // The wrapper.
  bite: 2.6,
  grab: 4.0, // The bottle.
  drink: 4.95,
  drunk: 5.95,
  stand: 6.75, // Back on the table.
  drop: 8.5, // What is left of the bar.
  photo: 9.35,
  laid: 16.25,
  menu: 18.5,
  sheet: 20.7,
  skill: 29.1,
  item: 36.0,
  quest: 40.9,
  report: 50.0,
  people: 51.0,
  alive: 52.3,
  ill: 54.1,
  dead: 55.9,
  shut: 64.2,
  scrape: 65.1,
  metal: 65.95,
  rise: 66.6,
  bar: 67.2,
  dark: 68.15, // The torch goes out.
  window: 70.6,
  part: 71.1,
  parted: 72.0,
  identify: 74.0,
  label: 75.0,
  turn: 76.5,
  turned: 77.75,
  hide: 78.35,
  end: 79.2,
};
export const SHOTS = [
  { id: "G01", title: "La première nuit", start: 0 },
  { id: "G02", title: "La photo", start: 8 },
  { id: "G03", title: "Le menu principal", start: 18 },
  { id: "G04", title: "Les compétences", start: 29 },
  { id: "G05", title: "La quête", start: 40 },
  { id: "G06", title: "Rapport mondial", start: 50 },
  { id: "G07", title: "Un bruit dans la rue", start: 65 },
  { id: "G08", title: "La variante", start: 72 },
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
  line(7.0, 8.4, "adam-53", 1.15, "Super, le dîner…"),
  line(11.7, 13.5, "adam-54", 1.21, "J’espère qu’ils", "vont bien…"),
  line(
    15.5,
    18.4,
    "adam-55",
    2.72,
    "Bon. Voyons un peu",
    "comment ça fonctionne,",
    "ce truc.",
  ),
  line(24.3, 26.4, "adam-56", 1.21, "Je vais les garder", "pour l’instant."),
  line(
    31.7,
    34.5,
    "adam-57",
    2.46,
    "Donc plus je l’utilise,",
    "plus elle s’améliore…",
  ),
  line(38.0, 39.6, "adam-58", 1.17, "Et ça s’use, en plus…"),
  line(48.2, 49.6, "adam-59", 0.81, "Rapport mondial ?"),
  line(58.2, 60.3, "adam-60", 1.25, "Huit cent vingt", "millions…"),
  line(62.0, 63.6, "adam-61", 0.77, "En une journée…"),
  line(CUES.identify, 75.2, "adam-62", 0.99, "Identification."),
];
