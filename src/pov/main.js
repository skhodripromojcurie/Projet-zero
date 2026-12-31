import { createPovShot } from "./scene.js";
import { playEpisode } from "./player.js";
import { renderSoundtrack } from "./sound.js";
import { CUES, DURATION, captionAt, gazeAt } from "./timeline.js";

playEpisode({
  // Adam, the one who runs away, and the first infected: episode 2 meets him
  // again in the stairs.
  cast: ["adam", "adam", "infecte-a"],
  createShot: createPovShot,
  textAt: (time) => ({
    caption: captionAt(time),
    title: ["06 H 42", "PROJET ZÉRO · ÉPISODE 1"],
    card: { text: "ÉPISODE 2", start: CUES.end + 1, end: DURATION },
  }),
  renderSoundtrack,
  duration: DURATION,
  gazeAt,
  // When his hands move faster than his gaze: more instants per image.
  fast: [
    [2.9, 8.4],
    [31, 33],
    [49, 50.6],
    [61.5, 64],
    [72.2, 75.5],
  ],
});
