import { playEpisode } from "../pov/player.js";
import { createFirstBloodShot } from "./scene.js";
import { renderSoundtrack } from "./sound.js";
import { CUES, DURATION, captionAt, gazeAt } from "./timeline.js";

playEpisode({
  cast: [
    "adam",
    "infecte-a",
    "infecte-d",
    "infecte-c",
    "infecte-b",
    "infecte-c",
    "infecte-employe",
  ],
  createShot: createFirstBloodShot,
  textAt: (time) => ({
    caption: captionAt(time),
    title: ["PREMIER SANG", "PROJET ZÉRO · ÉPISODE 3", 0.17],
    card: { text: "ÉPISODE 4", start: CUES.end + 1, end: DURATION },
  }),
  renderSoundtrack,
  duration: DURATION,
  gazeAt,
  // Half the blur when his head turns fast: the street stays readable.
  crisp: 0.5,
  fast: [
    [0.2, 7.5],
    [16, 18.2],
    [54.1, 63],
  ],
});
