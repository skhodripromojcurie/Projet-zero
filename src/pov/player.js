import { DEFAULT_CONFIG, sanitizeConfig } from "../scenes/config.js";
import { readCharacterEntry } from "../characters/registry.js";
import { loadRiggedCharacter } from "../characters/gltf.js";
import { CAPTION_FONT, drawText } from "./captions.js";

const $ = (id) => document.getElementById(id);

/**
 * The page of an episode: loads its cast, plays the take on the clock of its
 * soundtrack. One episode per page, so none can disturb another.
 */
export async function playEpisode({
  cast,
  createShot,
  textAt,
  renderSoundtrack,
  duration,
  gazeAt,
  fast,
  crisp = 1,
}) {
  const scene = $("scene");
  const captions = $("captions");
  // ?qualite=haute: contact shadows, for the films rather than for phones.
  const wanted = new URLSearchParams(location.search).get("qualite");
  const quality =
    wanted === "film" ? wanted : sanitizeConfig({ quality: wanted }).quality;
  const config = { ...DEFAULT_CONFIG, quality };
  const drawCaptions = (canvas, time) => drawText(canvas, time, textAt(time));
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
    $("play").textContent = time >= duration ? "Revoir" : "Lire";
  }
  async function play() {
    if (time >= duration) time = 0;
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
    time = Math.min(duration, context.currentTime - startedAt);
    draw();
    if (time >= duration) stop();
    else requestAnimationFrame(tick);
  }
  $("play").addEventListener("click", () => (playing ? stop() : play()));
  $("position").max = duration;
  $("position").addEventListener("input", (event) => {
    if (playing) stop();
    time = Number(event.target.value);
    draw();
  });

  try {
    // A canvas does not wait for a web font by itself.
    await document.fonts.load(`800 40px ${CAPTION_FONT}`, "É’éÀ?…");
    const characters = await Promise.all(
      cast.map(async (id) => {
        const entry = await readCharacterEntry(id);
        return loadRiggedCharacter(entry.url, entry);
      }),
    );
    shot = createShot(scene, config, characters);
    new ResizeObserver(resize).observe(scene);
    resize();
    $("play").disabled = $("position").disabled = false;
    $("status").hidden = true;
    document.body.dataset.ready = "true";
    // Used by tools/video/filmer-episode.mjs to export the take image by image.
    window.episode = {
      shot,
      drawCaptions,
      renderSoundtrack,
      DURATION: duration,
      gazeAt,
      fast,
      crisp,
    };
  } catch (error) {
    console.error(error);
    $("status").textContent = `L’épisode n’a pas pu démarrer. ${error.message}`;
  }
}
