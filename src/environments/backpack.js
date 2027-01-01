import * as THREE from "three";
import { box, canvasTexture, group, material } from "./objects.js";
import { bottles } from "./shop.js";
import { clamp, mix, noise, smooth } from "../animations/curves.js";
import { seeded } from "../characters/adam-parts.js";

// An ordinary town backpack, dark and a little worn. Its origin is the top
// handle, where a hand closes; +z is its front, +x runs along the handle.
export const PACK = { width: 0.3, height: 0.44, depth: 0.16, drop: 0.05 };
/** From the handle to the ground it stands on. */
export const PACK_STANDS = PACK.drop + PACK.height;
export const BOTTLE = { height: 0.314, grip: 0.15, radius: 0.043 };
const ROUND = 56;
const TALL = 26;
const BACK = -0.06;
const MOUTH = 0.086; // Half of its opening, seen from above.

function nylon() {
  const random = seeded(88);
  const texture = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#8b9094";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4)
      for (let x = 0; x < w; x += 4) {
        const v = 120 + 46 * random() + ((x + y) % 8 ? 0 : 20);
        ctx.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
        ctx.fillRect(x, y, 3, 3);
      }
    // Rubbed by shoulders, doors and floors.
    for (let i = 0; i < 90; i++) {
      const [x, y, r] = [random() * w, random() * h, 8 + 40 * random()];
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const pale = random() > 0.45;
      g.addColorStop(0, pale ? "rgba(200,198,190,0.2)" : "rgba(30,26,22,0.3)");
      g.addColorStop(1, "rgba(90,90,90,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 1.6);
  return texture;
}

/** zip 0–1: how far it is drawn; gape 0–1: how wide the mouth is held. */
function shape(u, v, { zip, gape, sag }) {
  const a = 2 * Math.PI * u;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  // Rounded corners below, an arch above.
  const foot = Math.sqrt(clamp(v / 0.07, 0, 1));
  const arch = v > 0.7 ? Math.sqrt(1 - 0.62 * ((v - 0.7) / 0.3) ** 2) : 1;
  const squash = 1 + 0.12 * sag * (1 - v) * smooth(0, 0.1, v);
  const half = (PACK.width / 2) * mix(0.82, 1, foot) * arch * squash;
  const square = (k) => Math.sign(k) * Math.abs(k) ** 0.62;
  const x = half * square(c);
  // The slider runs from his left to his right: open behind it only.
  const passed = smooth(0, 0.05, (zip * 1.15 - 0.07) * 2 * MOUTH - (x + MOUTH));
  const mouth =
    0.007 + 0.064 * passed * gape * (1 - (x / (half + 0.004)) ** 4 * 0.8);
  const belly = (PACK.depth / 2) * mix(0.8, 1, foot) * (1 - 0.16 * v) * squash;
  const close = smooth(0.66, 1, v);
  const deep = mix(belly, mouth, close);
  const crease =
    0.006 *
    noise(6 * u + 2.1 * v + 3 * sag, 51) *
    smooth(0.02, 0.2, v) *
    (1 - close);
  const fold = 0.005 * Math.sin(38 * v + 3 * c) * (1 - v) * sag;
  const z =
    BACK +
    deep * (1 + square(s)) +
    (s > 0 ? crease + fold : 0) +
    0.02 * close * (1 - passed);
  const y =
    -PACK.drop -
    PACK.height * (1 - v) * (1 - 0.05 * sag) -
    0.05 * sag * PACK.height -
    0.014 * close * passed * gape * (s > 0 ? 1 : 0.2);
  return [x + (s > 0 ? 0.4 * crease : 0), y, z];
}

export function createBackpack(parent) {
  const root = group(parent, "Sac à dos");
  const cloth = new THREE.MeshStandardMaterial({
    color: "#70716c",
    map: nylon(),
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  cloth.bumpMap = cloth.map;
  cloth.bumpScale = 0.5;
  const trim = material("#22272b", 0.7);
  const metal = material("#8d9396", 0.4, { metalness: 0.7 });

  const body = new THREE.PlaneGeometry(1, 1, ROUND, TALL);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, ROUND).rotateX(Math.PI / 2),
    cloth,
  );
  floor.scale.set(PACK.width * 0.82, 1, PACK.depth * 0.8);
  const skin = new THREE.Mesh(body, cloth);
  skin.name = "Toile";
  // The two rows of teeth.
  const teeth = new THREE.PlaneGeometry(1, 1, ROUND, 1);
  const zipper = new THREE.Mesh(
    teeth,
    material("#0d0f11", 0.45, { side: THREE.DoubleSide, metalness: 0.3 }),
  );
  const slider = group(root, "Curseur");
  box(slider, "Chariot", [0.012, 0.008, 0.016], [0, 0, 0], metal);
  const pull = group(slider, "Tirette", [0, -0.002, 0.008]);
  box(pull, "Languette", [0.008, 0.036, 0.003], [0, -0.018, 0], metal);
  root.add(skin, zipper, floor);

  const pocket = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), cloth);
  pocket.name = "Poche avant";
  pocket.scale.set(0.115, 0.1, 0.034);
  root.add(pocket);
  const seam = box(
    root,
    "Fermeture de poche",
    [0.17, 0.005, 0.004],
    [0, 0, 0],
    trim,
  );

  const tube = (points, radius, flat, look = trim) => {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
    );
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 28, radius, 10),
      look,
    );
    mesh.scale.z = flat;
    root.add(mesh);
    return mesh;
  };
  tube(
    [
      [-0.058, -0.06, -0.05],
      [-0.05, -0.018, -0.05],
      [-0.03, 0, -0.05],
      [0.03, 0, -0.05],
      [0.05, -0.018, -0.05],
      [0.058, -0.06, -0.05],
    ],
    0.0085,
    0.9,
  ).position.z = -0.005;
  // Shoulder straps, hanging behind it.
  for (const s of [-1, 1])
    tube(
      [
        [s * 0.05, -0.09, -0.065],
        [s * 0.085, -0.17, -0.1],
        [s * 0.1, -0.3, -0.105],
        [s * 0.118, -0.42, -0.085],
        [s * 0.13, -0.47, -0.062],
      ],
      0.018,
      1,
    ).name = "Bretelle";
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });

  let drawn = "";
  return {
    root,
    /** { at, yaw, swing: [forward, sideways], zip, gape, sag } */
    set({ at, yaw, swing = [0, 0], zip = 0, gape = 0, sag = 0 }) {
      root.position.set(...at);
      root.rotation.set(swing[0], yaw, swing[1], "YXZ");
      const state = [zip, gape, sag].map((v) => Math.round(v * 200) / 200);
      const key = state.join();
      if (key === drawn) return;
      drawn = key;
      const form = { zip: state[0], gape: state[1], sag: state[2] };
      const p = body.attributes.position;
      for (let j = 0, i = 0; j <= TALL; j++)
        for (let k = 0; k <= ROUND; k++, i++)
          p.setXYZ(i, ...shape(k / ROUND, 1 - j / TALL, form));
      p.needsUpdate = true;
      body.computeVertexNormals();
      // Where the cloth closes on itself the two edges must agree.
      const n = body.attributes.normal;
      for (let j = 0; j <= TALL; j++) {
        const a = j * (ROUND + 1);
        const sum = new THREE.Vector3()
          .fromBufferAttribute(n, a)
          .add(new THREE.Vector3().fromBufferAttribute(n, a + ROUND))
          .normalize();
        n.setXYZ(a, sum.x, sum.y, sum.z);
        n.setXYZ(a + ROUND, sum.x, sum.y, sum.z);
      }
      body.computeBoundingSphere();
      const q = teeth.attributes.position;
      for (let k = 0; k <= ROUND; k++) {
        const [x, y, z] = shape(k / ROUND, 1, form);
        q.setXYZ(k, x, y + 0.003, z);
        q.setXYZ(
          k + ROUND + 1,
          x * 0.99,
          y - 0.009,
          z + (k < ROUND / 2 ? 0.002 : -0.002),
        );
      }
      q.needsUpdate = true;
      teeth.computeVertexNormals();
      teeth.computeBoundingSphere();
      const along = clamp(form.zip * 1.15 - 0.07, 0.02, 0.98) - 0.5;
      const [, top] = shape(0.25, 1, form);
      slider.position.set(along * 2 * MOUTH, top + 0.006, BACK + 0.03);
      const [, low, front] = shape(0.25, 0.3, form);
      pocket.position.set(0, low, front - 0.008);
      seam.position.set(0, low + 0.062, front + 0.017);
      floor.position.set(0, shape(0, 0, form)[1], BACK + PACK.depth / 2);
    },
  };
}
/** Where the slider is, in the frame of the bag. */
export const sliderAt = (zip) => [
  (clamp(zip * 1.15 - 0.07, 0.02, 0.98) - 0.5) * 2 * MOUTH,
  -PACK.drop + 0.006,
  BACK + 0.04,
];

export function createBottle(parent) {
  const root = group(parent, "Bouteille d’eau");
  bottles(root, [[0, 0, 0]]);
  return root;
}
