import * as THREE from "three";
import { canvasTexture } from "../environments/objects.js";
import { REWARDS, weaponPage } from "../rpg/items.js";

// The System, seen by Adam: a pane of light at arm's length. The XP needed for
// the next level is never shown: the bible keeps thresholds hidden.
export const PAGES = {
  welcome: {
    head: "CONNEXION ÉTABLIE",
    title: "INITIALISATION TERMINÉE",
    lines: ["Bienvenue, survivant."],
  },
  profile: {
    head: "IDENTIFICATION",
    title: "ADAM MOREL",
    rows: [
      ["Niveau", "1"],
      ["Classe", "Aucune"],
      ["Profession", "Aucune"],
    ],
  },
  quest: {
    head: "QUÊTE PRINCIPALE",
    title: "LES 72 PREMIÈRES HEURES",
    lines: [
      "•  Survivre pendant 72 heures.",
      "•  Trouver des objets de",
      "    premiers secours.",
    ],
    countdown: true,
  },
  infected: { head: "IDENTIFICATION", title: "Infecté", tall: 340 },
  bar: weaponPage("barre-de-fer"),
  optional: {
    head: "72 PREMIÈRES HEURES",
    title: "OBJECTIF OPTIONNEL ACCOMPLI",
    lines: ["Obtenir une arme de mêlée"],
    tall: 480,
  },
  kill: {
    head: "COMBAT",
    title: "INFECTÉ ÉLIMINÉ",
    gain: `+${REWARDS.infected} XP`,
    tall: 540,
  },
  bonus: {
    head: "COMBAT",
    title: "BONUS D’IMPROVISATION",
    lines: ["Élimination environnementale"],
    gain: `+${REWARDS.improvised} XP`,
    tall: 660,
  },
  level: {
    head: "ADAM MOREL",
    title: "NIVEAU SUPÉRIEUR",
    level: "2",
    foot: [
      "Toutes les caractéristiques ont augmenté.",
      `+${REWARDS.pointsPerLevel} points disponibles`,
    ],
  },
};
const W = 1024;
const H = 900;

const clock = (seconds) =>
  [seconds / 3600, (seconds / 60) % 60, seconds % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":");

function paint(ctx, page, countdown) {
  ctx.clearRect(0, 0, W, 900);
  // A label rather than a window: only the top of the pane is drawn.
  const H = page.tall ?? 900;
  ctx.fillStyle = "rgba(10,60,84,0.42)";
  ctx.fillRect(30, 30, W - 60, H - 60);
  // Equipment wears the colour of its rarity.
  ctx.strokeStyle = page.accent ?? "rgba(120,220,255,0.55)";
  ctx.lineWidth = page.accent ? 6 : 3;
  ctx.strokeRect(30, 30, W - 60, H - 60);
  ctx.strokeStyle = page.accent ?? "#bff2ff";
  ctx.lineWidth = 9;
  for (const [x, y, sx, sy] of [
    [30, 30, 1, 1],
    [W - 30, 30, -1, 1],
    [30, H - 30, 1, -1],
    [W - 30, H - 30, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x + sx * 70, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + sy * 70);
    ctx.stroke();
  }
  const line = (text, y, size, color, weight = 400, align = "left") => {
    ctx.font = `${weight} ${size}px Inter, "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    const x = { left: 90, right: W - 90, center: W / 2 }[align];
    ctx.fillText(text, x, y, W - 180);
  };
  line("◈  SYSTÈME", 125, 36, "#7fdcff", 500);
  line(page.head, 125, 32, "#7fdcff", 400, "right");
  ctx.fillStyle = "rgba(127,220,255,0.5)";
  ctx.fillRect(90, 165, W - 180, 3);
  line(page.title, 280, 66, "#f0fcff", 600, page.level ? "center" : "left");
  if (page.tag) {
    line(page.tag, 350, 42, page.accent, 600);
    line(page.note, 350, 42, "#c4ecf8", 400, "right");
  }
  if (page.gain) line(page.gain, H - 90, 130, "#f0fcff", 600);
  if (page.level) {
    ctx.shadowColor = "#7fdcff";
    ctx.shadowBlur = 60;
    line(page.level, 660, 400, "#ffffff", 600, "center");
    ctx.shadowBlur = 0;
    line(page.foot[0], 750, 44, "#c4ecf8", 400, "center");
    line(page.foot[1], 825, 56, "#f0fcff", 600, "center");
  }
  page.lines?.forEach((text, i) => line(text, 400 + i * 78, 56, "#c4ecf8"));
  const first = page.tag ? 470 : 430;
  page.rows?.forEach(([label, value], i) => {
    line(label, first + i * 130, 56, "#9bdcf0");
    line(value, first + i * 130, 64, "#f0fcff", 600, "right");
    ctx.fillStyle = "rgba(127,220,255,0.25)";
    ctx.fillRect(90, first + 32 + i * 130, W - 180, 2);
  });
  if (page.countdown)
    line(clock(countdown), 780, 150, "#f0fcff", 300, "center");
}

export function createPanel() {
  const texture = canvasTexture(W, H, () => {});
  const ctx = texture.image.getContext("2d");
  let painted = "";
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.36 * (H / W)),
    material,
  );
  mesh.name = "Interface du Système";
  mesh.renderOrder = 5;
  const light = new THREE.PointLight("#5fd2ff", 0, 1.8, 2);
  // Above the text and towards his eyes: it must light the hand, not burn it.
  light.position.set(-0.06, 0.12, 0.16);
  mesh.add(light);
  return {
    mesh,
    set(name, visibility, burst, countdown, size = 1) {
      const page = PAGES[name];
      const key = page.countdown ? `${name}${countdown}` : name;
      if (key !== painted) {
        paint(ctx, page, countdown);
        texture.needsUpdate = true;
        painted = key;
      }
      mesh.visible = visibility > 0.001;
      material.opacity = visibility;
      material.color.setScalar(1.05 + 2.2 * burst);
      mesh.scale.set(1 + 0.12 * burst, 0.04 + 0.96 * visibility, 1);
      if (size !== 1) mesh.scale.multiplyScalar(size);
      light.intensity = visibility * (0.05 + 0.22 * burst);
    },
  };
}
