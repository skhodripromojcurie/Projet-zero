import * as THREE from "three";
import { noise } from "../animations/curves.js";

// Same body as Adam's; what he wears has been through something. Cloth is cut
// in the shader from the position of each point at rest, so tears follow the
// body and never slide.
const GLSL = `
  varying vec3 vRest;
  float cutHash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float cutNoise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(cutHash(i), cutHash(i + vec3(1, 0, 0)), f.x),
          mix(cutHash(i + vec3(0, 1, 0)), cutHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(cutHash(i + vec3(0, 0, 1)), cutHash(i + vec3(1, 0, 1)), f.x),
          mix(cutHash(i + vec3(0, 1, 1)), cutHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  // Below zero inside a gash: a line from a to b, opened to a ragged width.
  float gash(vec3 p, vec3 a, vec3 b, float width) {
    vec3 ab = b - a;
    float k = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
    float open = width * sin(3.1416 * clamp(k, 0.06, 0.94));
    return length(p - a - ab * k) - open * (0.55 + 0.9 * cutNoise(p * 38.0));
  }`;

const CUTS = {
  Sweat_anthracite_tisse: `
    float ragged = cutNoise(vRest * vec3(30.0, 6.0, 30.0));
    float cut = vRest.y - 0.955 - 0.13 * ragged * ragged;
    // Right sleeve torn away above the elbow; the left one split along the arm.
    if (vRest.x < -0.24) cut = min(cut, vRest.x + 0.335 + 0.07 * ragged);
    cut = min(cut, gash(vRest, vec3(0.24, 1.4, 0.02), vec3(0.42, 1.17, 0.12), 0.034));
    cut = min(cut, gash(vRest, vec3(-0.13, 1.44, 0.1), vec3(0.04, 1.16, 0.17), 0.036));
    cut = min(cut, gash(vRest, vec3(-0.17, 1.3, 0.06), vec3(-0.14, 1.03, 0.08), 0.05));
    cut = min(cut, gash(vRest, vec3(-0.19, 1.5, 0.0), vec3(-0.15, 1.33, -0.07), 0.04));
    cut = min(cut, gash(vRest, vec3(0.12, 1.42, -0.1), vec3(-0.06, 1.12, -0.09), 0.036));`,
  Jean_indigo_use: `
    float ragged = cutNoise(vRest * vec3(34.0, 5.0, 34.0));
    // Right leg in shreds from the shin; the left knee is through.
    float cut = 1.0;
    if (vRest.x < 0.0) cut = vRest.y - 0.2 - 0.36 * ragged * ragged;
    else cut = vRest.y - 0.09 - 0.08 * ragged;
    cut = min(cut, gash(vRest, vec3(0.09, 0.57, 0.08), vec3(0.17, 0.5, 0.08), 0.05));
    cut = min(cut, gash(vRest, vec3(-0.16, 0.88, 0.05), vec3(-0.17, 0.6, 0.03), 0.045));
    cut = min(cut, gash(vRest, vec3(-0.08, 0.6, 0.08), vec3(-0.17, 0.5, 0.05), 0.05));`,
};
const CLOTH = {
  Sweat_anthracite_tisse: "vec3(0.021, 0.026, 0.028)",
  Jean_indigo_use: "vec3(0.017, 0.015, 0.013)",
};

function wear(material) {
  const worn = material.clone();
  const cuts = CUTS[material.name];
  worn.side = cuts ? THREE.DoubleSide : material.side;
  worn.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvRest = position;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>${GLSL}`)
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        ${cuts ? `${cuts}\nif (cut < 0.0) discard;` : "float cut = 1.0;"}
        float dirt = cutNoise(vRest * 9.0) * 0.6 + cutNoise(vRest * 31.0) * 0.4;
        ${
          cuts
            ? `float weave = dot(diffuseColor.rgb, vec3(0.33));
        diffuseColor.rgb = ${CLOTH[material.name]} * (0.5 + 26.0 * weave) * (0.7 + 0.6 * cutNoise(vRest * 55.0));
        // Threads whiten along a tear, then darken where it soaked.
        diffuseColor.rgb *= 1.0 + 1.6 * (1.0 - smoothstep(0.0, 0.006, cut));
        float reach = max(
          smoothstep(0.34, 0.05, distance(vRest, vec3(-0.03, 1.36, 0.12))),
          max(smoothstep(0.22, 0.04, distance(vRest, vec3(-0.17, 1.02, 0.05))),
              0.8 * smoothstep(0.2, 0.05, distance(vRest, vec3(0.13, 0.5, 0.06)))));
        float soaked = smoothstep(0.62, 0.95, reach + 0.55 * cutNoise(vRest * 13.0) + 0.2 * cutNoise(vRest * 40.0));
        // Grime, soft and everywhere, heavier near the ground.
        diffuseColor.rgb *= 1.0 - 0.55 * smoothstep(0.35, 0.8, dirt + 0.25 * smoothstep(0.9, 0.2, vRest.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.006, 0.0014, 0.001), 0.88 * soaked);`
            : `diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.33))), diffuseColor.rgb, 0.4);
        diffuseColor.rgb *= vec3(0.24, 0.26, 0.24) * (1.15 - 0.75 * smoothstep(0.4, 0.7, dirt));
        // The face stays a guess: soaked from the nose down, eyes in the dark.
        float face = smoothstep(1.52, 1.6, vRest.y);
        diffuseColor.rgb *= mix(1.0, 0.3, face);
        float mouth = smoothstep(0.075, 0.03, distance(vRest * vec3(1.0, 0.8, 0.6), vec3(0.0, 1.288, 0.09)) + 0.03 * dirt);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.006, 0.0014, 0.001), mouth);
        diffuseColor.rgb *= 1.0 - 0.9 * smoothstep(0.03, 0.012, distance(vec3(abs(vRest.x), vRest.yz), vec3(0.032, 1.682, 0.135)));`
        }`,
      );
    // Worn cloth and dry skin do not shine.
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_physical_fragment>",
      `#include <lights_physical_fragment>
      material.specularColor = vec3(0.003);
      material.specularColorBlended = vec3(0.003);
      material.specularF90 = 0.02;`,
    );
  };
  worn.customProgramCacheKey = () => `use-${material.name}`;
  return worn;
}

// Strips that still hang by one end: [bone, at rest, length, width, turn].
const RAGS = [
  ["pelvis", [-0.13, 1.0, 0.13], 0.23, 0.043, 0.1],
  ["pelvis", [0.05, 0.99, 0.145], 0.16, 0.037, 0],
  ["pelvis", [0.15, 1.0, 0.08], 0.26, 0.05, 1.1],
  ["pelvis", [-0.17, 1.0, -0.02], 0.29, 0.05, -1.5],
  ["pelvis", [0.03, 1.0, -0.1], 0.23, 0.056, 3.1],
];

function strip(length, width, seed) {
  const geometry = new THREE.PlaneGeometry(width, length, 3, 6);
  geometry.translate(0, -length / 2, 0);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const down = -p.getY(i) / length;
    const taper = 1 - down * (0.55 + 0.45 * noise(p.getX(i) * 90 + seed, 5));
    p.setX(
      i,
      p.getX(i) * taper + 0.02 * down * (noise(down * 4 + seed, 6) - 0.5),
    );
    p.setZ(i, 0.03 * down * down + 0.02 * noise(down * 5 + seed, 7) * down);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** The runner wears it intact; `update` swaps to the torn version. */
export function dressStranger(root) {
  const looks = [];
  root.updateMatrixWorld(true);
  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    const plain = [object.material].flat().map((material) => {
      const dark = material.clone();
      dark.color.multiplyScalar(0.3);
      return dark;
    });
    const torn = [object.material].flat().map(wear);
    const one = (list) => (list.length === 1 ? list[0] : list);
    looks.push({ object, plain: one(plain), torn: one(torn) });
  });
  const cloth = {
    pelvis: "#1c2426",
  };
  const rags = RAGS.flatMap(([bone, at, length, width, turn], i) => {
    const parent = root.getObjectByName(bone);
    if (!parent) return [];
    const mesh = new THREE.Mesh(
      strip(length, width, i * 3.7),
      new THREE.MeshLambertMaterial({
        color: cloth[bone],
        side: THREE.DoubleSide,
      }),
    );
    mesh.name = "Lambeau";
    mesh.castShadow = true;
    mesh.position.set(...at);
    mesh.rotation.y = turn;
    root.add(mesh);
    mesh.updateMatrixWorld(true);
    parent.attach(mesh);
    return [{ mesh, parent, turn, seed: i * 11 }];
  });
  // Torn cloth hangs straight down whatever the limb does, and sways a little.
  const hang = new THREE.Euler();
  const facing = new THREE.Quaternion();
  const above = new THREE.Quaternion();
  return (torn, time) => {
    for (const look of looks)
      look.object.material = torn ? look.torn : look.plain;
    root.updateMatrixWorld(true);
    root.getWorldQuaternion(facing);
    for (const { mesh, parent, turn, seed } of rags) {
      mesh.visible = torn;
      hang.set(0.5 * (noise(time * 1.9, seed) - 0.5) - 0.12, turn, 0, "YXZ");
      mesh.quaternion
        .setFromEuler(hang)
        .premultiply(facing)
        .premultiply(parent.getWorldQuaternion(above).invert());
    }
  };
}
