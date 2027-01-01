import { playEpisode } from "../pov/player.js";
import { createRoofShot } from "./scene.js";
import { renderSoundtrack } from "./sound.js";
import { CUES, DURATION, captionAt, gazeAt } from "./timeline.js";

playEpisode({
  cast: ["adam", "infecte-e", "infecte-f", "infecte-a", "resident"],
  createShot: createRoofShot,
  textAt: (time) => ({
    caption: captionAt(time),
    title: ["UN TOIT POUR LA NUIT", "PROJET ZÉRO · ÉPISODE 6", 0.17],
    note: { text: "PLUSIEURS HEURES PLUS TARD", start: 2.3, end: 4.9 },
    card: { text: "ÉPISODE 7", start: CUES.end + 0.1, end: DURATION + 0.2 },
  }),
  renderSoundtrack,
  duration: DURATION,
  gazeAt,
  crisp: 0.5,
  fast: [
    [CUES.surge - 0.1, CUES.seize],
    [CUES.shove - 0.1, CUES.bump + 0.2],
    [CUES.first - 0.3, CUES.first + 0.6],
    [CUES.second - 0.35, CUES.down + 0.1],
  ],
});
