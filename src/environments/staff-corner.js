import * as THREE from "three";
import { box, canvasTexture, group, material } from "./objects.js";
import { PACK_STANDS, createBackpack, createBottle } from "./backpack.js";
import { noise } from "../animations/curves.js";
import { RACK, STORE } from "./shop-plan.js";

// The corner of the storeroom where the staff left their things, and what only
// sharper senses notice: a leak, a slip of paper. Heights from its own floor.
const WALL = STORE.front - 0.06;
export const CORNER = {
  hook: [WALL - 0.085, 1.5, -3.06],
  crate: { at: [-20.03, 0.3, -2.5], size: [0.44, 0.6, 0.5] },
  bottle: [-20.2, 0.83, -3.5],
  leak: { x: -22.45, z: -3.05, from: STORE.height - 0.13 },
  slip: [-21.1, 1.44, STORE.left - 0.46],
  // The bag, once it stands on the crate.
  rest: [-19.99, 0.6 + PACK_STANDS, -2.5],
};

function printed(w, h, rows, title) {
  return canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = "#d9d5c6";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#34383a";
    ctx.font = `700 ${w * 0.09}px Arial, sans-serif`;
    ctx.fillText(title, w * 0.08, h * 0.12);
    ctx.strokeStyle = "rgba(50,56,60,0.55)";
    for (let i = 0; i < rows; i++) {
      const y = h * (0.2 + (0.72 * i) / rows);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.08, y);
      ctx.lineTo(w * (0.5 + 0.42 * Math.abs(noise(i, 7))), y);
      ctx.stroke();
    }
  });
}

/** A cloth hanging from one point, in folds. */
function hanging(width, height, folds, seed) {
  const geometry = new THREE.PlaneGeometry(width, height, 40, 30);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = 0.5 - p.getY(i) / height;
    const u = p.getX(i) / width;
    const narrow = 0.28 + 0.72 * Math.max(0, Math.min(1, v * 2.6)) ** 0.8;
    p.setX(i, u * width * narrow);
    p.setZ(
      i,
      0.022 *
        (1.5 - narrow) *
        Math.sin(u * folds * 6.28 + 2 * noise(v * 3, seed)) +
        0.02 * noise(u * 3 + v * 2, seed + 1),
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createStaffCorner(parent) {
  const root = group(parent, "Coin des employés");
  const wood = material("#6b5137", 0.75);
  const metal = material("#a7acae", 0.4, { metalness: 0.7 });
  box(root, "Patère", [0.03, 0.09, 0.95], [WALL - 0.015, 1.56, -2.86], wood);
  const hookAt = (z, y = 1.53, size = 0.026) => {
    const hook = new THREE.Mesh(
      new THREE.TorusGeometry(size, 0.005, 8, 20, Math.PI * 1.15),
      metal,
    );
    hook.position.set(WALL - size * 2, y, z);
    hook.rotation.set(0, 0, Math.PI * 0.95);
    hook.castShadow = true;
    root.add(hook);
  };
  for (const z of [-2.5, -2.78]) hookAt(z);
  // A short one for the bag: a hand closes over it without meeting its tip.
  hookAt(CORNER.hook[2], 1.513, 0.015);
  const cloth = (name, colour, size, z, seed) => {
    const mesh = new THREE.Mesh(
      hanging(...size, 3, seed),
      material(colour, 0.95, { side: THREE.DoubleSide }),
    );
    mesh.name = name;
    mesh.rotation.y = -Math.PI / 2;
    mesh.position.set(WALL - 0.06, 1.52 - size[1] / 2, z);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  };
  cloth("Tablier", "#2c4a3a", [0.42, 0.72], -2.52, 4);
  const rota = new THREE.Mesh(
    new THREE.PlaneGeometry(0.21, 0.297),
    material("#ffffff", 0.9, { map: printed(256, 362, 12, "PLANNING") }),
  );
  rota.name = "Planning";
  rota.rotation.y = -Math.PI / 2;
  rota.position.set(WALL - 0.004, 1.84, -3.3);
  root.add(rota);

  const card = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#a17c52";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(${noise(i, 2) > 0 ? "190,150,104" : "84,60,36"},0.12)`;
      ctx.fillRect(
        (0.5 + 0.5 * noise(i, 3)) * w,
        (0.5 + 0.5 * noise(i, 4)) * h,
        14,
        1.5,
      );
    }
    ctx.fillStyle = "rgba(205,180,140,0.75)";
    ctx.fillRect(0, h * 0.44, w, h * 0.12);
  });
  const board = material("#ffffff", 0.92, { map: card });
  const { crate } = CORNER;
  box(root, "Carton stable", crate.size, crate.at, board).rotation.y = 0.05;
  const small = box(root, "Petit carton", [0.24, 0.15, 0.2], [0, 0, 0], board);

  /* The leak: a pipe under the ceiling, a drop, and what it made below. */
  const { leak } = CORNER;
  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.022,
      0.022,
      STORE.left - STORE.right,
      14,
    ).rotateX(Math.PI / 2),
    material("#7c6a58", 0.55, { metalness: 0.5 }),
  );
  pipe.position.set(leak.x, leak.from + 0.045, (STORE.left + STORE.right) / 2);
  const joint = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.06, 14).rotateX(Math.PI / 2),
    material("#8a8f90", 0.45, { metalness: 0.6 }),
  );
  joint.position.set(leak.x, leak.from + 0.045, leak.z);
  const wet = new THREE.MeshStandardMaterial({
    color: "#dff1ff",
    emissive: "#5f7f95",
    emissiveIntensity: 0.55,
    roughness: 0.05,
  });
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.008, 14, 12), wet);
  const swell = new THREE.Mesh(new THREE.SphereGeometry(0.009, 14, 12), wet);
  const puddle = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uSince: { value: 9 } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vP; uniform float uSince;
        void main(){
          float r = length(vP);
          float a = atan(vP.y, vP.x);
          float rim = 0.76 + 0.09 * sin(a * 2.0 + 0.6) + 0.06 * sin(a * 5.0 + 1.9)
            + 0.03 * sin(a * 9.0);
          float edge = 1.0 - smoothstep(rim - 0.05, rim + 0.04, r);
          float ring = 0.0;
          for (int i = 0; i < 3; i++) {
            float at = (uSince - float(i) * 0.09) * 0.85;
            ring += exp(-pow((r - at) * 48.0, 2.0)) * step(0.0, at);
          }
          ring *= exp(-uSince * 2.1);
          // Dark water on concrete: a thin gleam of the tube, not a blue lid.
          float gleam = exp(-pow((vP.x + 0.16 + 0.1 * vP.y) * 7.0, 2.0));
          vec3 c = vec3(0.004, 0.005, 0.006) + vec3(0.05, 0.06, 0.07) * ring
            + vec3(0.03, 0.034, 0.036) * gleam;
          gl_FragColor = vec4(c, edge * (0.5 + 0.2 * gleam + 0.25 * ring));
        }`,
    }),
  );
  puddle.scale.set(0.34, 1, 0.25);
  puddle.position.set(leak.x, 0.003, leak.z);
  for (const o of [pipe, joint]) o.castShadow = true;
  root.add(pipe, joint, drop, swell, puddle);

  /* A delivery slip taped by its top edge. */
  const slip = new THREE.PlaneGeometry(0.15, 0.21, 6, 14).translate(
    0,
    -0.105,
    0,
  );
  const still = slip.attributes.position.clone();
  const paper = new THREE.Mesh(
    slip,
    material("#ffffff", 0.9, {
      map: printed(256, 358, 9, "LIVRAISON"),
      side: THREE.DoubleSide,
    }),
  );
  paper.name = "Bon de livraison";
  paper.rotation.y = Math.PI;
  paper.position.set(...CORNER.slip);
  paper.castShadow = true;
  root.add(paper);

  // What little light comes round the door.
  const fill = new THREE.PointLight("#b7c3c0", 1.1, 3.2, 1.3);
  fill.position.set(-20.85, 2.05, -2.75);
  root.add(fill);

  const bag = createBackpack(root);
  const bottle = createBottle(root);
  return {
    root,
    bag,
    bottle,
    /** s: see props.js of the episode. */
    update({ small: box, drip, draught, bag: carried, bottle: water }) {
      small.position.set(...box.position);
      small.rotation.set(...box.rotation, "YXZ");
      swell.scale
        .set(1, 0.6 + 0.9 * drip.swell, 1)
        .multiplyScalar(0.3 + 0.7 * drip.swell);
      swell.position.set(
        leak.x,
        leak.from + 0.012 - 0.006 * drip.swell,
        leak.z,
      );
      drop.visible = drip.height !== null;
      if (drop.visible) {
        drop.position.set(leak.x, drip.height, leak.z);
        drop.scale.set(1, 1 + 2.4 * drip.speed, 1);
      }
      puddle.material.uniforms.uSince.value = drip.since;
      const p = slip.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = -still.getY(i) / 0.21;
        const lift = draught * y * y + 0.006 * y;
        p.setZ(i, 0.17 * lift * (1 + 0.15 * still.getX(i) * 8));
        p.setY(i, still.getY(i) * (1 - 0.35 * lift));
      }
      p.needsUpdate = true;
      slip.computeVertexNormals();
      bag.set(carried);
      bottle.position.set(...water.at);
      bottle.rotation.set(...(water.tilt ?? [0, 0, 0]), "YXZ");
    },
  };
}
export const RACK_END = RACK.x + RACK.length / 2;
