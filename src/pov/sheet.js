import * as THREE from "three";
import { canvasTexture } from "../environments/objects.js";
import { STAT_IDS, STATS } from "../rpg/character.js";
import { FIRST, H, ROW, SHEET, W } from "./sheet-plan.js";

// The character sheet: a taller pane than the notices, for any character of
// the series. Drawn from the data of src/rpg/character.js.
const BLUE = "#7fdcff";
const PALE = "#f0fcff";
const tint = (colour, opacity) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${opacity})`;
};

function paint(ctx, { sheet, gains, selected, spent, ask, told, choice }) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "rgba(7,38,55,0.76)";
  ctx.fillRect(24, 24, W - 48, H - 48);
  // The head of the pane is denser: a light behind it must not cross the name.
  const head = ctx.createLinearGradient(0, 24, 0, 330);
  head.addColorStop(0, "rgba(7,38,55,0.9)");
  head.addColorStop(0.8, "rgba(7,38,55,0.9)");
  head.addColorStop(1, "rgba(7,38,55,0)");
  ctx.fillStyle = head;
  ctx.fillRect(24, 24, W - 48, 306);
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
  const write = (text, x, y, size, colour, weight = 400, align = "left") => {
    ctx.font = `${weight} ${size}px Inter, "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = colour;
    ctx.textAlign = align;
    ctx.fillText(text, x, y, W - 150);
    return ctx.measureText(text).width;
  };
  const rule = (y, opacity = 0.4) => {
    ctx.fillStyle = tint(BLUE, opacity);
    ctx.fillRect(74, y, W - 148, 2);
  };
  write("◈  SYSTÈME", 74, 98, 36, BLUE, 500);
  write("FICHE DE PERSONNAGE", W - 74, 98, 32, BLUE, 400, "right");
  rule(126);
  write(sheet.name.toUpperCase(), 74, 205, 64, PALE, 600);
  write(`NIVEAU ${sheet.level}`, W - 74, 205, 52, PALE, 600, "right");
  const none = "Aucune";
  write(`Classe : ${sheet.class ?? none}`, 74, 266, 40, "#a8dff0");
  write(
    `Profession : ${sheet.profession ?? none}`,
    W - 74,
    266,
    40,
    "#a8dff0",
    400,
    "right",
  );
  rule(300);
  STAT_IDS.forEach((id, i) => {
    const y = FIRST + i * ROW;
    const on = selected === id;
    if (on) {
      ctx.fillStyle = tint(BLUE, 0.2);
      ctx.fillRect(50, y - 58, W - 100, 78);
      ctx.fillStyle = BLUE;
      ctx.fillRect(50, y - 58, 9, 78);
    }
    const colour = on ? "#ffffff" : selected ? "#9cc9d8" : "#c9ecf7";
    write(STATS[id].name, 84, y, 55, colour, on ? 600 : 400);
    const fresh = spent[id] ?? 0;
    const width = write(
      String(sheet.stats[id]),
      W - 84,
      y,
      64,
      fresh ? "#8df0c4" : PALE,
      600,
      "right",
    );
    const gain = gains[i] ?? 0;
    if (gain > 0)
      write(
        "+1",
        W - 112 - width,
        y - 2,
        46,
        tint("#8df0c4", gain),
        600,
        "right",
      );
  });
  const foot = FIRST + 6 * ROW - 34;
  rule(foot);
  write("Points disponibles", 84, foot + 66, 50, "#c9ecf7");
  write(
    String(sheet.freePoints),
    W - 84,
    foot + 70,
    70,
    sheet.freePoints ? "#ffffff" : "#7fa9b8",
    700,
    "right",
  );
  if (ask > 0) {
    ctx.fillStyle = tint(BLUE, 0.16 * ask);
    ctx.fillRect(50, foot + 104, W - 100, 200);
    const y = foot + 184;
    write(
      "CONFIRMER LA RÉPARTITION ?",
      W / 2,
      y,
      52,
      tint(PALE, ask),
      600,
      "center",
    );
    for (const [text, x, lit] of [
      ["Oui", W / 2 - 150, choice],
      ["Non", W / 2 + 150, 0],
    ]) {
      if (lit > 0) {
        ctx.fillStyle = tint(BLUE, 0.45 * lit * ask);
        ctx.fillRect(x - 100, y + 34, 200, 70);
      }
      write(text, x, y + 86, 50, tint(PALE, ask), 500, "center");
    }
  } else if (selected && told > 0) {
    write(
      STATS[selected].name.toUpperCase(),
      84,
      foot + 158,
      46,
      tint(BLUE, told),
      600,
    );
    STATS[selected].effect.forEach((text, i) =>
      write(text, 84, foot + 218 + i * 58, 48, tint("#dcf5fd", told)),
    );
  }
}

export function createSheet(scene) {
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
  mesh.name = "Fiche de personnage";
  mesh.renderOrder = 6;
  const light = new THREE.PointLight("#5fd2ff", 0, 1.8, 2);
  light.position.set(0, 0.05, 0.2);
  mesh.add(light);
  scene.add(mesh);
  let painted = "";
  return {
    mesh,
    /**
     * state: null, or { at, facing, opacity, glow, ...content }. The content is
     * painted again only when it changes, in steps too small to be seen.
     */
    set(state) {
      mesh.visible = Boolean(state) && state.opacity > 0.001;
      light.intensity = 0;
      if (!mesh.visible) return;
      const { at, facing, opacity, glow, ...content } = state;
      const round = (v) => Math.round(v * 24) / 24;
      const drawn = {
        ...content,
        gains: content.gains.map(round),
        ask: round(content.ask),
        told: round(content.told),
        choice: round(content.choice),
      };
      const key = JSON.stringify(drawn);
      if (key !== painted) {
        paint(ctx, drawn);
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
