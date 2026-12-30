import * as THREE from "three";
import { noise } from "../animations/curves.js";

/** Tiling height map of skin: small cells between fine creases, about 1 mm. */
function skinGrain(size = 512, cells = 26) {
  const canvas = Object.assign(document.createElement("canvas"), {
    width: size,
    height: size,
  });
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);
  const point = (x, y) => {
    const i = ((x + cells) % cells) + ((y + cells) % cells) * cells;
    return [
      x + 0.5 + 0.42 * noise(i * 7.31, 3),
      y + 0.5 + 0.42 * noise(i * 5.17, 8),
    ];
  };
  const points = [];
  for (let y = -1; y <= cells; y++)
    for (let x = -1; x <= cells; x++) points.push(point(x, y));
  const row = cells + 2;
  for (let py = 0; py < size; py++)
    for (let px = 0; px < size; px++) {
      const x = (px / size) * cells;
      const y = (py / size) * cells;
      let near = 9;
      let next = 9;
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 3; i++) {
          const [a, b] = points[(Math.floor(y) + j) * row + Math.floor(x) + i];
          // Longer along the finger than across it.
          const d = Math.hypot((a - x) * 1.25, (b - y) * 0.85);
          if (d < near) [near, next] = [d, near];
          else if (d < next) next = d;
        }
      const height = 255 * Math.min(1, 0.35 + 1.6 * (next - near));
      const k = 4 * (py * size + px);
      image.data[k] = image.data[k + 1] = image.data[k + 2] = height;
      image.data[k + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.setScalar(52);
  texture.anisotropy = 8;
  return texture;
}

/**
 * His hands fill the frame: bring out the creases, knuckles and veins that are
 * already painted on them, and give the surface a grain. Shape is untouched.
 */
export function detailHands(root) {
  root.traverse((object) => {
    const material = object.material;
    if (material?.name !== "Adam_Morel.body" || !material.map) return;
    const { image } = material.map;
    const canvas = Object.assign(document.createElement("canvas"), {
      width: image.width,
      height: image.height,
    });
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);
    // The two hands sit side by side at the bottom of the map.
    const [x, y, w, h] = [0.355, 0.795, 0.41, 0.205].map(
      (v) => v * image.width,
    );
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.filter = "contrast(1.4) saturate(0.82) brightness(0.93)";
    ctx.drawImage(image, 0, 0);
    ctx.restore();
    const map = material.map.clone();
    map.image = canvas;
    map.anisotropy = 8;
    map.needsUpdate = true;
    object.material = material.clone();
    Object.assign(object.material, {
      map,
      bumpMap: skinGrain(),
      bumpScale: 0.35,
    });
  });
}
