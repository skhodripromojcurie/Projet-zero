import * as THREE from "three";
import { box, canvasTexture, group, material } from "./objects.js";

/**
 * Two keys and a tag on a ring. The origin is the bow of the first key, held
 * between thumb and index finger; its blade leaves along `dir`.
 */
export function createKeys(parent) {
  const root = group(parent, "Trousseau de clés");
  const brass = material("#b3995a", 0.32, { metalness: 0.85 });
  const steel = material("#a9adae", 0.3, { metalness: 0.85 });
  const cut = (mat, name) => {
    const key = new THREE.Group();
    key.name = name;
    const shape = new THREE.Shape();
    shape.absarc(0, 0, 0.0125, 0, Math.PI * 2);
    const eye = new THREE.Path();
    eye.absarc(0, -0.006, 0.003, 0, Math.PI * 2);
    shape.holes.push(eye);
    const bow = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.002, bevelEnabled: false }),
      mat,
    );
    // The blade, with its teeth, along +y.
    const line = [
      [-0.0035, 0.01],
      [-0.0035, 0.044],
      [0.0, 0.047],
      [0.0035, 0.044],
      [0.0018, 0.04],
      [0.0035, 0.036],
      [0.0012, 0.032],
      [0.0035, 0.028],
      [0.002, 0.024],
      [0.0035, 0.02],
      [0.0035, 0.01],
    ];
    const blade = new THREE.Mesh(
      new THREE.ExtrudeGeometry(
        new THREE.Shape(line.map(([x, y]) => new THREE.Vector2(x, y))),
        { depth: 0.002, bevelEnabled: false },
      ),
      mat,
    );
    bow.castShadow = blade.castShadow = true;
    key.add(bow, blade);
    return key;
  };
  const first = cut(brass, "Clé de l’appartement");
  root.add(first);
  const hanging = group(root, "Ce qui pend");
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.0115, 0.0011, 8, 30),
    steel,
  );
  ring.name = "Anneau";
  ring.position.y = -0.013;
  hanging.add(ring);
  const second = cut(steel, "Clé du bâtiment");
  second.position.set(-0.014, -0.032, 0.002);
  second.rotation.z = Math.PI - 0.35;
  hanging.add(second);
  const tag = group(hanging, "Porte-clés", [0.012, -0.05, 0]);
  tag.rotation.z = 0.06;
  box(
    tag,
    "Plastique",
    [0.078, 0.046, 0.004],
    [0, -0.006, 0],
    material("#274a78", 0.4),
  );
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.07, 0.038),
    material("#ffffff", 0.55, {
      map: canvasTexture(700, 380, (ctx, w, h) => {
        ctx.fillStyle = "#e9e5d6";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#1d2633";
        ctx.textAlign = "center";
        ctx.font = "800 104px Arial, sans-serif";
        ctx.fillText("BÂTIMENT B", w / 2, 155, w - 50);
        ctx.font = "700 86px Arial, sans-serif";
        ctx.fillText("APPARTEMENT 24", w / 2, 295, w - 50);
      }),
    }),
  );
  face.name = "Étiquette";
  face.position.set(0, -0.006, 0.0024);
  tag.add(face);

  const up = new THREE.Vector3(0, 1, 0);
  const way = new THREE.Vector3();
  const spin = new THREE.Quaternion();
  return {
    root,
    /** `face` 1: the tag hangs and faces `eye`; 0: everything lies flat. */
    set({ at, dir, face: hangs, turn, gone }, eye) {
      root.visible = !gone;
      root.position.set(...at);
      root.rotation.set(0, 0, 0);
      way.set(...dir).normalize();
      first.quaternion.setFromUnitVectors(up, way);
      first.quaternion.multiply(spin.setFromAxisAngle(up, turn));
      const yaw = Math.atan2(eye[0] - at[0], eye[2] - at[2]);
      hanging.rotation.set(-1.45 * (1 - hangs), yaw, 0, "YXZ");
    },
  };
}
