import * as THREE from "three";
import { seeded } from "../characters/adam-parts.js";
import { box, canvasTexture, group, material } from "./objects.js";

const SIZE = { length: 0.115, wide: 0.032, deep: 0.017, sleeve: 0.06 };
/**
 * One chocolate bar being eaten. The origin is where it is held; it points
 * along +y. `open`: how far the wrapper is torn; `bitten`: one bite gone.
 */
export function createSnack(parent) {
  const root = group(parent, "Barre chocolatée entamée");
  const random = seeded(12);
  const chocolate = material("#3d2116", 0.42);
  const inside = material("#9a6a3c", 0.85);
  const low = -0.045;
  const top = low + SIZE.length;
  const body = (height, name) => {
    const bar = box(
      root,
      name,
      [SIZE.wide - 0.004, height, SIZE.deep - 0.002],
      [0, low + height / 2, 0],
      chocolate,
    );
    for (let i = 0; i < 5; i++) {
      const y = 0.012 + i * 0.022 - height / 2;
      if (y > height / 2 - 0.004) break;
      box(
        bar,
        "Vague",
        [SIZE.wide - 0.003, 0.007, SIZE.deep],
        [0, y, 0],
        chocolate,
      );
    }
    return bar;
  };
  const whole = body(SIZE.length - 0.006, "Barre entière");
  const rest = body(SIZE.length - 0.03, "Barre mordue");
  // The bite: nougat and nuts, and the edge his teeth left.
  const edge = top - 0.027;
  for (let i = 0; i < 46; i++) {
    const u = random() * 2 - 1;
    const v = random() * 2 - 1;
    const crumb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.0022 + 0.0024 * random(), 0),
      random() < 0.3 ? material("#d9bd8a", 0.8) : inside,
    );
    crumb.name = "Cœur";
    crumb.position.set(
      u * (SIZE.wide / 2 - 0.004),
      edge - 0.004 - 0.005 * (1 - u * u) + 0.0025 * random(),
      v * (SIZE.deep / 2 - 0.003),
    );
    rest.add(crumb);
    crumb.position.y -= rest.position.y;
  }
  const paper = material("#ffffff", 0.34, {
    side: THREE.DoubleSide,
    map: canvasTexture(128, 400, (ctx, w, h) => {
      ctx.fillStyle = "#6b2a22";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#d9a441";
      ctx.fillRect(92, 0, 14, h);
      ctx.save();
      ctx.translate(w / 2 - 6, h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#f3e6c8";
      ctx.font = "800 54px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("CROC’NOIX", 0, 14, h - 50);
      ctx.restore();
    }),
  });
  const sleeve = box(
    root,
    "Emballage",
    [SIZE.wide, SIZE.sleeve, SIZE.deep + 0.002],
    [0, low + SIZE.sleeve / 2 - 0.003, 0],
    paper,
  );
  sleeve.castShadow = true;
  const cover = box(
    root,
    "Haut de l’emballage",
    [SIZE.wide, SIZE.length - SIZE.sleeve + 0.006, SIZE.deep + 0.002],
    [0, (low + SIZE.sleeve + top) / 2, 0],
    paper,
  );
  // Two strips of foil that fold down as it opens.
  const foil = material("#c9ccc8", 0.28, {
    metalness: 0.7,
    side: THREE.DoubleSide,
  });
  const strips = [-1, 1].map((s) => {
    const hinge = group(root, "Languette", [
      0,
      low + SIZE.sleeve - 0.004,
      s * (SIZE.deep / 2 + 0.001),
    ]);
    const sheet = new THREE.PlaneGeometry(SIZE.wide + 0.002, 0.05, 10, 10);
    const p = sheet.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i) + 0.025;
      p.setXYZ(
        i,
        p.getX(i),
        v - (v > 0.049 ? 0.006 * random() : 0),
        0.0016 * Math.sin(p.getX(i) * 420 + v * 200) * (v / 0.05),
      );
    }
    sheet.computeVertexNormals();
    hinge.add(new THREE.Mesh(sheet, foil));
    return { hinge, s };
  });
  const up = new THREE.Vector3(0, 1, 0);
  const axis = new THREE.Vector3();
  return {
    root,
    set({ at, dir, open, bitten }) {
      root.position.set(...at);
      root.quaternion.setFromUnitVectors(up, axis.set(...dir));
      cover.visible = open < 0.08;
      whole.visible = !bitten;
      rest.visible = bitten;
      for (const { hinge, s } of strips) {
        hinge.visible = !cover.visible;
        hinge.rotation.x = s * 2.35 * Math.min(1, open);
      }
    },
  };
}
