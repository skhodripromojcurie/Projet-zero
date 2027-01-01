import * as THREE from "three";
import { NOISE } from "../characters/surface.js";
/**
 * Nothing real is one flat colour: paint yellows, wood and metal get handled.
 * Read on the object itself, so that the wear moves with it.
 */
function wear(shader) {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvRest = position;",
    );
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${NOISE}`)
    .replace(
      "#include <roughnessmap_fragment>",
      `#include <roughnessmap_fragment>
      float worn = 0.5 * pzNoise(vRest * 2.7 + 3.1) + 0.3 * pzNoise(vRest * 13.0) + 0.2 * pzNoise(vRest * 90.0);
      diffuseColor.rgb *= 0.82 + 0.34 * worn;
      roughnessFactor = clamp(roughnessFactor * (0.8 + 0.4 * worn), 0.05, 1.0);`,
    );
}

export const material = (color, roughness = 0.85, extra = {}) => {
  const made = new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  if (!extra.map && !extra.transparent && !extra.emissive) {
    made.onBeforeCompile = wear;
    made.customProgramCacheKey = () => "usure";
  }
  return made;
};
export function box(parent, name, size, position, mat) {
  const object = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  object.name = name;
  object.position.set(...position);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
export function sphere(parent, name, size, position, mat) {
  const object = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), mat);
  object.name = name;
  object.scale.set(...size);
  object.position.set(...position);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
export function group(parent, name, position = [0, 0, 0]) {
  const object = new THREE.Group();
  object.name = name;
  object.position.set(...position);
  parent.add(object);
  return object;
}
export function canvasTexture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
