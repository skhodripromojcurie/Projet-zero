import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createPose } from "../animations/humanoid.js";
import { infected, living } from "../actors/acting.js";
import { createPlayer } from "../actors/cast.js";
import { readCharacterEntry } from "../characters/registry.js";
import { loadRiggedCharacter } from "../characters/gltf.js";
import { createIronBar } from "../environments/iron-bar.js";
import { createCart } from "../environments/landing.js";
import { createShop } from "../environments/shop.js";
import { SHOP, STORE } from "../environments/shop-plan.js";
import { cartonAt } from "../ep3/props.js";
import { createPanel } from "../pov/panel.js";
import { DEFAULT_CONFIG } from "../scenes/config.js";
import { createRenderer } from "../scenes/rendering.js";

// Every model of the series, one at a time, in the engine that films it.
const MODELS = [
  { id: "voisin", name: "Le voisin" },
  { id: "enfant", name: "Son fils", height: 1.25 },
  { id: "infecte-a", name: "Infecté 1", ill: true },
  { id: "infecte-b", name: "Infecté 2", ill: true },
  { id: "infecte-c", name: "Infecté 3", ill: true },
  { id: "infecte-d", name: "Infectée 4", ill: true },
  { id: "infecte-employe", name: "L’ex-employé", ill: true },
  { id: "chariot", name: "Chariot", height: 1.05, build: buildCart },
  { id: "barre", name: "Barre de fer", height: 0.84, build: buildBar },
  {
    id: "commerce",
    name: "Commerce et réserve",
    height: 1.4,
    face: 0.35,
    above: 1.5,
    build: buildShop,
  },
  { id: "carte-arme", name: "Carte d’arme", ...card("bar") },
  { id: "carte-experience", name: "Expérience", ...card("kill") },
  { id: "carte-bonus", name: "Bonus", ...card("bonus") },
  { id: "carte-niveau", name: "Niveau", ...card("level") },
];

/** A page of the System, as it is drawn in the episodes. */
function card(page) {
  const build = (parent) => {
    const root = new THREE.Group();
    const { mesh, set } = createPanel();
    set(page, 1, 0, 0);
    mesh.scale.setScalar(2.4);
    mesh.position.y = 0.6;
    root.add(mesh);
    parent.add(root);
    return root;
  };
  return { height: 1.2, face: 0.6, build };
}

function buildBar(parent) {
  const root = new THREE.Group();
  createIronBar(root).position.y = 0.15;
  parent.add(root);
  return root;
}

/** The set without its roof, as a model on a table. */
function buildShop(parent) {
  const root = new THREE.Group();
  const small = new THREE.Group();
  const { root: shop, load } = createShop(small);
  for (const name of ["Faux plafond", "Plafond"])
    shop.getObjectByName(name).visible = false;
  load.forEach((one, i) => {
    const { position, rotation } = cartonAt(i, 0);
    one.position.set(position[0], position[1] - SHOP.floor, position[2]);
    one.rotation.set(...rotation, "YXZ");
  });
  shop.position.set(
    -(SHOP.front + STORE.back) / 2,
    0,
    -(SHOP.left + SHOP.right) / 2,
  );
  small.scale.setScalar(0.12);
  small.position.y = 0.02;
  // Its own lights are made for the real size.
  small.traverse((one) => {
    if (one.isLight) one.visible = false;
  });
  root.add(small);
  parent.add(root);
  return root;
}

function buildCart(scene) {
  const root = new THREE.Group();
  createCart(root).root.rotation.y = -Math.PI / 2;
  scene.add(root);
  return root;
}

const $ = (id) => document.getElementById(id);
const canvas = $("scene");
const renderer = createRenderer(canvas);
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
scene.background = new THREE.Color("#2b3034");
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
const camera = new THREE.PerspectiveCamera(26, 9 / 16, 0.1, 30);
const key = new THREE.DirectionalLight("#fff1e0", 2.4);
key.position.set(1.8, 3, 3);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, {
  left: -1.5,
  right: 1.5,
  top: 2.2,
  bottom: -0.5,
});
key.shadow.bias = -0.0005;
const rim = new THREE.DirectionalLight("#8fb8e6", 2);
rim.position.set(-2.4, 2.2, -2.4);
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(3, 48).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: "#3a4045", roughness: 0.95 }),
);
floor.receiveShadow = true;
scene.add(key, rim, floor);

const loaded = new Map();
let current = null;
let turn = 0.785;
let near = false;

function show() {
  if (!current) return;
  const { root, height = 1.8, face = height - 0.13 } = current;
  for (const other of loaded.values()) other.root.visible = other === current;
  current.stand?.();
  root.rotation.y = turn;
  const aim = near ? face : height / 2;
  const far = near
    ? 1.35
    : (height + 0.35) / (2 * Math.tan((13 * Math.PI) / 180));
  camera.position.set(0, aim + 0.02 + (current.above ?? 0) * far * 0.4, far);
  camera.lookAt(0, aim, 0);
  renderer.render(scene, camera);
}

async function choose(id) {
  const model = MODELS.find((one) => one.id === id) ?? MODELS[0];
  for (const button of $("choice").children)
    button.setAttribute("aria-current", String(button.dataset.id === model.id));
  if (!loaded.has(model.id)) {
    $("status").hidden = false;
    if (model.build)
      loaded.set(model.id, { ...model, root: model.build(scene) });
    else {
      const entry = await readCharacterEntry(model.id);
      const character = await loadRiggedCharacter(entry.url, entry);
      const player = createPlayer(scene, character);
      const stand = () => {
        const walk = { phase: 0.25, speed: 0 };
        // Close up, he looks up: a face is what one came to see.
        const pose = near
          ? Object.assign(createPose(), {
              face: (model.ill ? infected : living)(2.2, {
                ...walk,
                hunt: 0.4,
                fear: 0.1,
                seed: 3,
              }).face,
            })
          : model.ill
            ? infected(2.2, { ...walk, hunt: 0.25, seed: 3 })
            : living(2.2, { ...walk, fear: 0.1, seed: 12 });
        player.apply(
          { pose, position: [0, 0, 0], yaw: turn },
          DEFAULT_CONFIG,
          0,
        );
      };
      loaded.set(model.id, { ...model, root: player.root, stand });
    }
  }
  current = loaded.get(model.id);
  $("status").hidden = true;
  show();
}

function resize() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  show();
}

for (const { id, name } of MODELS) {
  const button = document.createElement("button");
  button.dataset.id = id;
  button.textContent = name;
  button.addEventListener("click", () => choose(id));
  $("choice").append(button);
}
for (const button of document.querySelectorAll("[data-turn]"))
  button.addEventListener("click", () => {
    turn = Number(button.dataset.turn);
    show();
  });
$("near").addEventListener("click", () => {
  near = !near;
  $("near").setAttribute("aria-pressed", String(near));
  show();
});
// Turn it by hand, on a phone as with a mouse.
let grabbed = null;
canvas.style.touchAction = "none";
canvas.addEventListener("pointerdown", (event) => {
  grabbed = event.clientX - turn * 120;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", (event) => {
  if (grabbed === null) return;
  turn = (event.clientX - grabbed) / 120;
  show();
});
canvas.addEventListener("pointerup", () => (grabbed = null));

new ResizeObserver(resize).observe(canvas);
try {
  await choose(new URLSearchParams(location.search).get("modele"));
  document.body.dataset.ready = "true";
  window.models = {
    choose,
    view: (angle, close) => ((turn = angle), (near = close), show()),
  };
} catch (error) {
  console.error(error);
  $("status").textContent = `Modèle indisponible. ${error.message}`;
}
