import * as THREE from "three";
import { canvasTexture } from "../environments/objects.js";
import { LOOT, REWARDS, weaponPage } from "../rpg/items.js";
import { ADAM_AFTER_EPISODE_6 } from "../rpg/progress.js";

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
    scale: 1.12,
    rows: [
      ["Niveau", "1"],
      ["Classe", "Aucune"],
      ["Profession", "Aucune"],
    ],
  },
  quest: {
    head: "QUÊTE PRINCIPALE",
    title: "LES 72 PREMIÈRES HEURES",
    scale: 1.15,
    dense: 0.66,
    lines: [
      "• Survivre pendant 72 heures.",
      "• Trouver des objets de",
      "   premiers secours.",
    ],
    countdown: true,
  },
  aid: {
    head: "QUÊTE PRINCIPALE",
    title: "LES 72 PREMIÈRES HEURES",
    dense: 0.62,
    lines: ["Objectif accompli :", "Trouver des objets de", "premiers secours"],
  },
  rescue: {
    head: "QUÊTE SECONDAIRE",
    title: "UN ENFANT EN DANGER",
    lines: ["Ramener l’enfant à son père"],
    done: "ACCOMPLIE",
    gain: `+${REWARDS.rescue} XP`,
    bar: "Niveau 1",
    tall: 800,
    dense: 0.66,
  },
  infected: { head: "IDENTIFICATION", title: "Infecté", tall: 340 },
  human: {
    head: "IDENTIFICATION",
    title: "HUMAIN",
    lines: ["Décédé"],
    tall: 470,
    dense: 0.6,
  },
  variant: {
    head: "IDENTIFICATION",
    title: "INFECTÉ",
    lines: [
      "Variante inconnue",
      "",
      "Informations supplémentaires",
      "inaccessibles.",
    ],
    tall: 720,
    dense: 0.62,
  },
  loot: { head: "BUTIN", title: "BUTIN DISPONIBLE", tall: 340, dense: 0.6 },
  effects: {
    head: "BUTIN",
    title: "EFFETS PERSONNELS",
    dense: 0.66,
    tall: 830,
    rows: [
      ["Crédits", String(LOOT.credits)],
      ["Clés de résidence", "1"],
      ["Porte-clés", "avec adresse"],
    ],
  },
  wallet: {
    head: "PORTEFEUILLE",
    title: `+${LOOT.credits} CRÉDITS`,
    rows: [["Solde", `${ADAM_AFTER_EPISODE_6.wallet} crédits`]],
    tall: 530,
    dense: 0.64,
  },
  bar: weaponPage("barre-de-fer"),
  optional: {
    head: "72 PREMIÈRES HEURES",
    title: "OBJECTIF OPTIONNEL ACCOMPLI",
    lines: ["Obtenir une arme de mêlée"],
    tall: 480,
    dense: 0.6,
  },
  kill: {
    head: "COMBAT",
    title: "INFECTÉ ÉLIMINÉ",
    gain: `+${REWARDS.infected} XP`,
    tall: 540,
    dense: 0.55,
  },
  bonus: {
    head: "COMBAT",
    title: "BONUS D’IMPROVISATION",
    lines: ["Élimination environnementale"],
    gain: `+${REWARDS.improvised} XP`,
    tall: 660,
    dense: 0.6,
    lineSize: 64,
  },
  precision: {
    head: "COMBAT",
    title: "BONUS DE PRÉCISION",
    gain: `+${REWARDS.precision} XP`,
    tall: 540,
    dense: 0.6,
  },
  feat: {
    head: "EXPLOIT ACCOMPLI",
    title: "À L’ABRI",
    lines: [
      "Trouver et sécuriser un refuge",
      "après avoir échappé à une",
      "zone envahie.",
    ],
    gain: `+${REWARDS.shelter} XP`,
    tall: 830,
    dense: 0.66,
    lineSize: 54,
  },
  level3: {
    head: "ADAM MOREL",
    title: "NIVEAU SUPÉRIEUR",
    level: "3",
    dense: 0.72,
    foot: [
      "Toutes les caractéristiques ont augmenté.",
      `+${REWARDS.pointsPerLevel} points disponibles`,
    ],
  },
  level: {
    head: "ADAM MOREL",
    title: "NIVEAU SUPÉRIEUR",
    level: "2",
    dense: 0.72,
    foot: [
      "Toutes les caractéristiques ont augmenté.",
      `+${REWARDS.pointsPerLevel} points disponibles`,
    ],
  },
};
const W = 1024;
const H = 900;

// Around the finger the pane bends and brightens, in rings that die out.
const ripple = {
  uTouch: { value: new THREE.Vector3(0.5, 0.5, 0) },
  uClock: { value: 0 },
};
function yieldToTouch(material) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, ripple);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 uTouch; uniform float uClock;",
      )
      .replace(
        "#include <map_fragment>",
        `vec2 away = (vMapUv - uTouch.xy) * vec2(1.0, ${(H / W).toFixed(3)});
        float far = length(away);
        float ring = sin(far * 75.0 - uClock * 17.0) * exp(-far * 9.0) * uTouch.z;
        vec4 pane = texture2D(map, vMapUv + away / max(far, 0.001) * ring * 0.016);
        diffuseColor *= pane;
        float halo = exp(-far * far * 60.0) * uTouch.z;
        diffuseColor.rgb += vec3(0.25, 0.6, 0.75) * (halo * 0.24 + max(ring, 0.0) * 0.17);
        diffuseColor.a = clamp(diffuseColor.a + 0.18 * halo + 0.1 * max(ring, 0.0), 0.0, 1.0) * step(0.01, pane.a);`,
      );
  };
  return material;
}

const clock = (seconds) =>
  [seconds / 3600, (seconds / 60) % 60, seconds % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":");

/** `value`: seconds left for a countdown, 0–1 for a bar of experience. */
function paint(ctx, page, value) {
  ctx.clearRect(0, 0, W, 900);
  // A label rather than a window: only the top of the pane is drawn.
  const H = page.tall ?? 900;
  ctx.fillStyle = page.dense
    ? `rgba(7,40,58,${page.dense})`
    : "rgba(10,60,84,0.42)";
  const k = page.scale ?? 1;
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
  line("◈  SYSTÈME", 125, 36 * Math.min(k, 1.12), "#7fdcff", 500);
  line(page.head, 125, 32 * Math.min(k, 1.12), "#7fdcff", 400, "right");
  ctx.fillStyle = "rgba(127,220,255,0.5)";
  ctx.fillRect(90, 165, W - 180, 3);
  line(page.title, 280, 66, "#f0fcff", 600, page.level ? "center" : "left");
  if (page.tag) {
    line(page.tag, 350, 42, page.accent, 600);
    line(page.note, 350, 42, "#c4ecf8", 400, "right");
  }
  if (page.gain)
    line(page.gain, H - (page.bar ? 235 : 90), 130, "#f0fcff", 600);
  if (page.done) line(page.done, H - 245, 50, "#8df0c4", 600, "right");
  if (page.bar) {
    // How full it is, never out of how much.
    line(page.bar, H - 135, 44, "#9bdcf0", 500);
    ctx.fillStyle = "rgba(127,220,255,0.2)";
    ctx.fillRect(90, H - 108, W - 180, 30);
    ctx.shadowColor = "#7fdcff";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#a9ecff";
    ctx.fillRect(90, H - 108, (W - 180) * value, 30);
    ctx.shadowBlur = 0;
  }
  if (page.level) {
    ctx.shadowColor = "#7fdcff";
    ctx.shadowBlur = 20;
    line(page.level, 655, 390, "#b9dfec", 600, "center");
    ctx.shadowBlur = 0;
    line(page.foot[0], 750, 50, "#eafaff", 500, "center");
    line(page.foot[1], 826, 62, "#ffffff", 700, "center");
  }
  page.lines?.forEach((text, i) =>
    line(
      text,
      385 + 15 * (k === 1) + i * 78 * k,
      page.lineSize ?? 56 * k,
      k > 1 || page.lineSize ? "#dcf5fd" : "#c4ecf8",
    ),
  );
  const first = page.tag ? 470 : 430;
  page.rows?.forEach(([label, value], i) => {
    line(label, first + i * 130, 56 * k, "#9bdcf0");
    line(value, first + i * 130, 64 * k, "#f0fcff", 600, "right");
    ctx.fillStyle = "rgba(127,220,255,0.25)";
    ctx.fillRect(90, first + 32 + i * 130, W - 180, 2);
  });
  if (page.countdown) line(clock(value), 790, 132, "#9fd3e6", 300, "center");
}

export function createPanel() {
  const texture = canvasTexture(W, H, () => {});
  const ctx = texture.image.getContext("2d");
  let painted = "";
  const material = yieldToTouch(
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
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
    /** at: the finger, in the frame of the pane; null when nothing touches. */
    touch(at, { amount, time } = {}) {
      if (!at) return void ripple.uTouch.value.setZ(0);
      ripple.uTouch.value.set(
        at.x / 0.36 + 0.5,
        at.y / (0.36 * (H / W)) + 0.5,
        amount,
      );
      ripple.uClock.value = time;
    },
    set(name, visibility, burst, value, size = 1) {
      const page = PAGES[name];
      const key = page.countdown || page.bar ? `${name}${value}` : name;
      if (key !== painted) {
        paint(ctx, page, value);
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
