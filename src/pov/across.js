import * as THREE from "three";
import { noise, smooth } from "../animations/curves.js";
import { canvasTexture } from "../environments/objects.js";
import { STREET_Y, shopTexture } from "../environments/street.js";

// Across the street: the lit window and whoever stands in it, and the rest of
// the row, so that the street never stops where the picture of a front does.

// The facade is pushed back to make room for a real street, and enlarged by as
// much: from the bed the view is unchanged.
export const FACADE = 1.24;
const FRONT = { x: -14.99, z: 0.24, length: 24 * FACADE };

/** A room behind the glass: warm, vague, with a door and a lamp. */
function roomTexture() {
  return canvasTexture(280, 440, (ctx, w, h) => {
    const wall = ctx.createLinearGradient(0, 0, w, h);
    wall.addColorStop(0, "#8a5429");
    wall.addColorStop(0.55, "#a5683a");
    wall.addColorStop(1, "#5e371d");
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);
    ctx.filter = "blur(5px)";
    // Ceiling, far door ajar, a shelf, a picture.
    ctx.fillStyle = "#c08a55";
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = "#43281a";
    ctx.fillRect(166, 120, 74, 330);
    ctx.fillStyle = "#23150e";
    ctx.fillRect(214, 126, 24, 330);
    ctx.fillStyle = "#4d2f1c";
    ctx.fillRect(6, 170, 40, 280);
    ctx.fillRect(176, 66, 52, 34);
    const lamp = ctx.createRadialGradient(206, 92, 4, 206, 92, 130);
    lamp.addColorStop(0, "rgba(255,226,170,0.95)");
    lamp.addColorStop(0.2, "rgba(255,196,120,0.5)");
    lamp.addColorStop(1, "rgba(255,180,100,0)");
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, w, h);
    ctx.filter = "none";
    ctx.fillStyle = "#3a4348";
    ctx.fillRect(w * 0.47, 0, w * 0.055, h);
    ctx.fillRect(0, h * 0.436, w, h * 0.025);
  });
}

/** Out of focus, edges eaten by the light behind; head and body apart. */
function shapeTexture(draw) {
  return canvasTexture(128, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.filter = "blur(3px)";
    ctx.fillStyle = "#1c120c";
    draw(ctx, w, h);
    ctx.filter = "none";
  });
}

/** Someone stands in the lit window across the street, facing Adam. */
export function createWatcher() {
  const root = new THREE.Group();
  root.name = "Silhouette d’en face";
  root.position.set(-14.93, -1.43, 3.35);
  root.rotation.y = Math.PI / 2;
  const plane = (name, map, width, height, parent, at) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    );
    mesh.name = name;
    mesh.position.set(...at);
    parent.add(mesh);
    return mesh;
  };
  const room = plane(
    "Pièce éclairée",
    roomTexture(),
    2.03,
    2.4,
    root,
    [0, 0, 0],
  );
  const figure = new THREE.Group();
  // Behind the left-hand pane, as seen from his bed.
  figure.position.set(-0.5, -1.18, 0.01);
  root.add(figure);
  plane(
    "Corps",
    shapeTexture((ctx, w, h) => {
      ctx.beginPath();
      ctx.moveTo(18, h);
      ctx.bezierCurveTo(12, 130, 10, 60, 30, 40);
      ctx.bezierCurveTo(46, 28, 52, 26, 54, 8);
      ctx.lineTo(74, 8);
      ctx.bezierCurveTo(76, 26, 84, 30, 100, 44);
      ctx.bezierCurveTo(116, 66, 114, 130, 108, h);
      ctx.fill();
    }),
    0.92,
    1.86,
    figure,
    [0, 0.93, 0],
  ).renderOrder = 1;
  const neck = new THREE.Group();
  neck.position.set(0, 1.74, 0);
  figure.add(neck);
  plane(
    "Tête",
    shapeTexture((ctx, w, h) => {
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, 38, 84, 0, 0, 7);
      ctx.fill();
    }),
    0.44,
    0.56,
    neck,
    [0, 0.19, 0],
  ).renderOrder = 2;
  return {
    root,
    update(time, power) {
      root.visible = power > 0.05;
      room.material.color.setScalar(0.12 + 0.5 * power);
      // He breathes, then turns his head towards the scream, and back to Adam.
      figure.rotation.z = 0.012 * noise(time * 0.5, 91);
      neck.rotation.z =
        0.03 * noise(time * 0.7, 92) +
        0.16 * smooth(8.6, 9.1, time) * (1 - 0.7 * smooth(9.5, 9.9, time));
      neck.position.x = -0.03 * smooth(8.6, 9.1, time);
    },
  };
}

/** The same row of buildings going on, darker, into the mist. */
export function createDistance(scene, facade) {
  const root = new THREE.Group();
  root.name = "Fond de rue";
  scene.add(root);
  const wall = (name, map, colour, width, height, at, turn = Math.PI / 2) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({ map, color: colour, roughness: 1 }),
    );
    mesh.name = name;
    mesh.position.set(...at);
    mesh.rotation.y = turn;
    root.add(mesh);
    return mesh;
  };
  const { x, z, length } = FRONT;
  const shops = shopTexture(["", "PHARMACIE", "", "OPTIQUE", "BAR", ""]);
  for (const side of [-1, 1]) {
    const far = z + side * length;
    wall("Façade lointaine", facade, "#8f979c", length, 18 * FACADE, [
      x - 0.35,
      0.27,
      far,
    ]);
    wall("Commerces lointains", shops, "#8d9296", length, 3.4, [
      x - 0.3,
      STREET_Y + 1.75,
      far,
    ]);
    // The street bends: other fronts close the view, and their roofs.
    wall(
      "Immeuble du bout",
      facade,
      "#6d757b",
      length,
      18 * FACADE,
      [-8, -0.5, side * 40],
      side > 0 ? Math.PI : 0,
    );
    const roof = new THREE.Mesh(
      new THREE.PlaneGeometry(length, 3),
      new THREE.MeshBasicMaterial({ color: "#121a21", fog: false }),
    );
    roof.name = "Toits lointains";
    roof.position.set(x - 0.32, 12.5, far);
    roof.rotation.y = Math.PI / 2;
    root.add(roof);
  }
  // A breath of night mist low over the far crossing.
  const mist = canvasTexture(256, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const veil = ctx.createLinearGradient(0, h, 0, 0);
    veil.addColorStop(0, "rgba(120,146,166,0.5)");
    veil.addColorStop(1, "rgba(120,146,166,0)");
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, w, h);
  });
  for (const [far, opacity] of [
    [-17, 0.16],
    [-23, 0.26],
    [-29, 0.36],
  ]) {
    const veil = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 7),
      new THREE.MeshBasicMaterial({
        map: mist,
        transparent: true,
        opacity,
        depthWrite: false,
        fog: false,
        color: "#5d7486",
      }),
    );
    veil.name = "Brume";
    veil.position.set(-8.5, STREET_Y + 3.4, far);
    root.add(veil);
  }
  return root;
}
