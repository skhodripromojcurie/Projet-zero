import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { box, group, material, canvasTexture } from "./objects.js";
import { seeded } from "../characters/adam-parts.js";

// The street under Adam's window, seen from the second floor after the power
// cut. One car, stopped across the road with its door open, lights the scene.
export const STREET_Y = -6.2;
export const BEAM = { x: -8.6, z: 2.6 };

function asphaltTexture() {
  const random = seeded(41);
  const texture = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#565a5c";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const tone = 62 + random() * 50;
      ctx.fillStyle = `rgba(${tone},${tone + 3},${tone + 5},0.5)`;
      ctx.fillRect(random() * w, random() * h, 2, 2);
    }
    ctx.strokeStyle = "rgba(44,47,50,0.45)";
    for (let i = 0; i < 5; i++) {
      let x = random() * w;
      ctx.lineWidth = 1 + random() * 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y < h; y += 30) ctx.lineTo((x += random() * 24 - 12), y);
      ctx.stroke();
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 12);
  return texture;
}

function shopTexture() {
  return canvasTexture(2048, 256, (ctx, w, h) => {
    ctx.fillStyle = "#4b5053";
    ctx.fillRect(0, 0, w, h);
    const shops = ["BOULANGERIE", "", "LAVERIE", "PRESSE", "", "COIFFURE"];
    shops.forEach((name, i) => {
      const x = 20 + i * 340;
      ctx.fillStyle = ["#5a3030", "#2c3438", "#2d4a57"][i % 3];
      ctx.fillRect(x, 10, 310, 46);
      ctx.fillStyle = "#d5d2c4";
      ctx.font = "600 34px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(name, x + 155, 46);
      for (let y = 62; y < h; y += 9) {
        ctx.fillStyle = y % 2 ? "#6d7376" : "#5e6467";
        ctx.fillRect(x, y, 310, 8);
      }
    });
  });
}

function car(parent, name, x, z, turn, color) {
  const root = group(parent, name, [x, 0, z]);
  root.rotation.y = turn;
  const paint = material(color, 0.35, { metalness: 0.3 });
  const glass = material("#10171b", 0.12, { metalness: 0.2 });
  const dark = material("#121416", 0.8);
  const rounded = (label, size, position, mat, radius = 0.12) => {
    const mesh = new THREE.Mesh(
      new RoundedBoxGeometry(...size, 4, radius),
      mat,
    );
    mesh.name = label;
    mesh.position.set(...position);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  // The car faces +z.
  rounded("Caisse", [1.74, 0.62, 4.0], [0, 0.55, 0], paint, 0.2);
  rounded("Vitrage", [1.46, 0.5, 2.1], [0, 1.02, -0.25], glass, 0.2);
  rounded("Pavillon", [1.3, 0.08, 1.45], [0, 1.27, -0.3], paint, 0.04);
  for (const sx of [-1, 1])
    for (const sz of [-1.25, 1.25]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.31, 0.31, 0.2, 20),
        dark,
      );
      wheel.name = "Roue";
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx * 0.8, 0.31, sz);
      root.add(wheel);
    }
  return root;
}

/** Built below the apartment; `update({ hazard, beam })` drives the lights. */
export function createStreet(scene) {
  const street = group(scene, "Rue en contrebas", [0, STREET_Y, 0]);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 60),
    material("#ffffff", 0.82, { map: asphaltTexture() }),
  );
  ground.name = "Chaussée";
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(-9.2, 0, 0);
  ground.receiveShadow = true;
  street.add(ground);
  const kerb = material("#7b7f80", 0.9);
  box(street, "Trottoir côté Adam", [2.2, 0.14, 60], [-4.3, 0.07, 0], kerb);
  box(street, "Trottoir d’en face", [2.4, 0.14, 60], [-14, 0.07, 0], kerb);
  const paint = material("#b9bab4", 0.8);
  for (let i = 0; i < 6; i++)
    box(
      street,
      "Passage piéton",
      [0.5, 0.012, 3],
      [-6.3 - i * 1.05, 0.006, -4.6],
      paint,
    );
  for (let z = -22; z < 24; z += 4)
    if (Math.abs(z + 4.6) > 3)
      box(street, "Ligne", [0.12, 0.012, 1.8], [-9.1, 0.006, z], paint);
  const shops = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 3.4),
    material("#ffffff", 0.9, { map: shopTexture() }),
  );
  shops.name = "Commerces fermés";
  shops.rotation.y = Math.PI / 2;
  shops.position.set(-14.92, 1.75, 0);
  street.add(shops);

  car(street, "Voiture garée", -12.0, -9.5, 0.02, "#6b7276");
  car(street, "Voiture garée", -12.0, 6.6, -0.03, "#4a2c2c");
  car(street, "Voiture garée", -6.2, 9.0, Math.PI, "#38505f");
  car(street, "Voiture garée", -6.2, -10.5, Math.PI, "#9a9c98");
  // Bins, one of them knocked over.
  const bin = material("#33503f", 0.7);
  box(street, "Bac", [0.6, 1.05, 0.7], [-13.6, 0.65, 1.2], bin);
  const fallen = box(street, "Bac", [0.6, 1.05, 0.7], [-12.6, 0.42, 3], bin);
  fallen.rotation.set(1.5, 0.4, 0);

  // The stopped car: hazards, headlights across the road, door left open.
  const stopped = car(street, "Voiture arrêtée", -9.4, -1.6, 0.32, "#a9adad");
  const door = box(
    stopped,
    "Portière ouverte",
    [0.06, 0.62, 1.05],
    [1.2, 0.68, 0.45],
    material("#a9adad", 0.35, { metalness: 0.3 }),
  );
  door.rotation.y = 0.95;
  const amber = new THREE.MeshBasicMaterial({ color: "#ff9a2e", fog: false });
  const white = new THREE.MeshBasicMaterial({ color: "#fff3d8", fog: false });
  for (const sx of [-0.7, 0.7]) {
    box(stopped, "Phare", [0.3, 0.13, 0.05], [sx, 0.62, 2.0], white);
    for (const z of [-2.01, 2.01])
      box(
        stopped,
        "Feu de détresse",
        [0.14, 0.12, 0.05],
        [sx * 1.15, 0.62, z],
        amber,
      );
  }
  const cabin = new THREE.PointLight("#ffe2b0", 1.6, 3, 2);
  cabin.position.set(0.5, 1.1, 0.2);
  stopped.add(cabin);
  const beam = new THREE.SpotLight("#ffe9c4", 90, 18, 0.5, 0.7, 1.6);
  beam.name = "Faisceau des phares";
  beam.position.set(0, 0.7, 2.1);
  beam.target.position.set(0, 0.25, 9);
  beam.castShadow = true;
  beam.shadow.mapSize.set(1024, 1024);
  beam.shadow.camera.near = 0.3;
  beam.shadow.bias = -0.0015;
  stopped.add(beam, beam.target);
  const blink = new THREE.PointLight("#ff8a1e", 0, 9, 1.6);
  blink.position.set(0, 1.0, -2.6);
  stopped.add(blink);
  const moon = new THREE.DirectionalLight("#6f93b8", 0.5);
  moon.name = "Aube sur la rue";
  moon.position.set(-4, 12, -6);
  moon.target.position.set(-9, 0, 2);
  street.add(moon, moon.target);

  // Things dropped by people who ran.
  const bag = box(
    street,
    "Sac tombé",
    [0.34, 0.24, 0.2],
    [-7.4, 0.12, 0.6],
    material("#7a4a3a"),
  );
  bag.rotation.y = 0.7;
  box(
    street,
    "Chaussure",
    [0.1, 0.09, 0.27],
    [-7.0, 0.05, 1.5],
    material("#c9c7bf"),
  ).rotation.y = 1.1;

  return {
    root: street,
    /** time: seconds; on: street in view (its lights cost nothing otherwise). */
    update(time, on) {
      street.visible = on;
      const lit = (time * 1.35) % 1 < 0.5;
      amber.color.set(lit ? "#ffb04a" : "#3a2410");
      blink.intensity = lit ? 14 : 0;
    },
  };
}
