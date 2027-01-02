import { playEpisode } from "../pov/player.js";
import { createNightShot } from "./scene.js";
import { renderSoundtrack } from "./sound.js";
import { CUES, DURATION, captionAt, gazeAt } from "./timeline.js";

playEpisode({
  cast: ["adam", "infecte-a", "infecte-c", "infecte-d", "infecte-g"],
  createShot: createNightShot,
  textAt: (time) => ({
    caption: captionAt(time),
    title: ["ÉTAT DU MONDE", "PROJET ZÉRO · ÉPISODE 7", 0.17],
    card: { text: "ÉPISODE 8", start: CUES.end + 0.1, end: DURATION + 0.2 },
  }),
  renderSoundtrack,
  duration: DURATION,
  gazeAt,
  crisp: 0.5,
  fast: [[CUES.hide - 0.1, CUES.hide + 0.5]],
});
