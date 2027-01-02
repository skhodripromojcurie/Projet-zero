// Écrit les sous-titres d'un épisode au format SRT, depuis ses propres repères.
//   node tools/video/sous-titres.mjs <épisode> <sortie.srt>
import { writeFile } from "node:fs/promises";

const [, , episode, output] = process.argv;
if (!output) throw new Error("épisode et fichier de sortie sont obligatoires.");
const { CAPTIONS } = await import(`../../src/ep${episode}/cues.js`);
const two = (n, size = 2) => String(n).padStart(size, "0");
const stamp = (t) => {
  const ms = Math.round(t * 1000);
  return `${two(Math.floor(ms / 3600000))}:${two(Math.floor(ms / 60000) % 60)}:${two(Math.floor(ms / 1000) % 60)},${two(ms % 1000, 3)}`;
};
await writeFile(
  output,
  CAPTIONS.map(
    ({ start, end, text }, i) =>
      `${i + 1}\n${stamp(start)} --> ${stamp(end)}\n${text.join("\n")}\n`,
  ).join("\n"),
);
