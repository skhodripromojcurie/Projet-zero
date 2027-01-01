import * as THREE from "three";
import { darkHair } from "./surface.js";
import { seeded } from "./adam-parts.js";

// Hair cards read as a helmet: this lays thin strands over them, combed away
// from the crown, that break the outline and fall over the hairline.
const SEGMENTS = 3;
const ACROSS = 40;
const DOWN = 24;

const cell = (d) => {
  const across = Math.floor(
    ((Math.atan2(d.x, d.z) / Math.PI + 1) / 2) * ACROSS,
  );
  const down = Math.floor(
    (Math.acos(THREE.MathUtils.clamp(d.y, -1, 1)) / Math.PI) * DOWN,
  );
  return (across % ACROSS) + ACROSS * Math.min(DOWN - 1, down);
};

/** Mean colour of the opaque part of a hair texture, in linear light. */
function hairColour({ map, color }) {
  const mean = color.clone();
  if (!map?.image) return mean;
  const size = 48;
  const canvas = Object.assign(document.createElement("canvas"), {
    width: size,
    height: size,
  });
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(map.image, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  const sum = [0, 0, 0, 0];
  for (let i = 0; i < data.length; i += 4) {
    for (let k = 0; k < 3; k++) sum[k] += data[i + k] * data[i + 3];
    sum[3] += data[i + 3];
  }
  if (!sum[3]) return mean;
  return new THREE.Color()
    .setRGB(
      ...sum.slice(0, 3).map((v) => v / sum[3] / 255),
      THREE.SRGBColorSpace,
    )
    .multiply(mean);
}

/** `hair`: skinned mesh of cards. Same seed, same head of hair. */
export function addStrands(
  hair,
  { count = 5000, seed = 7, length = 1, matted = false } = {},
) {
  const { position, skinIndex, skinWeight } = hair.geometry.attributes;
  const index = hair.geometry.index;
  if (!position || !skinIndex || !index) return null;
  const random = seeded(seed);
  const point = (i) => new THREE.Vector3().fromBufferAttribute(position, i);
  const box = new THREE.Box3().setFromBufferAttribute(position);
  const centre = box.getCenter(new THREE.Vector3());
  centre.y = Math.max(centre.y, box.max.y - 0.12);

  // Outer shell of the cards, seen from the middle of the skull.
  const shell = new Float32Array(ACROSS * DOWN);
  for (let i = 0; i < position.count; i++) {
    const p = point(i).sub(centre);
    const r = p.length();
    const c = cell(p.divideScalar(r));
    shell[c] = Math.max(shell[c], r);
  }
  const areas = [];
  let total = 0;
  for (let t = 0; t < index.count; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => point(index.getX(t + k)));
    total += b.sub(a).cross(c.sub(a)).length();
    areas.push(total);
  }
  const pick = () => {
    const wanted = random() * total;
    let [low, high] = [0, areas.length - 1];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (areas[middle] < wanted) low = middle + 1;
      else high = middle;
    }
    return low * 3;
  };

  const crown = new THREE.Vector3(0.12, 1, -0.42).normalize();
  const base = hairColour(hair.material);
  const out = {
    position: [],
    normal: [],
    color: [],
    skinIndex: [],
    skinWeight: [],
  };
  const faces = [];
  const [out3, along, across, at, side] = Array.from(
    { length: 5 },
    () => new THREE.Vector3(),
  );
  let made = 0;
  for (let tries = 0; made < count && tries < count * 8; tries++) {
    const t = pick();
    let [u, v] = [random(), random()];
    if (u + v > 1) [u, v] = [1 - u, 1 - v];
    const corners = [0, 1, 2].map((k) => index.getX(t + k));
    at.copy(point(corners[0])).multiplyScalar(1 - u - v);
    at.addScaledVector(point(corners[1]), u).addScaledVector(
      point(corners[2]),
      v,
    );
    const root = at.clone().sub(centre);
    const radius = root.length();
    out3.copy(root).divideScalar(radius);
    if (radius < 0.95 * shell[cell(out3)]) continue;
    // Combed away from the crown, a little to one side, never two alike.
    along.copy(crown).addScaledVector(out3, -crown.dot(out3)).negate();
    if (along.lengthSq() < 0.02) along.set(random() - 0.5, 0, random() - 0.5);
    along.normalize();
    across.crossVectors(along, out3).normalize();
    along.addScaledVector(
      across,
      0.35 * Math.sin(9 * out3.x + 5 * out3.z) + 0.7 * (random() - 0.5),
    );
    along.normalize();
    let size = (0.016 + 0.022 * random()) * length;
    let lift = 0.0015 + 0.0045 * random() ** 2;
    if (matted) {
      // Stuck together by sweat and worse: whole locks go the same wrong way.
      const [a, b, c] = root.toArray().map((v) => Math.floor(v * 58));
      const hash = (k) =>
        Math.abs(Math.sin(a * 12.9 + b * 78.2 + c * 37.7 + k) * 43758.5) % 1;
      along.addScaledVector(across, 1.9 * (hash(1) - 0.5)).normalize();
      size *= 0.8 + 1.1 * hash(2);
      lift += 0.009 * hash(3) ** 2;
    }
    const fall = random() < 0.12 ? 0.004 : -0.002;
    const width = 0.0005 + 0.0004 * random();
    const shade = 0.55 + 0.95 * random() ** 1.6;
    const first = out.position.length / 3;
    for (let i = 0; i <= SEGMENTS; i++) {
      const k = i / SEGMENTS;
      const angle = (size * k) / radius;
      const bent = out3
        .clone()
        .multiplyScalar(Math.cos(angle))
        .addScaledVector(along, Math.sin(angle));
      const r =
        radius -
        0.002 +
        lift * Math.sin(Math.PI * Math.min(1, k * 0.85)) +
        fall * k * k;
      at.copy(centre).addScaledVector(bent, r);
      side.crossVectors(along, bent).normalize();
      const half = width * (1 - 0.75 * k);
      for (const s of [-1, 1]) {
        out.position.push(
          at.x + s * half * side.x,
          at.y + s * half * side.y,
          at.z + s * half * side.z,
        );
        // Round like a lock rather than flat like a ribbon.
        const n = bent
          .clone()
          .addScaledVector(side, s * 0.55)
          .normalize();
        out.normal.push(n.x, n.y, n.z);
        const tone = shade * (0.7 + 0.45 * k);
        out.color.push(base.r * tone, base.g * tone, base.b * tone);
        for (let j = 0; j < 4; j++) {
          out.skinIndex.push(skinIndex.getComponent(corners[0], j));
          out.skinWeight.push(skinWeight.getComponent(corners[0], j));
        }
      }
      if (i) {
        const q = first + 2 * i;
        faces.push(q - 2, q - 1, q, q - 1, q + 1, q);
      }
    }
    made++;
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, size] of [
    ["position", 3],
    ["normal", 3],
    ["color", 3],
    ["skinWeight", 4],
  ])
    geometry.setAttribute(
      name,
      new THREE.Float32BufferAttribute(out[name], size),
    );
  geometry.setAttribute(
    "skinIndex",
    new THREE.Uint16BufferAttribute(out.skinIndex, 4),
  );
  geometry.setIndex(faces);
  const mesh = new THREE.SkinnedMesh(
    geometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.52,
      side: THREE.DoubleSide,
      envMapIntensity: 0.7,
    }),
  );
  darkHair(mesh.material);
  mesh.name = "Mèches";
  mesh.material.name = "Mèches";
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  hair.parent.add(mesh);
  mesh.position.copy(hair.position);
  mesh.quaternion.copy(hair.quaternion);
  mesh.scale.copy(hair.scale);
  mesh.bind(hair.skeleton, hair.bindMatrix);
  return mesh;
}
