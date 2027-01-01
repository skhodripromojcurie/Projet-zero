import * as THREE from "three";
import { box, canvasTexture, group, material } from "./objects.js";
import { noise } from "../animations/curves.js";
import { seeded } from "../characters/adam-parts.js";
import { SHOP } from "./shop-plan.js";
import { LANDING, STREET } from "./stairs-plan.js";

// What the last half hour left behind, from the letterboxes to the shop front:
// small things, most of them pictures laid on walls and floors.
const overlay = (map, extra = {}) =>
  new THREE.MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    ...extra,
  });

function sheet(parent, name, [w, h], at, turn, look) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), look);
  mesh.name = name;
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Old blood: drops, a smear, dark and nearly dry. */
function bloodTexture(seed, { smear = false } = {}) {
  const random = seeded(seed);
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const drop = (x, y, r, a) => {
      ctx.fillStyle = `rgba(${48 + 18 * random()},9,8,${a})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.6 + 0.4 * random()), random() * 3, 0, 7);
      ctx.fill();
    };
    if (smear)
      // Four fingers, dragged down and away.
      for (let f = 0; f < 4; f++)
        for (let i = 0; i < 60; i++) {
          const u = i / 60;
          drop(
            150 + f * 46 + 70 * u * u + 5 * random(),
            90 + 22 * Math.abs(f - 1.4) + 300 * u,
            15 * (1 - 0.6 * u) + 3 * random(),
            0.42 * (1 - u) * (0.5 + 0.5 * random()),
          );
        }
    else
      for (let i = 0; i < 46; i++) {
        const r = random() ** 2;
        const a = random() * 7;
        drop(
          256 + 210 * r * Math.cos(a),
          256 + 210 * r * Math.sin(a),
          2 + 26 * (1 - r) * random(),
          0.55,
        );
      }
  });
}

/** In the hall: letters on the floor, one box forced, the way others went. */
export function strewHall(root) {
  const random = seeded(411);
  const papers = ["#d9d4c4", "#cfd6da", "#d8cf9f", "#c9c3b2"].map((colour, k) =>
    material("#ffffff", 0.95, {
      side: THREE.DoubleSide,
      map: canvasTexture(128, 80, (ctx, w, h) => {
        ctx.fillStyle = colour;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "rgba(30,34,40,0.6)";
        for (let i = 0; i < 3; i++)
          ctx.fillRect(w * 0.45, h * 0.5 + i * 9, 40 + 14 * ((i + k) % 2), 3);
        ctx.fillStyle = k % 2 ? "#8a3b32" : "#4a6a86";
        ctx.fillRect(w - 24, 8, 15, 18);
      }),
    }),
  );
  for (let i = 0; i < 15; i++) {
    const big = i % 5 === 0;
    const page = sheet(
      root,
      "Courrier tombé",
      big ? [0.21, 0.29] : [0.2, 0.11],
      [
        -2.55 + 2.3 * random(),
        0.006 + 0.0016 * i,
        LANDING.back - 0.28 - 0.95 * random() ** 1.5,
      ],
      [-Math.PI / 2, 0, 6.3 * random()],
      papers[i % 4],
    );
    page.castShadow = true;
  }
  // Third row, second column: forced, hanging by one hinge.
  const z = LANDING.back - 0.225;
  box(
    root,
    "Boîte forcée",
    [0.27, 0.19, 0.004],
    [-1.94, 1.47, z],
    material("#101211", 1),
  );
  const flap = group(root, "Volet de boîte", [-1.8, 1.47, z - 0.006]);
  flap.rotation.set(0, 1.15, -0.12);
  box(
    flap,
    "Volet",
    [0.27, 0.2, 0.008],
    [-0.135, 0, 0],
    material("#85877f", 0.5, { metalness: 0.35 }),
  );
  sheet(
    root,
    "Courrier coincé",
    [0.2, 0.11],
    [-1.98, 1.41, z - 0.04],
    [-0.9, 0.2, 0.1],
    papers[1],
  );
  sheet(
    root,
    "Traces de sang",
    [0.5, 0.5],
    [-0.2, 0.004, 8.9],
    [-Math.PI / 2, 0, 0.6],
    overlay(bloodTexture(7)),
  );
  sheet(
    root,
    "Main traînée",
    [0.42, 0.42],
    [0.55, 1.18, LANDING.back - 0.012],
    [0, Math.PI, 0.5],
    overlay(bloodTexture(21, { smear: true })),
  );
}

/** In the street; returns what moves there. `avenue`: its root. */
export function strewStreet(avenue) {
  const pavement = STREET.pavement - STREET.road + 0.006;
  sheet(
    avenue,
    "Traces de sang",
    [0.8, 0.8],
    [-5.1, pavement, 7.0],
    [-Math.PI / 2, 0, 1],
    overlay(bloodTexture(33)),
  );
  for (const [x, z, s, seed] of [
    [-7.6, 3.1, 0.7, 41],
    [-10.5, 4.55, 1.1, 42],
    [-13.9, -3.1, 0.6, 43],
  ])
    sheet(
      avenue,
      "Traces de sang",
      [s, s],
      [x, x < -12.8 ? pavement : 0.008, z],
      [-Math.PI / 2, 0, seed],
      overlay(bloodTexture(seed)),
    );
  /* Over the shop, a window left open and a curtain nobody draws. */
  const px = 10.8 / 1024;
  const sill = 14.4 - (48 + 3 * 256 + 166) * px;
  const x = SHOP.front + 0.035;
  const night = new THREE.MeshBasicMaterial({ color: "#0d1216" });
  const cloth = new THREE.MeshStandardMaterial({
    color: "#77736a",
    roughness: 1,
    side: THREE.DoubleSide,
  });
  const curtains = [];
  for (const z of [0.02, -1.74]) {
    // The same grid as the picture of the front it sits on.
    const wide = 104 * (9 / 1024);
    sheet(
      avenue,
      "Fenêtre ouverte",
      [wide, 166 * px],
      [x, sill + 83 * px, z],
      [0, Math.PI / 2, 0],
      night,
    );
    const geometry = new THREE.PlaneGeometry(wide * 0.62, 1.6, 10, 12);
    const curtain = new THREE.Mesh(geometry, cloth);
    curtain.name = "Rideau";
    curtain.position.set(x + 0.03, sill + 0.9, z + 0.16);
    curtain.rotation.y = Math.PI / 2;
    avenue.add(curtain);
    curtains.push({ geometry, rest: geometry.attributes.position.clone(), z });
  }
  return {
    update(time) {
      for (const { geometry, rest, z } of curtains) {
        const p = geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const free = 0.5 - rest.getY(i) / 1.6; // Held at the top.
          const u = rest.getX(i);
          const gust = 0.6 + 0.5 * noise(time * 0.7, z * 9);
          p.setZ(
            i,
            0.012 * Math.sin(u * 46) +
              free *
                gust *
                (0.17 + 0.07 * Math.sin(time * 2.3 - free * 4 + u * 5)),
          );
          p.setX(i, u + 0.05 * free * Math.sin(time * 1.7 + z));
        }
        p.needsUpdate = true;
        geometry.computeVertexNormals();
      }
    },
  };
}

/** A beam one can see: the fog caught by the headlights of the stopped car. */
export function veilBeams(beam) {
  const veil = canvasTexture(64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(255,235,200,0.5)");
    g.addColorStop(0.3, "rgba(255,235,200,0.16)");
    g.addColorStop(1, "rgba(255,235,200,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  for (const side of [-0.7, 0.7]) {
    const geometry = new THREE.CylinderGeometry(0.1, 1.05, 6.5, 28, 1, true)
      .translate(0, -3.25, 0)
      .rotateX(-Math.PI / 2 + 0.05);
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        map: veil,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    mesh.name = "Halo des phares";
    mesh.position.set(side, 0.62, 2.05);
    beam.parent.add(mesh);
  }
}

/** The shop front: opening hours, stickers, years of hands, one fresh crack. */
export function ageShopFront(shop, leaf) {
  const label = (w, h, draw) =>
    material("#ffffff", 0.8, { map: canvasTexture(w, h, draw) });
  const onDoor = (name, size, y, across, look) =>
    sheet(leaf, name, size, [0.011, y, across], [0, Math.PI / 2, 0], look);
  onDoor(
    "Horaires",
    [0.2, 0.25],
    0.78,
    -0.3,
    label(256, 320, (ctx, w, h) => {
      ctx.fillStyle = "#dcd8ca";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#2d4a57";
      ctx.fillRect(0, 0, w, 62);
      ctx.textAlign = "center";
      ctx.font = "700 38px Arial, sans-serif";
      ctx.fillStyle = "#f0ead8";
      ctx.fillText("HORAIRES", w / 2, 45);
      ctx.fillStyle = "#262a2c";
      ctx.font = "600 25px Arial, sans-serif";
      ["Lun – Ven", "6 h 30 – 19 h", "Samedi", "7 h – 18 h 30", "Dim : fermé"]
        .map((text, i) => [text, 110 + 46 * i])
        .forEach(([text, y]) => ctx.fillText(text, w / 2, y));
    }),
  );
  for (const [text, colour, y, z] of [
    ["CB dès 5 €", "#31577a", 1.78, -0.2],
    ["TIMBRES", "#8a7a2c", 1.78, -0.5],
    ["SOURIEZ, VOUS ÊTES FILMÉ", "#7b2f2a", 1.69, -0.35],
  ])
    onDoor(
      "Autocollant",
      text.length > 12 ? [0.3, 0.055] : [0.13, 0.065],
      y,
      z,
      label(256, text.length > 12 ? 48 : 128, (ctx, w, h) => {
        ctx.fillStyle = colour;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#ece7d8";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${h < 60 ? 19 : 40}px Arial, sans-serif`;
        ctx.fillText(text, w / 2, h / 2, w - 16);
      }),
    );
  const random = seeded(612);
  const grime = canvasTexture(512, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.filter = "blur(9px)";
    // Hands on the glass, always at the same height; rain below.
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = `rgba(206,214,214,${0.03 + 0.06 * random()})`;
      ctx.beginPath();
      ctx.ellipse(
        w * (0.45 + 0.5 * random()),
        h * (0.4 + 0.22 * random()),
        10 + 24 * random(),
        14 + 30 * random(),
        random() * 3,
        0,
        7,
      );
      ctx.fill();
    }
    ctx.filter = "blur(2px)";
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(120,116,102,${0.05 + 0.1 * random()})`;
      ctx.fillRect(
        w * random(),
        h * (0.72 + 0.1 * random()),
        2 + 6 * random(),
        h * 0.28,
      );
    }
    ctx.filter = "none";
  });
  const w = 2 * SHOP.door.half - 0.18;
  onDoor("Traces sur la vitre", [w, 1.84], 1.17, -w / 2 - 0.07, overlay(grime));
  const crack = canvasTexture(1024, 1024, (ctx, cw) => {
    ctx.clearRect(0, 0, cw, cw);
    ctx.lineCap = "round";
    const [cx, cy] = [390, 640];
    const rays = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 13) * 2 * Math.PI + 0.4 * (random() - 0.5);
      const far = 130 + 420 * random() ** 1.5;
      const path = [[cx, cy]];
      for (let k = 1; k <= 9; k++) {
        const b = a + 0.16 * (random() - 0.5);
        const d = (far * k) / 9;
        path.push([cx + d * Math.cos(b), cy + d * Math.sin(b)]);
      }
      return path;
    });
    const stroke = (points, width, alpha) => {
      for (const [shift, tone] of [
        [1.5, "20,26,30"],
        [0, "226,236,240"],
      ]) {
        ctx.strokeStyle = `rgba(${tone},${alpha})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        points.forEach(([x, y], i) =>
          i ? ctx.lineTo(x + shift, y + shift) : ctx.moveTo(x + shift, y),
        );
        ctx.stroke();
      }
    };
    for (const path of rays) stroke(path, 2.4, 0.75);
    for (const ring of [1, 2, 4])
      for (let i = 0; i < rays.length; i++)
        if (random() > 0.25)
          stroke([rays[i][ring], rays[(i + 1) % rays.length][ring]], 1.6, 0.6);
  });
  sheet(
    shop,
    "Vitrine fissurée",
    [1.3, 1.3],
    [SHOP.front + 0.02, 1.25, -2.55],
    [0, Math.PI / 2, 0],
    overlay(crack),
  );
}
