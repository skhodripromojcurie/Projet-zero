// Couverture d'un épisode : une image du film, le numéro toujours au même endroit.
//   node tools/video/couverture.mjs image.jpg sortie.jpg <épisode> <titre> [x y largeur] [clarté]
// x, y, largeur : recadrage en 9:16 dans l'image ; clarté : 1 = inchangée.
// Le texte reste dans le carré 3:4 du milieu, seul visible sur la grille du profil.
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const [
  ,
  ,
  input,
  output,
  number,
  title,
  x = "0",
  y = "0",
  w = "0",
  light = "1",
] = process.argv;
if (!title)
  throw new Error("image, sortie, épisode et titre sont obligatoires.");
const url = async (file, type) =>
  `data:${type};base64,${(await readFile(file)).toString("base64")}`;
const font = new URL(
  "../../node_modules/@fontsource/montserrat/files/montserrat-latin-800-normal.woff2",
  import.meta.url,
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
const jpeg = await page.evaluate(
  async ({ image, face, number, title, crop, light }) => {
    await new FontFace("Titre", `url(${face})`)
      .load()
      .then((f) => document.fonts.add(f));
    const picture = new Image();
    picture.src = image;
    await picture.decode();
    const canvas = Object.assign(document.createElement("canvas"), {
      width: 1080,
      height: 1920,
    });
    const ctx = canvas.getContext("2d");
    const width = crop[2] || picture.width;
    ctx.imageSmoothingQuality = "high";
    ctx.filter = `brightness(${light}) contrast(1.06) saturate(1.1)`;
    ctx.drawImage(
      picture,
      crop[0],
      crop[1],
      width,
      (width * 16) / 9,
      0,
      0,
      1080,
      1920,
    );
    ctx.filter = "none";
    const shade = ctx.createLinearGradient(0, 1060, 0, 1500);
    shade.addColorStop(0, "rgba(2,6,14,0)");
    shade.addColorStop(1, "rgba(2,6,14,0.86)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 1060, 1080, 860);
    ctx.textAlign = "center";
    const write = (text, size, y, color, glow) => {
      ctx.font = `${size}px Titre`;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 34;
      ctx.fillStyle = color;
      ctx.fillText(text, 540, y, 960);
    };
    write("PROJET ZÉRO", 46, 1278, "#9fd6ff", "rgba(40,130,255,0.9)");
    write(`ÉPISODE ${number}`, 150, 1422, "#ffffff", "rgba(40,130,255,0.95)");
    write(title.toUpperCase(), 62, 1512, "#d9efff", "rgba(40,130,255,0.9)");
    return canvas.toDataURL("image/jpeg", 0.93).split(",")[1];
  },
  {
    image: await url(input, "image/jpeg"),
    face: await url(font, "font/woff2"),
    number,
    title,
    crop: [x, y, w].map(Number),
    light: Number(light),
  },
);
await writeFile(output, Buffer.from(jpeg, "base64"));
await browser.close();
