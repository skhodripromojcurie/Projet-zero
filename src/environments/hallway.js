import * as THREE from "three";
import { box, sphere, group, material, canvasTexture } from "./objects.js";
import { parquetTexture } from "./details.js";

// Entrance corridor behind the bedroom door, down to the front door. The mains
// are off: the only light is the landing's emergency block, under the door.
export const FRONT_DOOR_Z = 7.3;
const LEFT = 0.28;
const RIGHT = 1.68;
export const LINKS = 17;

function woodTexture() {
  return canvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = "#94704f";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = (i * 61.7) % w;
      ctx.fillStyle = `rgba(${i % 2 ? "40,24,14" : "140,100,70"},${0.05 + (i % 5) * 0.02})`;
      ctx.fillRect(x, 0, 1 + (i % 3), h);
    }
  });
}

export function createHallway(scene) {
  const hall = group(scene, "Couloir d’entrée");
  const paint = material("#a9aca4", 0.94);
  const trim = material("#7e8481");
  const steel = material("#b9b6ae", 0.28, { metalness: 0.85 });
  const length = FRONT_DOOR_Z - 3.18;
  const middle = 3.18 + length / 2;
  const width = RIGHT - LEFT;
  const centre = (LEFT + RIGHT) / 2;
  const floor = parquetTexture();
  floor.repeat.set(0.55, 1.6);
  box(
    hall,
    "Sol du couloir",
    [width, 0.15, length + 0.2],
    [centre, -0.09, middle],
    material("#ffffff", 0.6, { map: floor }),
  );
  box(
    hall,
    "Plafond du couloir",
    [width, 0.12, length + 0.2],
    [centre, 2.62, middle],
    paint,
  );
  box(
    hall,
    "Mur gauche",
    [0.12, 2.6, length + 0.2],
    [RIGHT + 0.06, 1.3, middle],
    paint,
  );
  box(
    hall,
    "Mur droit",
    [0.12, 2.6, length + 0.2],
    [LEFT - 0.06, 1.3, middle],
    paint,
  );
  for (const x of [LEFT + 0.012, RIGHT - 0.012])
    box(hall, "Plinthe", [0.024, 0.09, length], [x, 0.05, middle], trim);
  // Living-room door, closed, on his right.
  const inner = group(hall, "Porte du salon", [LEFT, 0, 5.0]);
  box(
    inner,
    "Battant",
    [0.04, 2.04, 0.8],
    [0.01, 1.02, 0],
    material("#7d8583", 0.7),
  );
  box(inner, "Encadrement", [0.05, 2.12, 0.94], [0, 1.06, 0], trim);
  sphere(inner, "Bouton", [0.03, 0.03, 0.03], [0.06, 1.0, 0.32], steel);
  // Coat, keys, letters, meter cupboard: someone lives here.
  const rail = group(hall, "Patère", [RIGHT - 0.02, 1.72, 4.75]);
  box(rail, "Planche", [0.03, 0.09, 0.7], [0, 0, 0], material("#4a3628", 0.6));
  for (const [z, color, long] of [
    [-0.18, "#2f3a33", 0.5],
    [0.16, "#3b3f49", 0.42],
  ]) {
    sphere(
      rail,
      "Manteau",
      [0.1, long, 0.15],
      [-0.1, -0.08 - long, z],
      material(color, 0.95),
    );
    sphere(
      rail,
      "Capuche",
      [0.09, 0.12, 0.11],
      [-0.09, -0.12, z],
      material(color, 0.95),
    );
  }
  const shelf = group(hall, "Tablette", [RIGHT - 0.13, 0.86, 6.1]);
  box(
    shelf,
    "Plateau",
    [0.24, 0.03, 0.62],
    [0, 0, 0],
    material("#4a3628", 0.6),
  );
  box(
    shelf,
    "Courrier",
    [0.16, 0.012, 0.23],
    [0, 0.022, -0.12],
    material("#d5d3c8"),
  ).rotation.y = 0.25;
  sphere(
    shelf,
    "Vide-poche",
    [0.075, 0.025, 0.075],
    [-0.01, 0.03, 0.16],
    material("#5f6d70", 0.4),
  );
  box(shelf, "Clés", [0.05, 0.012, 0.02], [-0.01, 0.055, 0.16], steel);
  box(
    hall,
    "Interphone",
    [0.035, 0.22, 0.1],
    [LEFT + 0.02, 1.42, 6.6],
    material("#cfcec6", 0.5),
  );
  box(
    hall,
    "Tableau électrique",
    [0.06, 0.46, 0.34],
    [RIGHT - 0.03, 1.95, 6.55],
    material("#c4c5bf", 0.5),
  );
  box(
    hall,
    "Paillasson",
    [0.72, 0.014, 0.44],
    [centre, 0.0, FRONT_DOOR_Z - 0.4],
    material("#4c4034", 1),
  );

  // Front door: wall around it, leaf raised two centimetres off the floor.
  const wall = FRONT_DOOR_Z + 0.09;
  const leaf = 0.92;
  const side = (width - leaf) / 2;
  for (const sx of [-1, 1])
    box(
      hall,
      "Mur d’entrée",
      [side, 2.6, 0.18],
      [centre + sx * (leaf + side) * 0.5, 1.3, wall],
      paint,
    );
  box(hall, "Linteau d’entrée", [leaf, 0.5, 0.18], [centre, 2.35, wall], paint);
  const door = group(hall, "Porte d’entrée", [centre, 0, FRONT_DOOR_Z]);
  const wood = material("#ffffff", 0.55, { map: woodTexture() });
  // The leaf turns about its right edge; the frame and the chain plate stay.
  const swing = group(door, "Battant mobile", [-leaf / 2, 0, 0]);
  const panel = group(swing, "Battant", [leaf / 2, 0, 0]);
  box(
    panel,
    "Battant palier",
    [leaf - 0.012, 2.06, 0.06],
    [0, 1.055, 0.03],
    wood,
  );
  for (const [y, h] of [
    [0.55, 0.72],
    [1.55, 0.72],
  ])
    box(panel, "Panneau", [0.62, h, 0.02], [0, y, -0.008], wood);
  for (const sx of [-1, 1])
    box(
      door,
      "Huisserie",
      [0.06, 2.14, 0.1],
      [sx * (leaf / 2 + 0.02), 1.07, 0],
      trim,
    );
  box(door, "Huisserie haute", [leaf + 0.1, 0.06, 0.1], [0, 2.12, 0], trim);
  // He faces +z: his left is +x. The handle is on his left, hinges right.
  const plate = group(panel, "Serrure", [0.36, 1.02, -0.012]);
  box(plate, "Plaque", [0.05, 0.24, 0.012], [0, 0, -0.004], steel);
  const lock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.03, 18),
    steel,
  );
  lock.name = "Cylindre";
  lock.rotation.x = Math.PI / 2;
  lock.position.set(0, -0.07, -0.02);
  plate.add(lock);
  const handle = group(plate, "Poignée", [0, 0.055, -0.03]);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.05, 16),
    steel,
  );
  stem.rotation.x = Math.PI / 2;
  handle.add(stem);
  const lever = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0115, 0.105, 6, 16),
    steel,
  );
  lever.name = "Béquille";
  lever.rotation.z = Math.PI / 2;
  lever.position.set(-0.055, 0, -0.025);
  lever.castShadow = true;
  handle.add(lever);
  // Safety chain, slack between the leaf and the frame.
  const chain = group(door, "Chaîne de sûreté", [0.36, 1.36, -0.03]);
  const slide = group(panel, "Glissière", [0.36, 1.36, -0.03]);
  box(slide, "Rail", [0.12, 0.028, 0.016], [-0.06, 0, 0.002], steel);
  box(chain, "Platine", [0.03, 0.06, 0.014], [0.122, 0, -0.03], steel);
  const links = [];
  const ring = new THREE.TorusGeometry(0.0085, 0.0024, 6, 12);
  for (let i = 0; i < LINKS; i++) {
    const link = new THREE.Mesh(ring, steel);
    link.name = "Maillon";
    links.push(link);
    chain.add(link);
  }
  // Peephole: a bright pin of light, unless someone stands behind it.
  const brass = new THREE.Mesh(
    new THREE.TorusGeometry(0.014, 0.005, 10, 24),
    material("#b8965a", 0.3, { metalness: 0.8 }),
  );
  brass.name = "Judas";
  brass.position.set(0, 1.52, -0.02);
  panel.add(brass);
  const lens = new THREE.MeshBasicMaterial({ color: "#d8ffe4", fog: false });
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.0115, 20), lens);
  eye.rotation.y = Math.PI;
  eye.position.set(0, 1.52, -0.021);
  panel.add(eye);

  // Landing side: a strip of light under the leaf, cut by two feet.
  const strip = new THREE.MeshBasicMaterial({ color: "#c9f5d6", fog: false });
  const glow = box(
    hall,
    "Lumière du palier",
    [leaf, 0.034, 0.004],
    [centre, 0.012, FRONT_DOOR_Z + 0.075],
    strip,
  );
  glow.castShadow = false;
  const lamp = new THREE.SpotLight("#c4f2d2", 6.5, 5.5, 1.35, 1, 1.1);
  lamp.name = "Bloc de secours";
  lamp.position.set(centre, 0.2, FRONT_DOOR_Z + 0.9);
  lamp.target.position.set(centre, -0.12, FRONT_DOOR_Z - 1);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 1024);
  lamp.shadow.camera.near = 0.1;
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.003;
  lamp.shadow.radius = 1.6;
  hall.add(lamp, lamp.target);
  // Shut, the door only lets light through below: a mask nobody sees.
  const seal = box(
    hall,
    "Joint de la porte",
    [width + 0.8, 2.6, 0.02],
    [centre, 1.36, FRONT_DOOR_Z + 0.2],
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  seal.receiveShadow = false;
  // What bounces off the parquet onto the walls and the door's lower half.
  const bounce = new THREE.PointLight("#a9dcc0", 0.35, 3.6, 1.4);
  bounce.position.set(centre, 0.42, FRONT_DOOR_Z - 0.62);
  hall.add(bounce);
  // Two worn shoes: heel, waist and toe, so their shadows are not two bricks.
  const leather = material("#0c0d0d", 1);
  const shoes = [-0.13, 0.13].map((x) => {
    const shoe = group(hall, "Pied derrière la porte", [
      centre + x,
      0,
      FRONT_DOOR_Z + 0.24,
    ]);
    sphere(shoe, "Bout", [0.05, 0.036, 0.075], [0.006, 0.03, -0.075], leather);
    sphere(shoe, "Cambrure", [0.037, 0.045, 0.1], [0, 0.04, 0.01], leather);
    sphere(shoe, "Talon", [0.038, 0.05, 0.05], [-0.004, 0.045, 0.095], leather);
    sphere(shoe, "Cheville", [0.035, 0.1, 0.04], [0, 0.13, 0.08], leather);
    return shoe;
  });

  const ahead = new THREE.Vector3();
  const behind = new THREE.Vector3();
  const along = new THREE.Quaternion();
  const turned = new THREE.Quaternion();
  const X = new THREE.Vector3(1, 0, 0);
  /**
   * The chain laid through `line` (world), one point per link. The line itself
   * comes from chain.js, which keeps it out of the wood.
   */
  const hang = (line, time, rattle) => {
    chain.updateWorldMatrix(true, false);
    links.forEach((link, i) => {
      behind.set(...line[Math.max(i - 1, 0)]);
      ahead
        .set(...line[Math.min(i + 1, line.length - 1)])
        .sub(behind)
        .normalize();
      link.position.set(...line[i]);
      link.position.y += 0.004 * rattle * Math.sin(time * 83 + i);
      chain.worldToLocal(link.position);
      // Long links, a quarter turn from one to the next.
      link.quaternion
        .copy(along.setFromUnitVectors(X, ahead))
        .multiply(turned.setFromAxisAngle(X, 0.5 + (i % 2) * (Math.PI / 2)));
      link.scale.set(1.4, 0.9, 1);
    });
  };

  return {
    root: hall,
    centre,
    door: { swing, slide, chain, handle, lens, strip: glow, shoes, lamp, seal },
    hang,
    /** presence 0–1: someone at the door; feet: sideways drift; turn: handle. */
    update({ time, on, presence, steps, feet, handle: turn, shock }) {
      hall.visible = on;
      handle.rotation.z = turn;
      door.position.z = FRONT_DOOR_Z - 0.006 * Math.abs(shock);
      shoes.forEach((shoe, i) => {
        const here = steps[i];
        shoe.visible = here > 0.01;
        // The heavier foot spreads a little, the other one turns.
        const load = i ? feet : -feet;
        shoe.position.x =
          centre + (i ? 0.13 : -0.11) + 0.012 * feet + 0.9 * (1 - here);
        shoe.position.y = 0.03 * Math.sin(Math.PI * here);
        shoe.position.z = FRONT_DOOR_Z + (i ? 0.24 : 0.29);
        shoe.rotation.y = (i ? -0.38 : 0.16) - 0.09 * load;
        shoe.scale.set(1 + 0.05 * load, 1, 1);
      });
      lens.color.set("#d8ffe4").multiplyScalar(1 - 0.97 * presence);
      // Each foot takes its share of what comes under the door.
      bounce.intensity = 0.36 - 0.1 * steps[0] - 0.1 * steps[1] + 0.02 * feet;
    },
  };
}
