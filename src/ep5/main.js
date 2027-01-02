import { playEpisode } from "../pov/player.js";
import { createEscapeShot } from "./scene.js";
import { renderSoundtrack } from "./sound.js";
import { CUES, DURATION, captionAt, gazeAt } from "./timeline.js";

playEpisode({
  cast: [
    "adam",
    "infecte-employe",
    "infecte-d",
    "infecte-c",
    "infecte-a",
    "infecte-b",
  ],
  createShot: createEscapeShot,
  textAt: (time) => ({
    caption: captionAt(time),
    title: ["LA SORTIE DE SECOURS", "PROJET ZÉRO · ÉPISODE 5", 0.17],
    card: { text: "ÉPISODE 6", start: CUES.end + 0.1, end: DURATION + 0.2 },
  }),
  renderSoundtrack,
  duration: DURATION,
  gazeAt,
  crisp: 0.5,
  fast: [
    [36, 53],
    [62.6, 72],
  ],
});
