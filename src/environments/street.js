import * as THREE from "three";
import { createCar } from "./car.js";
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

export function shopTexture(
  shops = ["BOULANGERIE", "", "LAVERIE", "PRESSE", "", "COIFFURE"],
) {
  return canvasTexture(2048, 256, (ctx, w, h) => {
    ctx.fillStyle = "#4b5053";
    ctx.fillRect(0, 0, w, h);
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

/** Wet and dry, patched and polished by tyres: grey is how rough the road is. */
function wearTexture() {
  const random = seeded(58);
  const texture = canvasTexture(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#e6e6e6";
    ctx.fillRect(0, 0, w, h);
    ctx.filter = "blur(14px)";
    for (const x of [0.22, 0.36, 0.62, 0.76]) {
      ctx.fillStyle = "rgba(120,120,120,0.5)";
      ctx.fillRect(x * w, -20, 0.045 * w, h + 40);
    }
    for (let i = 0; i < 34; i++) {
      const tone = random() < 0.5 ? 90 : 250;
      ctx.fillStyle = `rgba(${tone},${tone},${tone},${0.2 + 0.4 * random()})`;
      ctx.beginPath();
      ctx.ellipse(
        w * random(),
        h * random(),
        12 + 44 * random(),
        10 + 60 * random(),
        random() * 3,
        0,
        7,
      );
      ctx.fill();
    }
    ctx.filter = "none";
  });
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 3);
  return texture;
}

/** What the night left on the road: a hard braking, oil, a patch, wet leaves. */
function tracesTexture() {
  const random = seeded(83);
  return canvasTexture(1024, 2048, (ctx, w, h) => {
    const m = w / 9; // 9 m by 18 m
    ctx.lineCap = "round";
    // Tyres locked, then sliding round to where the car stands.
    for (const side of [-0.7, 0.7])
      for (let i = 0; i < 90; i++) {
        const u = i / 90;
        const at = (k) => [
          (4.7 + side + 0.55 * k * k) * m,
          (1.6 + 5.6 * k) * m + side * 0.5 * k * m,
        ];
        ctx.strokeStyle = `rgba(12,12,13,${(0.15 + 0.7 * u) * (0.7 + 0.3 * random())})`;
        ctx.lineWidth = (0.11 + 0.05 * random()) * m;
        ctx.beginPath();
        ctx.moveTo(...at(u));
        ctx.lineTo(...at(u + 0.012));
        ctx.stroke();
      }
    ctx.filter = "blur(5px)";
    const stain = (x, y, size, colour) => {
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.ellipse(
          (x + (random() - 0.5) * size) * m,
          (y + (random() - 0.5) * size) * m,
          (0.2 + 0.4 * random()) * size * m,
          (0.2 + 0.4 * random()) * size * m,
          0,
          0,
          7,
        );
        ctx.fill();
      }
    };
    stain(5.1, 8.4, 0.6, "rgba(10,11,13,0.16)");
    stain(2.2, 13.2, 0.8, "rgba(20,21,23,0.1)");
    stain(6.9, 3.4, 0.7, "rgba(20,21,23,0.1)");
    ctx.filter = "blur(1.5px)";
    // A trench reopened for a pipe, filled with fresher asphalt.
    ctx.fillStyle = "rgba(24,26,28,0.12)";
    ctx.fillRect(6.1 * m, 12.4 * m, 0.7 * m, 3.4 * m);
    // Leaves gathered along both gutters.
    ctx.filter = "none";
    for (let i = 0; i < 900; i++) {
      const edge = random() < 0.5 ? 0.12 : 8.7;
      const x = edge + (random() + random() - 1) * 0.3;
      ctx.fillStyle = ["#3b2d1c", "#4b3820", "#2c2618"][i % 3];
      ctx.globalAlpha = 0.5 + 0.4 * random();
      ctx.beginPath();
      ctx.ellipse(
        x * m,
        random() * h,
        2 + 4 * random(),
        2 + 2 * random(),
        random() * 3,
        0,
        7,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

/** Built below the apartment; `update({ hazard, beam })` drives the lights. */
export function createStreet(scene) {
  const street = group(scene, "Rue en contrebas", [0, STREET_Y, 0]);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 60),
    material("#ffffff", 0.96, {
      map: asphaltTexture(),
      roughnessMap: wearTexture(),
    }),
  );
  ground.name = "Chaussée";
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(-9.2, 0, 0);
  ground.receiveShadow = true;
  street.add(ground);
  const traces = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 18),
    new THREE.MeshStandardMaterial({
      map: tracesTexture(),
      transparent: true,
      depthWrite: false,
      roughness: 0.8,
    }),
  );
  traces.name = "Traces sur la chaussée";
  // The top of the picture is behind the car, towards the crossing.
  traces.rotation.x = -Math.PI / 2;
  traces.position.set(-9.05, 0.004, 0.6);
  traces.receiveShadow = true;
  street.add(traces);
  const kerb = material("#7b7f80", 0.9);
  // Slabs of asphalt between granite kerbs, patched and stained.
  const chance = seeded(77);
  const slabs = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#c9c9c6";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      ctx.fillStyle =
        chance() < 0.5 ? "rgba(40,42,44,0.16)" : "rgba(255,255,255,0.13)";
      ctx.fillRect(
        w * chance(),
        h * chance(),
        1 + 2 * chance(),
        1 + 2 * chance(),
      );
    }
    ctx.filter = "blur(6px)";
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = `rgba(48,50,52,${0.08 + 0.16 * chance()})`;
      ctx.beginPath();
      ctx.ellipse(
        w * chance(),
        h * chance(),
        8 + 30 * chance(),
        6 + 18 * chance(),
        chance() * 3,
        0,
        7,
      );
      ctx.fill();
    }
    ctx.filter = "none";
    ctx.fillStyle = "rgba(38,40,42,0.55)";
    ctx.fillRect(0, 0, w, 2);
    ctx.fillRect(w / 2 - 1, 0, 2, h);
    ctx.fillStyle = "#dcdcd8";
    for (const x of [0, w - 20]) ctx.fillRect(x, 0, 20, h);
    ctx.fillStyle = "rgba(38,40,42,0.7)";
    for (const x of [20, w - 22]) ctx.fillRect(x, 0, 2, h);
  });
  slabs.wrapS = slabs.wrapT = THREE.RepeatWrapping;
  slabs.repeat.set(1, 30);
  slabs.anisotropy = 8;
  kerb.map = slabs;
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

  createCar(street, "Voiture garée", -12.0, -9.5, 0.02, "#6b7276");
  createCar(street, "Voiture garée", -12.0, 6.6, -0.03, "#4a2c2c");
  createCar(street, "Voiture garée", -6.2, 9.0, Math.PI, "#38505f");
  createCar(street, "Voiture garée", -6.2, -10.5, Math.PI, "#9a9c98");
  // Bins, one of them knocked over.
  const bin = material("#33503f", 0.7);
  box(street, "Bac", [0.6, 1.05, 0.7], [-13.6, 0.65, 1.2], bin);
  const fallen = box(street, "Bac", [0.6, 1.05, 0.7], [-12.6, 0.42, 3], bin);
  fallen.rotation.set(1.5, 0.4, 0);

  // The stopped car: hazards, headlights across the road, door left open.
  const stopped = createCar(
    street,
    "Voiture arrêtée",
    -9.4,
    -1.6,
    0.32,
    "#a9adad",
    true,
  );
  // Hinged at the front edge, wide open on the driver's side.
  const door = group(stopped, "Portière ouverte", [0.86, 0, 0.62]);
  door.rotation.y = -1.05;
  const skin = material("#a9adad", 0.32, { metalness: 0.35 });
  box(door, "Panneau", [0.07, 0.6, 1.02], [0, 0.62, -0.51], skin);
  box(
    door,
    "Garniture",
    [0.02, 0.5, 0.92],
    [-0.045, 0.62, -0.51],
    material("#15181a"),
  );
  box(door, "Cadre", [0.045, 0.04, 0.78], [0, 1.4, -0.63], skin);
  box(door, "Cadre", [0.045, 0.5, 0.04], [0, 1.16, -1.0], skin);
  box(door, "Rétroviseur", [0.16, 0.11, 0.08], [0.08, 1.0, -0.1], skin);
  box(
    door,
    "Poignée",
    [0.03, 0.03, 0.16],
    [0.045, 0.84, -0.88],
    material("#7d8286", 0.35, { metalness: 0.8 }),
  );
  const slope = box(door, "Cadre", [0.045, 0.56, 0.04], [0, 1.16, -0.13], skin);
  slope.rotation.x = -0.42;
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
  const beam = new THREE.SpotLight("#ffe9c4", 86, 18, 0.56, 1, 1.6);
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

  // Unlit lamp posts, bollards along the kerb.
  const iron = material("#23292c", 0.5, { metalness: 0.5 });
  const pole = (name, x, z, radius, height) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.8, radius, height, 14),
      iron,
    );
    mesh.name = name;
    mesh.position.set(x, height / 2, z);
    mesh.castShadow = true;
    street.add(mesh);
  };
  for (const z of [-12, 4.6, 16]) {
    pole("Lampadaire éteint", -13.3, z, 0.075, 5.2);
    box(street, "Lanterne éteinte", [0.9, 0.09, 0.2], [-12.95, 5.2, z], iron);
  }
  for (let z = -7; z < 6; z += 1.7)
    if (Math.abs(z + 4.6) > 1.9) pole("Potelet", -13.0, z, 0.045, 0.95);
  const random = seeded(97);
  // Papers and leaves blown about.
  const paper = material("#a9a698", 0.95, { side: THREE.DoubleSide });
  const leaf = material("#4a3a26", 0.95, { side: THREE.DoubleSide });
  for (let i = 0; i < 70; i++) {
    const large = i < 16;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(large ? 0.21 : 0.07, large ? 0.29 : 0.09),
      large ? paper : leaf,
    );
    mesh.name = large ? "Papier" : "Feuille";
    mesh.position.set(
      -13 + random() * 8,
      0.02 + random() * 0.02,
      -8 + random() * 16,
    );
    mesh.rotation.set(-Math.PI / 2 + (random() - 0.5) * 0.3, 0, random() * 6.3);
    mesh.receiveShadow = true;
    street.add(mesh);
  }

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
