// Filme un épisode image par image, avec le son.
//   npm run dev -- --port 5173   puis   node tools/video/filmer-episode.mjs sortie.mp4 [numéro]
// Variables : CHROMIUM_PATH, FLOU (0,55 ; 0 : photo nette), LARGEUR (720), IPS (images par seconde, 24), QUALITE (film), INSTANTS=1,2.5 (images seules, texte à part en PNG).
// Les images sont filmées sans texte, puis les textes posés par-dessus :
// REPRISE=1 garde les images déjà filmées (seuls les textes et le son changent).
// Le flou de mouvement est réel : plusieurs instants moyennés par image.
import { existsSync } from "node:fs";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { chromium } from "@playwright/test";

const output = path.resolve(process.argv[2] ?? "artifacts/episode-1.mp4");
const width = Number(process.env.LARGEUR ?? 720);
const height = (width * 16) / 9;
const stills = process.env.INSTANTS?.split(",").map(Number);
const FPS = Number(process.env.IPS ?? 24);
const BLUR = Number(process.env.FLOU ?? 0.55);
const url =
  process.env.ADRESSE ??
  `http://127.0.0.1:5173/Projet-zero/episode-${process.argv[3] ?? 1}.html?qualite=${process.env.QUALITE ?? "film"}`;
const launch = () =>
  chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      "--no-sandbox",
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
    ],
  });
const frames = `${output}.images`;
const resume = process.env.REPRISE === "1";
if (!resume) await rm(frames, { recursive: true, force: true });
await mkdir(frames, { recursive: true });

async function open(browser) {
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(error.message));
  await page.goto(url);
  await page.waitForSelector("body[data-ready=true]", { timeout: 180000 });
  await page.evaluate(
    async ([w, h]) => {
      const { shot, drawCaptions, gazeAt, fast, crisp } = window.episode;
      const scene = document.getElementById("scene");
      Object.assign(scene.style, { width: `${w}px`, height: `${h}px` });
      await new Promise((done) => setTimeout(done, 300));
      shot.setSize(w, h);
      const sum = Object.assign(document.createElement("canvas"), {
        width: w,
        height: h,
      });
      const text = Object.assign(document.createElement("canvas"), {
        width: w,
        height: h,
      });
      const ctx = sum.getContext("2d");
      const turn = (t, span) => {
        const a = gazeAt(t);
        const b = gazeAt(t + span);
        return Math.hypot(a.yaw - b.yaw, a.pitch - b.pitch);
      };
      window.film = async (t, shutter) => {
        // `crisp`: a shorter exposure, gradually, when he looks round quickly.
        const quick = Math.min(1, Math.max(0, turn(t, shutter) / 0.03 - 0.5));
        const exposure = shutter * (1 - (1 - crisp) * quick);
        const speed = turn(t, exposure);
        // Hands move faster than his gaze here: never fewer than nine.
        const least = !exposure
          ? 12
          : fast.some(([a, b]) => t > a && t < b)
            ? 9
            : 4;
        const n = Math.min(12, Math.max(least, Math.round(speed / 0.005)));
        for (let i = 0; i < n; i++) {
          // A fraction of a pixel each time: the average also smooths the edges.
          shot.camera?.setViewOffset(
            w,
            h,
            ((i * 0.618) % 1) - 0.5,
            ((i * 0.382 + 0.25) % 1) - 0.5,
            w,
            h,
          );
          // Shadows move less than a pixel within one exposure, unless he spins.
          shot.pipeline.refreshShadows(i % (n > 4 ? 5 : 4) === 0);
          shot.pipeline.refreshContact?.(i % 2 === 0 || speed / n > 0.002);
          shot.render(t + (exposure * i) / n);
          ctx.globalAlpha = 1 / (i + 1);
          ctx.drawImage(scene, 0, 0, w, h);
        }
        ctx.globalAlpha = 1;
        return sum.toDataURL("image/jpeg", 0.95).split(",")[1];
      };
      window.write = (t) => {
        drawCaptions(text, t);
        return text.toDataURL("image/png").split(",")[1];
      };
    },
    [width, height],
  );
  return page;
}

const DURATION = 80;
const count = stills ? stills.length : Math.round(DURATION * FPS);
const workers = Math.min(count, Number(process.env.PROCESSUS ?? 3));
await Promise.all(
  Array.from({ length: workers }, async (_, worker) => {
    const browser = await launch();
    const page = await open(browser);
    for (let i = worker; i < count; i += workers) {
      const t = stills ? stills[i] : i / FPS;
      const name = stills ? t.toFixed(2) : String(i).padStart(4, "0");
      const caption = await page.evaluate((at) => window.write(at), t);
      await writeFile(`${frames}/${name}.png`, Buffer.from(caption, "base64"));
      if (resume && existsSync(`${frames}/${name}.jpg`)) continue;
      const image = await page.evaluate(
        ([at, exposure]) => window.film(at, exposure),
        [t, BLUR / FPS],
      );
      await writeFile(`${frames}/${name}.jpg`, Buffer.from(image, "base64"));
    }
    if (worker === 0 && !stills) {
      const wav = await page.evaluate(async () => {
        const sound = await window.episode.renderSoundtrack();
        const left = sound.getChannelData(0);
        const right = sound.getChannelData(1);
        const pcm = new Int16Array(left.length * 2);
        for (let i = 0; i < left.length; i++) {
          pcm[2 * i] = Math.max(-1, Math.min(1, left[i])) * 32767;
          pcm[2 * i + 1] = Math.max(-1, Math.min(1, right[i])) * 32767;
        }
        const blob = new Blob([pcm]);
        return new Promise((done) => {
          const reader = new FileReader();
          reader.onload = () => done(reader.result.split(",")[1]);
          reader.readAsDataURL(blob);
        });
      });
      await writeFile(`${frames}/son.pcm`, Buffer.from(wav, "base64"));
    }
    await browser.close();
  }),
);
if (!stills)
  execFileSync(
    "ffmpeg",
    `-loglevel error -y -framerate ${FPS} -i ${frames}/%04d.jpg -framerate ${FPS} -i ${frames}/%04d.png -f s16le -ar 44100 -ac 2 -i ${frames}/son.pcm -filter_complex [0][1]overlay=format=auto -map 2:a -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest`
      .split(" ")
      .concat(output),
  );
console.log(stills ? frames : output);
