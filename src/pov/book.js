import * as THREE from "three";
import { canvasTexture } from "../environments/objects.js";
import { ITEMS, RARITIES } from "../rpg/items.js";
import { headcount, WORLD } from "../rpg/progress.js";
import { SHEET } from "./sheet-plan.js";

// The System as a book of pages: its menu, a skill, an object, the quest and
// the state of the world. Same light and same frame as the character sheet.
const W = 1024;
const H = 1210;
const BLUE = "#7fdcff";
const PALE = "#f0fcff";
const tint = (colour, opacity) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${opacity})`;
};
export const MENU_ITEMS = [
  "Personnage",
  "Caractéristiques",
  "Compétences",
  "Équipement",
  "Quêtes",
  "Portefeuille",
  "Rapport mondial",
];
const FIRST = 262;
const ROW = 102;
/** Height of a line of the menu above the middle of the pane, in metres. */
export const menuHeight = (i) =>
  ((H / 2 - (FIRST - 18 + ROW * i)) / H) * SHEET.height;

const clock = (seconds) =>
  [seconds / 3600, (seconds / 60) % 60, seconds % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":");

function tools(ctx, dark) {
  const write = (text, x, y, size, colour, weight = 400, align = "left") => {
    ctx.font = `${weight} ${size}px Inter, "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = colour;
    ctx.textAlign = align;
    ctx.fillText(text, x, y, W - 148);
    return ctx.measureText(text).width;
  };
  const rule = (y, opacity = 0.35) => {
    ctx.fillStyle = tint(BLUE, opacity);
    ctx.fillRect(74, y, W - 148, 2);
  };
  const frame = (head) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = `rgba(${dark ? "3,16,25,0.93" : "7,38,55,0.8"})`;
    ctx.fillRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = tint("#78dcff", 0.55);
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = "#bff2ff";
    ctx.lineWidth = 9;
    for (const [x, y, sx, sy] of [
      [24, 24, 1, 1],
      [W - 24, 24, -1, 1],
      [24, H - 24, 1, -1],
      [W - 24, H - 24, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x + sx * 64, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + sy * 64);
      ctx.stroke();
    }
    write("◈  SYSTÈME", 74, 98, 36, BLUE, 500);
    write(head, W - 74, 98, 32, BLUE, 400, "right");
    rule(126);
  };
  const paragraph = (lines, y, size = 50, step = 66, colour = "#dcf5fd") =>
    lines.forEach((text, i) => write(text, 74, y + i * step, size, colour));
  const row = (label, value, y, colour = PALE) => {
    write(label, 74, y, 50, "#9bdcf0");
    write(value, W - 74, y, 56, colour, 600, "right");
    rule(y + 30, 0.22);
  };
  return { write, rule, frame, paragraph, row };
}

function padlock(ctx, x, y) {
  ctx.strokeStyle = tint("#9cc9d8", 0.55);
  ctx.fillStyle = tint("#9cc9d8", 0.55);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y - 22, 13, Math.PI, 0);
  ctx.stroke();
  ctx.fillRect(x - 20, y - 22, 40, 30);
}

const PAGES = {
  menu(ctx, { selected }) {
    const { write, rule, frame } = tools(ctx);
    frame("MENU PRINCIPAL");
    MENU_ITEMS.forEach((name, i) => {
      const y = FIRST + i * ROW;
      const on = selected === i;
      if (on) {
        ctx.fillStyle = tint(BLUE, 0.2);
        ctx.fillRect(50, y - 64, W - 100, 90);
        ctx.fillStyle = BLUE;
        ctx.fillRect(50, y - 64, 9, 90);
      }
      write(name, 90, y, 60, on ? "#ffffff" : "#b9e2ef", on ? 600 : 400);
      write("›", W - 90, y, 62, tint(BLUE, on ? 1 : 0.5), 400, "right");
      rule(y + 36, 0.16);
    });
    // Two more that do not open, and do not say why.
    for (const i of [7, 8]) {
      const y = FIRST + i * ROW;
      write("– – – – –", 90, y, 52, tint("#9cc9d8", 0.45));
      padlock(ctx, W - 104, y);
    }
  },
  skill(ctx, { told }) {
    const { write, rule, frame, paragraph, row } = tools(ctx);
    frame("COMPÉTENCES");
    write("IDENTIFICATION", 74, 222, 78, PALE, 600);
    const { label, colour } = RARITIES.commun;
    row("Rareté", label[0] + label.slice(1).toLowerCase(), 332, colour);
    row("Maîtrise", "Débutant", 436);
    row("Coût", "Aucun", 540);
    paragraph(
      ["Permet d’obtenir des informations", "élémentaires sur une cible."],
      662,
    );
    rule(786, 0.3);
    // What he had not understood yet.
    ctx.fillStyle = tint(BLUE, 0.14 * told);
    ctx.fillRect(50, 818, W - 100, 262);
    ctx.fillStyle = tint(BLUE, 0.9 * told);
    ctx.fillRect(50, 818, 7, 262);
    paragraph(
      [
        "L’efficacité progresse avec",
        "le niveau et la maîtrise",
        "de la compétence.",
      ],
      896,
      54,
      72,
      told > 0.5 ? "#ffffff" : "#c4ecf8",
    );
  },
  item(ctx, { told, worn }) {
    const { write, frame, row } = tools(ctx);
    const item = ITEMS["barre-de-fer"];
    const { label, colour } = RARITIES[item.rarity];
    frame("ÉQUIPEMENT");
    write(item.name, 74, 222, 78, PALE, 600);
    // Seen from the side: a perforated upright.
    ctx.save();
    ctx.translate(W / 2, 348);
    ctx.rotate(-0.05);
    ctx.fillStyle = "#6a6f73";
    ctx.fillRect(-400, -24, 800, 48);
    ctx.fillStyle = "rgba(122,66,34,0.55)";
    for (const [x, w] of [
      [-392, 90],
      [-120, 60],
      [210, 130],
    ])
      ctx.fillRect(x, -24, w, 48);
    ctx.fillStyle = "rgba(4,22,32,0.95)";
    for (let i = 0; i < 15; i++) ctx.fillRect(-378 + i * 53, -8, 27, 16);
    ctx.restore();
    row("Rareté", label[0] + label.slice(1).toLowerCase(), 490, colour);
    row("Type", item.category, 600);
    row("Dégâts", item.damage.join("–"), 710);
    row("Niveau requis", String(item.level), 820);
    const [now, max] = worn;
    row("Durabilité", `${now}/${max}`, 960, told > 0.5 ? "#ffc58a" : PALE);
    ctx.fillStyle = tint(BLUE, 0.18);
    ctx.fillRect(74, 1018, W - 148, 26);
    ctx.fillStyle = told > 0.5 ? "#ffb26b" : "#a9ecff";
    ctx.fillRect(74, 1018, ((W - 148) * now) / max, 26);
  },
  quest(ctx, { left }) {
    const { write, rule, frame } = tools(ctx);
    frame("QUÊTE PRINCIPALE");
    write("LES 72 PREMIÈRES HEURES", 74, 212, 62, PALE, 600);
    write(clock(left), W / 2, 370, 138, "#a9dcee", 300, "center");
    write("Temps restant", W / 2, 428, 42, "#9bdcf0", 400, "center");
    rule(470);
    const goal = (lines, state, y, done) => {
      lines.forEach((text, i) => write(text, 74, y + 62 * i, 50, "#dcf5fd"));
      write(
        state,
        74,
        y + 62 * lines.length + 4,
        46,
        done ? "#8df0c4" : "#ffd08f",
        600,
      );
    };
    goal(["Survivre pendant 72 heures"], "En cours", 552);
    goal(
      ["Récupérer du matériel de premiers", "secours"],
      "Accompli",
      704,
      true,
    );
    rule(868, 0.25);
    write("Objectif optionnel découvert", 74, 924, 40, "#9bdcf0");
    goal(["Récupérer une arme de mêlée"], "Accompli", 988, true);
    write(
      "Récompenses supplémentaires selon la performance.",
      74,
      1132,
      36,
      "#9bdcf0",
    );
  },
  report(ctx, { shown }) {
    const { write, rule, frame } = tools(ctx, true);
    frame("JOUR " + WORLD.day);
    write("RAPPORT MONDIAL", 74, 222, 78, PALE, 600);
    write("Population de référence", 74, 300, 44, tint("#9bdcf0", shown[0]));
    write(
      `${(WORLD.reference / 1e9).toLocaleString("fr-FR")} milliards`,
      W - 74,
      300,
      48,
      tint(PALE, shown[0]),
      600,
      "right",
    );
    rule(338);
    const groups = [
      ["alive", "Survivants non infectés", "#bfeaf8", "#8fd8f0"],
      ["infected", "Population infectée", "#ff9a78", "#e0603f"],
      ["dead", "Décédés", "#b6bcc0", "#7f888e"],
    ];
    // One line for everybody, cut in three.
    let x = 74;
    const wide = W - 148;
    ctx.fillStyle = tint(BLUE, 0.1);
    ctx.fillRect(74, 386, wide, 56);
    groups.forEach(([id, , , colour], i) => {
      const share = wide * WORLD.shares[id];
      ctx.fillStyle = colour;
      ctx.fillRect(x + 2, 386, Math.max(0, share * shown[i + 1] - 4), 56);
      x += share;
    });
    groups.forEach(([id, label, colour], i) => {
      const y = 560 + i * 212;
      const k = shown[i + 1];
      if (k <= 0) return;
      const count = headcount(id);
      const text =
        count >= 1e9
          ? `${(count / 1e9).toLocaleString("fr-FR", { minimumFractionDigits: 2 })} milliards`
          : `${Math.round(count / 1e6)} millions`;
      write(label, 74, y, 46, tint("#c4ecf8", k));
      write(
        `${Math.round(100 * WORLD.shares[id])} %`,
        W - 74,
        y,
        46,
        tint("#c4ecf8", k),
        500,
        "right",
      );
      write(text, 74, y + 92, 88, tint(colour, k), 600);
      if (i < 2) rule(y + 134, 0.2 * k);
    });
  },
};

export function createBook(scene) {
  const texture = canvasTexture(W, H, () => {});
  texture.anisotropy = 4;
  const ctx = texture.image.getContext("2d");
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(SHEET.width, SHEET.height),
    material,
  );
  mesh.name = "Pages du Système";
  mesh.renderOrder = 6;
  const light = new THREE.PointLight("#5fd2ff", 0, 1.8, 2);
  light.position.set(0, 0.05, 0.2);
  mesh.add(light);
  scene.add(mesh);
  let painted = "";
  return {
    mesh,
    /** state: null, or { page, at, facing, opacity, glow, ...content }. */
    set(state) {
      mesh.visible = Boolean(state) && state.opacity > 0.001;
      light.intensity = 0;
      if (!mesh.visible) return;
      const { page, at, facing, opacity, glow, ...content } = state;
      const round = (v) =>
        typeof v === "number" && !Number.isInteger(v)
          ? Math.round(v * 24) / 24
          : v;
      const drawn = Object.fromEntries(
        Object.entries(content).map(([id, v]) => [
          id,
          Array.isArray(v) ? v.map(round) : round(v),
        ]),
      );
      const key = page + JSON.stringify(drawn);
      if (key !== painted) {
        PAGES[page](ctx, drawn);
        texture.needsUpdate = true;
        painted = key;
      }
      mesh.position.set(...at);
      mesh.rotation.set(facing.pitch, Math.PI + facing.yaw, 0, "YXZ");
      mesh.scale.set(1, 0.04 + 0.96 * opacity, 1);
      material.opacity = opacity;
      material.color.setScalar(0.74 + 0.45 * glow);
      light.intensity = opacity * (0.05 + 0.12 * glow);
    },
  };
}
