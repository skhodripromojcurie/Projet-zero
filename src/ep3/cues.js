// Episode 3, « Premier sang »: every moment and every word, in seconds.
export const DURATION = 80;
export const CUES = {
  blocked: 0.95, // Between him and his own door.
  seen: 1.35, // She has found him.
  grab: 2.15, // The first one tries for his sleeve.
  miss: 6.6, // A step missed on the way down.
  exit: 11.3, // His hand on the street door.
  outside: 12.6,
  scream: 14.2,
  back: 16.1, // Looks behind him.
  shop: 21.9, // His hand on the shop door.
  bell: 22.45,
  close: 24.3,
  bolt: 25.7,
  hide: 27.6,
  pass: 28.8, // The first silhouette on the window.
  pause: 31.2, // One of them stops.
  leave: 33.0,
  arm: 35.9,
  reach: 38.9,
  take: 39.7,
  identify: 41.0,
  item: 41.8,
  optional: 45.3,
  noise: 47.3,
  carton: 47.9,
  push: 50.8,
  shoe: 52.6,
  surge: 54.2,
  shove: 56.0,
  shoulder: 58.3,
  pull: 60.6,
  strike: 61.85,
  crash: 62.25,
  still: 65.4,
  xp: 69.0,
  bonus: 70.85,
  level: 75.0,
  end: 78.0,
};

export const SHOTS = [
  { id: "C01", title: "La fuite", start: 0 },
  { id: "C02", title: "Dehors", start: 12 },
  { id: "C03", title: "Le refuge", start: 22 },
  { id: "C04", title: "La première arme", start: 35 },
  { id: "C05", title: "Le bruit", start: 47.3 },
  { id: "C06", title: "Premier sang", start: 54.2 },
  { id: "C07", title: "L’expérience", start: 66 },
  { id: "C08", title: "Niveau supérieur", start: 75 },
];

const line = (who, start, end, voice, said, ...text) => ({
  who,
  start,
  end,
  voice,
  said,
  text,
});
export const CAPTIONS = [
  line("adam", 4.3, 6.3, "adam-8", 1.3, "Allez, allez,", "allez…"),
  line("adam", 16.9, 18.8, "adam-9", 1.6, "Faut que je", "me planque…"),
  line("pensée", 23.2, 24.5, "adam-10", 0.68, "Super…"),
  line("pensée", 36.0, 37.9, "adam-11", 0.92, "Il me faut", "une arme."),
  line("adam", 41.05, 42.5, "adam-5", 0.83, "Identification."),
  line(
    "pensée",
    43.6,
    45.6,
    "adam-12",
    1.42,
    "Même les objets",
    "ont des stats…",
  ),
  line("adam", 49.0, 50.4, "adam-13", 0.54, "Y a quelqu’un ?"),
  line("adam", 54.55, 55.7, "adam-14", 0.49, "Putain !"),
  line("adam", 67.2, 68.7, "adam-15", 0.44, "C’est bon… ?"),
  line("adam", 72.0, 73.75, "adam-16", 1.63, "Un bonus", "pour une étagère…"),
  line("adam", 73.85, 74.95, "adam-18", 0.73, "Sérieusement ?"),
  line("adam", 76.3, 77.95, "adam-17", 0.76, "J’ai pris", "un niveau ?"),
];
