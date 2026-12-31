import { playEpisode } from "../pov/player.js";
import { createLandingShot } from "./scene.js";
import { renderSoundtrack } from "./sound.js";
import { CUES, DURATION, captionAt, gazeAt } from "./timeline.js";

playEpisode({
  cast: [
    "adam",
    "voisin",
    "enfant",
    "infecte-a",
    "infecte-d",
    "infecte-c",
    "infecte-b",
    "infecte-c",
  ],
  createShot: createLandingShot,
  textAt: (time) => ({
    caption: captionAt(time),
    title: ["DERRIÈRE LA PORTE", "PROJET ZÉRO · ÉPISODE 2", 0.27],
    card: { text: "ÉPISODE 3", start: CUES.end + 0.75, end: DURATION },
  }),
  renderSoundtrack,
  duration: DURATION,
  gazeAt,
  fast: [
    [0.8, 2.2],
    [19.3, 22.5],
    [24.5, 29.8],
    [40, 41],
    [47, 55],
    [69, 71],
    [75.8, 77.5],
  ],
});
