import { DEFAULT_CONFIG } from "../scenes/config.js";
import { readCharacterEntry } from "../characters/registry.js";
import { loadRiggedCharacter } from "../characters/gltf.js";
import { createPovShot } from "./scene.js";
import { CAPTION_FONT, drawCaptions } from "./captions.js";
import { renderSoundtrack } from "./sound.js";
import { DURATION } from "./timeline.js";

const $ = (id) => document.getElementById(id);
const scene = $("scene");
const captions = $("captions");
const config = { ...DEFAULT_CONFIG };
let shot,
  sound,
  source,
  context,
  time = 0,
  startedAt = 0,
  playing = false;

function draw() {
  shot.render(time);
  drawCaptions(captions, time);
  $("position").value = time;
}
function resize() {
  const { width, height } = scene.getBoundingClientRect();
  if (!shot || !width) return;
  const ratio = Math.min(devicePixelRatio, 2);
  captions.width = Math.round(width * ratio);
  captions.height = Math.round(height * ratio);
  shot.setSize(width, height);
  draw();
}
function stop() {
  playing = false;
  source?.stop();
  source = null;
  $("play").textContent = time >= DURATION ? "Revoir" : "Lire";
}
async function play() {
  if (time >= DURATION) time = 0;
  $("play").textContent = "Pause";
  context ??= new AudioContext();
  await context.resume();
  sound ??= await renderSoundtrack();
  source = context.createBufferSource();
  source.buffer = sound;
  source.connect(context.destination);
  source.start(0, time);
  startedAt = context.currentTime - time;
  playing = true;
  requestAnimationFrame(tick);
}
function tick() {
  if (!playing) return;
  // The soundtrack is the clock: image and sound cannot drift apart.
  time = Math.min(DURATION, context.currentTime - startedAt);
  draw();
  if (time >= DURATION) stop();
  else requestAnimationFrame(tick);
}
$("play").addEventListener("click", () => (playing ? stop() : play()));
$("position").max = DURATION;
$("position").addEventListener("input", (event) => {
  if (playing) stop();
  time = Number(event.target.value);
  draw();
});

try {
  // A canvas does not wait for a web font by itself.
  await document.fonts.load(`800 40px ${CAPTION_FONT}`, "É’éÀ?…");
  const entry = await readCharacterEntry("adam");
  // Twice the same file: Adam, and the person he sees in the street.
  const [character, stranger] = await Promise.all([
    loadRiggedCharacter(entry.url, entry),
    loadRiggedCharacter(entry.url, entry),
  ]);
  shot = createPovShot(scene, config, character, stranger);
  new ResizeObserver(resize).observe(scene);
  resize();
  $("play").disabled = $("position").disabled = false;
  $("status").hidden = true;
  document.body.dataset.ready = "true";
  // Used by tools/video/filmer-episode.mjs to export the take image by image.
  window.episode = { shot, drawCaptions, renderSoundtrack, DURATION };
} catch (error) {
  console.error(error);
  $("status").textContent = `L’épisode n’a pas pu démarrer. ${error.message}`;
}
