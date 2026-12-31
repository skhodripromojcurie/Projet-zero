// Épisode 2 « Derrière la porte »: when things happen, in seconds.
export const DURATION = 80;
export const CUES = {
  burst: 0.95, // The door springs open…
  snap: 1.06, // …as far as the chain.
  fingers: 2.5,
  approach: 6.7,
  scream: 19.35,
  leaves: 21.9,
  slack: 23.9,
  unhook: 25.7, // The end of the chain starts along its slide…
  free: 26.55, // …comes out, and drops.
  handle: 27.4,
  open: 27.9,
  child: 34.4,
  follower: 36.6,
  trip: 38.2,
  stare: 40.3,
  identify: 42.5,
  hunt: 44.5,
  flee: 45.2,
  safe: 46.85, // The boy is in his father's arms.
  grab: 47.15,
  shove: 48.5,
  hit: 49.15, // The basket takes him in the stomach…
  topple: 49.6, // …and his foot finds no step behind him.
  reward: 57.9, // The System has been counting.
  thanks: 53.3,
  shut: 55.0,
  bolt: 55.7,
  thud: 62.75,
  thud2: 63.75,
  hand: 64.85,
  horde: 65.4,
  cry: 69.2,
  rising: 70.6,
  lunge: 76.1,
  end: 77.5,
};

export const SHOTS = [
  { id: "B01", title: "La chaînette", start: 0 },
  { id: "B02", title: "Le voisin", start: 8 },
  { id: "B03", title: "« Papa ! »", start: 19.35 },
  { id: "B04", title: "Le palier", start: 30 },
  { id: "B05", title: "Le chariot", start: 45 },
  { id: "B06", title: "La porte d’en face", start: 55 },
  { id: "B07", title: "La horde", start: 62.7 },
  { id: "B08", title: "« Oh merde… »", start: 71.5 },
];

// `who` speaks; `voice` is the recording, `said` the seconds it takes.
export const CAPTIONS = [
  {
    who: "voisin",
    start: 3.9,
    end: 6.7,
    voice: "voisin-1",
    said: 2.32,
    text: ["Adam ! Putain,", "ouvre-moi !"],
  },
  {
    who: "pensée",
    start: 8.6,
    end: 10.7,
    voice: "adam-1",
    said: 1.21,
    text: ["C’est le voisin", "d’en face…"],
  },
  {
    who: "voisin",
    start: 11.0,
    end: 12.7,
    voice: "voisin-2",
    said: 1.05,
    text: ["T’aurais pas vu", "mon fils ?"],
  },
  {
    who: "voisin",
    start: 13.1,
    end: 14.7,
    voice: "voisin-3",
    said: 1.05,
    text: ["Je le trouve plus !"],
  },
  {
    who: "adam",
    start: 15.0,
    end: 16.9,
    voice: "adam-2",
    said: 1.15,
    text: ["Qu’est-ce qui", "se passe dehors ?"],
  },
  {
    who: "voisin",
    start: 17.1,
    end: 19.5,
    voice: "voisin-4",
    said: 1.77,
    text: ["J’en sais rien,", "y a des gens qui…"],
  },
  {
    who: "enfant",
    start: 20.3,
    end: 21.4,
    voice: "enfant-1",
    said: 0.9,
    text: ["Papa !"],
  },
  {
    who: "voisin",
    start: 21.5,
    end: 22.7,
    voice: "voisin-5",
    said: 0.49,
    text: ["C’est lui !"],
  },
  {
    who: "pensée",
    start: 22.9,
    end: 24.2,
    voice: "adam-3",
    said: 0.75,
    text: ["Et merde…"],
  },
  {
    who: "pensée",
    start: 40.6,
    end: 42.0,
    voice: "adam-4",
    said: 0.91,
    text: ["C’est quoi, ce truc ?"],
  },
  {
    who: "adam",
    start: 42.05,
    end: 43.6,
    voice: "adam-5",
    said: 0.83,
    text: ["Identification."],
  },
  {
    who: "voisin",
    start: 44.75,
    end: 46.0,
    voice: "voisin-6",
    said: 1.24,
    text: ["Viens ! Vite !"],
  },
  {
    who: "voisin",
    start: 53.3,
    end: 54.5,
    voice: "voisin-7",
    said: 0.39,
    text: ["Merci !"],
  },
  {
    who: "pensée",
    start: 56.3,
    end: 58.0,
    voice: "adam-6",
    said: 0.95,
    text: ["De rien, surtout…"],
  },
  {
    who: "adam",
    start: 74.7,
    end: 76.1,
    voice: "adam-7",
    said: 0.97,
    text: ["Oh merde…"],
  },
];
