// Contrôle des prises avant un tournage : la main d'Adam arrive-t-elle vraiment à ce
// qu'elle tient, ou son bras est-il trop court ?
//   node tools/video/controler-prises.mjs <épisode> [début] [fin] [pas]
// Affiche les instants où le poignet reste à plus de 1,5 cm de sa place.
// Variables : CHROMIUM_PATH, ADRESSE (http://127.0.0.1:5173/Projet-zero/).
import { chromium } from "@playwright/test";

const [, , ep, from = "0", to = "79.5", step = "0.5"] = process.argv;
if (!ep) throw new Error("Indiquer le numéro de l’épisode.");
const base = process.env.ADRESSE ?? "http://127.0.0.1:5173/Projet-zero/";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
const page = await browser.newPage({ viewport: { width: 90, height: 160 } });
page.on("pageerror", (error) => console.error(error.message));
await page.goto(`${base}episode-${ep}.html`);
await page.waitForFunction(() => window.episode, null, { timeout: 90000 });
const short = await page.evaluate(
  async ([ep, from, to, step, base]) => {
    const { samplePov, sampleEpisode = samplePov } = await import(
      `${base}src/${ep === 1 ? "pov" : `ep${ep}`}/timeline.js`
    );
    const { shot } = window.episode;
    // Only the bodies matter here, not the picture.
    shot.pipeline.render = () => {};
    const eye = shot.camera.position;
    const where = (bone) => bone.getWorldPosition(eye.clone());
    const hands = { L: [], R: [] };
    shot.scene.traverse((o) => {
      if (o.name === "hand_l") hands.L.push(o);
      if (o.name === "hand_r") hands.R.push(o);
    });
    const found = [];
    for (let t = from; t <= to + 1e-6; t += step) {
      shot.render(t);
      const goals = sampleEpisode(t).hands;
      for (const side of ["L", "R"]) {
        const goal = goals[side]
          .filter(({ world, weight }) => world && weight > 0.97)
          .at(-1);
        if (!goal) continue;
        const target = eye.clone().set(...goal.target);
        // Of every hand in the scene, his is the one sent there.
        const gap = Math.min(
          ...hands[side].map((hand) => where(hand).distanceTo(target)),
        );
        if (gap > 0.015)
          found.push(
            `${t.toFixed(2)} s, main ${side === "L" ? "gauche" : "droite"} : ${(gap * 100).toFixed(1)} cm`,
          );
      }
    }
    return found;
  },
  [Number(ep), Number(from), Number(to), Number(step), new URL(base).pathname],
);
console.log(short.join("\n") || "Toutes les prises sont atteintes.");
await browser.close();
