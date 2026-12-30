import * as THREE from "three";
import { canvasTexture } from "../environments/objects.js";

// The System, seen by Adam: a pane of light at arm's length.
export function createPanel(config) {
  const texture = canvasTexture(1024, 900, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(10,60,84,0.42)";
    ctx.fillRect(30, 30, w - 60, h - 60);
    ctx.strokeStyle = "rgba(120,220,255,0.55)";
    ctx.lineWidth = 3;
    ctx.strokeRect(30, 30, w - 60, h - 60);
    ctx.strokeStyle = "#bff2ff";
    ctx.lineWidth = 9;
    for (const [x, y, sx, sy] of [
      [30, 30, 1, 1],
      [w - 30, 30, -1, 1],
      [30, h - 30, 1, -1],
      [w - 30, h - 30, -1, -1],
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
      ctx.fillText(text, align === "right" ? w - 90 : 90, y);
    };
    line("◈  SYSTÈME", 120, 34, "#7fdcff", 500);
    line("CONNEXION ÉTABLIE", 120, 28, "#7fdcff", 400, "right");
    line(config.title, 250, 58, "#f0fcff", 500);
    line(config.message, 325, 40, "#c4ecf8");
    ctx.fillStyle = "rgba(127,220,255,0.5)";
    ctx.fillRect(90, 385, w - 180, 3);
    line("ADAM MOREL", 460, 40, "#f0fcff", 600);
    line("NIVEAU 1", 460, 40, "#f0fcff", 500, "right");
    ctx.fillStyle = "rgba(127,220,255,0.25)";
    ctx.fillRect(90, 495, w - 180, 12);
    ctx.fillStyle = "#9fe8ff";
    ctx.fillRect(90, 495, 14, 12);
    line("NOUVELLE QUÊTE", 620, 30, "#7fdcff", 500);
    line(config.quest, 690, 46, "#f0fcff", 500);
    line(`Récompense : ${config.reward} XP`, 770, 36, "#d9c48f");
  });
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.36 * (900 / 1024)),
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
    set(visibility, burst) {
      mesh.visible = visibility > 0.001;
      material.opacity = visibility;
      material.color.setScalar(1.05 + 2.2 * burst);
      mesh.scale.set(1 + 0.12 * burst, 0.04 + 0.96 * visibility, 1);
      light.intensity = visibility * (0.05 + 0.22 * burst);
    },
  };
}
