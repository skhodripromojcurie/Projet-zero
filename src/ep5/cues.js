// Episode 5, « La sortie de secours »: every moment, in seconds.
export const DURATION = 80;
export const CUES = {
  hit: 1.1, // The blow that starts the crack.
  back: 5.2, // Turns away from the window.
  check: 6.7, // His hand on the bag.
  call: 10.0, // A blow behind him.
  take: 11.0,
  lift: 11.3,
  lay: 14.7, // The bar on the counter.
  set: 15.9, // The bag on the stool.
  pull: 16.7, // The drawer.
  kit: 17.9,
  open: 18.9,
  shut: 21.6,
  stow: 22.8, // The kit in the bag.
  quest: 23.1,
  first: 24.7, // Torch and batteries.
  second: 26.1, // Knife and lighter.
  third: 27.5, // Chocolate bars.
  zip: 29.0,
  zipped: 29.8,
  sling: 30.5,
  slung: 31.7,
  bar: 32.4,
  step: 34.2, // One step back, then another.
  break: 36.8,
  second_pane: 37.15,
  turn: 40.1,
  glance: 41.9, // Over his shoulder.
  rack: 42.35, // One of them meets the magazines.
  trip: 43.75, // The carton behind the door.
  slam: 44.3,
  latched: 45.1,
  run: 45.5,
  found: 48.7,
  push: 50.4, // The plain door at the back.
  brake: 52.6,
  raise: 53.0,
  identify: 56.7,
  label: 57.9,
  grab: 63.0,
  round: 64.3,
  panic: 66.5,
  burst: 67.3, // The storeroom's door gives.
  shoulder: 68.8,
  out: 69.9,
  close: 70.6,
  closed: 71.6,
  blow: 72.05,
  yard: 73.0,
  last: 78.5,
  end: 78.9,
};
/** Blows against the window before it goes: [when, how hard]. */
export const BLOWS = [
  [CUES.hit, 1],
  [2.6, 0.5],
  [7.9, 0.5],
  [CUES.call, 0.9],
  [13.1, 0.5],
  [16.2, 0.6],
  [19.5, 0.7],
  [22.3, 0.6],
  [24.3, 0.8],
  [25.8, 0.7],
  [27.1, 0.8],
  [28.5, 1],
  [29.3, 0.7],
  [30.2, 0.8],
  [31.1, 1],
  [32.0, 0.8],
  [33.9, 1],
  [34.9, 0.8],
  [35.6, 1],
  [36.25, 1],
  [CUES.break, 1.3],
];

export const SHOTS = [
  { id: "E01", title: "La vitrine", start: 0 },
  { id: "E02", title: "Le sac", start: 6 },
  { id: "E03", title: "Les premiers secours", start: 14 },
  { id: "E04", title: "Derniers objets", start: 24.5 },
  { id: "E05", title: "La rupture", start: 34 },
  { id: "E06", title: "La fuite", start: 40 },
  { id: "E07", title: "Une silhouette au sol", start: 52 },
  { id: "E08", title: "La sortie de secours", start: 63 },
  { id: "E09", title: "Dehors", start: 73 },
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
  line(3.3, 4.9, "adam-36", 0.89, "Ça va pas tenir…"),
  line(7.6, 9.7, "adam-37", 1.51, "De quoi tenir", "jusqu’à ce soir…"),
  line(20.0, 21.4, "adam-38", 0.83, "C’est toujours ça."),
  line(32.7, 34.2, "adam-39", 1.18, "Bon. On se tire."),
  line(37.15, 38.3, "adam-40", 0.51, "Putain !"),
  line(42.9, 44.3, "adam-41", 1.06, "Allez… allez…"),
  line(CUES.identify, 58.0, "adam-42", 0.83, "Identification."),
  line(60.0, 61.3, "adam-43", 0.33, "C’est tout ?"),
  line(
    75.0,
    78.2,
    "adam-44",
    2.32,
    "Maintenant… faut que je",
    "trouve où passer la nuit.",
  ),
];
