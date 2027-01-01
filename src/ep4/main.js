import { playEpisode } from "../pov/player.js";
import { createSystemShot } from "./scene.js";
import { renderSoundtrack } from "./sound.js";
import { CUES, DURATION, captionAt, gazeAt } from "./timeline.js";

playEpisode({
  cast: ["adam", "infecte-employe", "infecte-d", "infecte-c"],
  createShot: createSystemShot,
  textAt: (time) => ({
    caption: captionAt(time),
    title: ["LE SYSTÈME", "PROJET ZÉRO · ÉPISODE 4", 0.17],
    card: { text: "ÉPISODE 5", start: CUES.end + 0.1, end: DURATION + 0.2 },
  }),
  renderSoundtrack,
  duration: DURATION,
  gazeAt,
  crisp: 0.5,
  fast: [
    [63, 69.2],
    [75.3, 79],
  ],
});
