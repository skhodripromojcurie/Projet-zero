import * as THREE from "three";
import { canvasTexture } from "./objects.js";
import { seeded } from "../characters/adam-parts.js";

// Adam's first weapon: the upright of an old shelving unit. Its own frame runs
// along +y; the origin is where the right hand holds it.
export const BAR = { length: 0.84, below: 0.13, width: 0.03, depth: 0.021 };

const up = new THREE.Vector3(0, 1, 0);
const axis = new THREE.Vector3();
const side = new THREE.Vector3();
const inHand = new THREE.Quaternion();
const frame = new THREE.Matrix4();

/** Lays the bar at `at` along `dir`; `held` 1: its wide face against the palm. */
export function layBar(bar, { at, dir, across, held = 1 }) {
  bar.position.set(...at);
  bar.quaternion.setFromUnitVectors(up, axis.set(...dir));
  if (!across || !held) return;
  side.set(...across);
  side.addScaledVector(axis, -side.dot(axis)).normalize();
  frame.makeBasis(side, axis, side.clone().cross(axis));
  bar.quaternion.slerp(inHand.setFromRotationMatrix(frame), held);
}

function rustTexture() {
  const random = seeded(207);
  return canvasTexture(128, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#4b4e50";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const v = random();
      ctx.fillStyle = `rgba(${v > 0.5 ? "120,122,124" : "22,24,26"},${0.1 + 0.2 * random()})`;
      ctx.fillRect(
        random() * w,
        random() * h,
        1 + random() * 3,
        2 + random() * 9,
      );
    }
    for (let i = 0; i < 60; i++) {
      const y = (random() < 0.5 ? random() ** 2 : 1 - random() ** 2) * h;
      const x = random() * w;
      const r = 6 + random() * 34;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(
        0,
        `rgba(${110 + 40 * random()},${54 + 14 * random()},26,0.75)`,
      );
      g.addColorStop(1, "rgba(96,48,24,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    ctx.strokeStyle = "rgba(190,192,192,0.5)";
    for (let i = 0; i < 34; i++) {
      ctx.lineWidth = 0.6 + random();
      ctx.beginPath();
      const x = random() * w;
      const y = random() * h;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (random() - 0.5) * 70, y + (random() - 0.5) * 120);
      ctx.stroke();
    }
    // Slots where the shelves used to hook.
    ctx.fillStyle = "#0b0c0d";
    for (let y = 30; y < h - 20; y += 46) ctx.fillRect(w / 2 - 9, y, 18, 24);
  });
}

export function createIronBar(parent) {
  const root = new THREE.Group();
  root.name = "Barre de fer";
  const { length, below, width, depth } = BAR;
  const geometry = new THREE.BoxGeometry(width, length, depth, 3, 42, 2);
  const at = geometry.attributes.position;
  const random = seeded(12);
  const torn = Array.from({ length: 32 }, () => random());
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i);
    const u = y / length + 0.5;
    // Slightly bent, and torn rather than cut at both ends.
    at.setX(i, at.getX(i) + 0.009 * Math.sin(u * Math.PI));
    at.setZ(i, at.getZ(i) + 0.012 * Math.max(0, u - 0.82) ** 1.2);
    if (Math.abs(u - 0.5) > 0.499)
      at.setY(i, y - Math.sign(y) * 0.02 * torn[i % 32]);
  }
  geometry.translate(0, length / 2 - below, 0);
  geometry.computeVertexNormals();
  const map = rustTexture();
  const steel = new THREE.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.6,
    roughness: 0.55,
    metalness: 0.65,
  });
  const bar = new THREE.Mesh(geometry, steel);
  bar.castShadow = bar.receiveShadow = true;
  root.add(bar);
  // What is left of a bracket, near the far end.
  const lug = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.045, 0.034), steel);
  lug.position.set(0.012, length - below - 0.09, 0.024);
  lug.rotation.x = 0.35;
  lug.castShadow = true;
  root.add(lug);
  parent.add(root);
  return root;
}
