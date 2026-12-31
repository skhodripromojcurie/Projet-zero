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
  // Creases: slack rings where a limb bends, long pulls elsewhere.
  float creased(vec3 p, float bend) {
    float bow = cutNoise(p * vec3(7.0, 3.0, 7.0));
    float rings = sin(p.y * 95.0 + 9.0 * bow + p.z * 30.0);
    float pulls = sin((p.x + 0.5 * p.y) * 55.0 + 11.0 * bow);
    return mix(0.45 * pulls * bow, rings, bend) * (0.4 + 0.9 * cutNoise(p * 16.0));
  }
  // Below zero inside a gash: a line from a to b, opened to a ragged width.
  float gash(vec3 p, vec3 a, vec3 b, float width) {
    vec3 ab = b - a;
    float k = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
    float open = width * sin(3.1416 * clamp(k, 0.06, 0.94));
    return length(p - a - ab * k) - open * (0.55 + 0.9 * cutNoise(p * 38.0));
  }`;

// `cut` opens onto nothing (a hem in shreds); `bare` opens onto hurt skin, since
// the body has no surface under its clothes.
const CUTS = {
  Sweat_anthracite_tisse: `
    float ragged = cutNoise(vRest * vec3(30.0, 6.0, 30.0));
    float cut = vRest.y - 0.955 - 0.15 * ragged * ragged;
    // Right sleeve torn off above the elbow, the shoulder seam gone.
    float bare = vRest.x < -0.2 ? vRest.x + 0.31 + 0.09 * ragged : 1.0;
    bare = min(bare, gash(vRest, vec3(0.24, 1.4, 0.02), vec3(0.42, 1.17, 0.12), 0.036));
    bare = min(bare, gash(vRest, vec3(-0.15, 1.46, 0.08), vec3(0.05, 1.14, 0.17), 0.05));
    bare = min(bare, gash(vRest, vec3(0.1, 1.34, 0.13), vec3(-0.02, 1.08, 0.15), 0.03));
    bare = min(bare, gash(vRest, vec3(-0.17, 1.3, 0.06), vec3(-0.14, 1.03, 0.08), 0.055));
    bare = min(bare, gash(vRest, vec3(-0.21, 1.5, 0.0), vec3(-0.15, 1.33, -0.07), 0.045));
    bare = min(bare, gash(vRest, vec3(0.12, 1.42, -0.1), vec3(-0.06, 1.12, -0.09), 0.04));`,
  Jean_indigo_use: `
    float ragged = cutNoise(vRest * vec3(34.0, 5.0, 34.0));
    float cut = vRest.y - 0.09 - 0.08 * ragged;
    // Right leg in shreds from the shin; both knees and a thigh are through.
    float bare = vRest.x < 0.0 ? vRest.y - 0.16 - 0.4 * ragged * ragged : 1.0;
    bare = min(bare, gash(vRest, vec3(0.08, 0.58, 0.08), vec3(0.18, 0.49, 0.07), 0.055));
    bare = min(bare, gash(vRest, vec3(0.12, 0.86, 0.09), vec3(0.17, 0.68, 0.07), 0.04));
    bare = min(bare, gash(vRest, vec3(-0.16, 0.88, 0.05), vec3(-0.17, 0.6, 0.03), 0.05));
    bare = min(bare, gash(vRest, vec3(-0.08, 0.6, 0.08), vec3(-0.17, 0.5, 0.05), 0.055));`,
};
const CLOTH = {
  Sweat_anthracite_tisse: "vec3(0.03, 0.033, 0.032)",
  Jean_indigo_use: "vec3(0.011, 0.013, 0.019)",
};

function wear(material) {
  const worn = material.clone();
  const cuts = CUTS[material.name];
  worn.side = cuts ? THREE.DoubleSide : material.side;
  // A bare forearm is thinner than the sleeve it lost.
  const pull = cuts?.includes("sleeve")
    ? "\ntransformed -= normal * 0.02 * smoothstep(-0.34, -0.4, position.x);"
    : "";
  worn.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\nvRest = position;${pull}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>${GLSL}`)
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        ${cuts ? `${cuts}\nif (cut < 0.0) discard;` : "float cut = 1.0; float bare = 1.0;"}
        float dirt = cutNoise(vRest * 9.0) * 0.6 + cutNoise(vRest * 31.0) * 0.4;
        ${
          cuts
            ? `float weave = dot(diffuseColor.rgb, vec3(0.33));
        diffuseColor.rgb = ${CLOTH[material.name]} * (0.5 + 26.0 * weave) * (0.7 + 0.6 * cutNoise(vRest * 55.0));
        // Threads whiten along a tear, then darken where it soaked.
        diffuseColor.rgb *= 1.0 + 1.6 * (1.0 - smoothstep(0.0, 0.006, min(cut, bare)));
        float reach = max(
          smoothstep(0.34, 0.05, distance(vRest, vec3(-0.03, 1.36, 0.12))),
          max(smoothstep(0.22, 0.04, distance(vRest, vec3(-0.17, 1.02, 0.05))),
              0.8 * smoothstep(0.2, 0.05, distance(vRest, vec3(0.13, 0.5, 0.06)))));
        float soaked = smoothstep(0.62, 0.95, reach + 0.75 * cutNoise(vRest * 13.0) + 0.25 * cutNoise(vRest * 40.0));
        // Grime, soft and everywhere, heavier near the ground.
        diffuseColor.rgb *= 1.0 - 0.55 * smoothstep(0.35, 0.8, dirt + 0.25 * smoothstep(0.9, 0.2, vRest.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.006, 0.0014, 0.001), 0.88 * soaked);
        if (bare < 0.0) {
          // Grey skin, scored and wet with blood, in the shade of the cloth.
          float score = smoothstep(0.55, 0.62, cutNoise(vRest * vec3(60.0, 14.0, 60.0)));
          float raw = smoothstep(0.35, 0.65, cutNoise(vRest * 21.0) + 0.35 * reach);
          diffuseColor.rgb = mix(vec3(0.05, 0.046, 0.039), vec3(0.013, 0.0024, 0.0018), raw);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.004, 0.0006, 0.0005), max(score, 0.0));
          diffuseColor.rgb *= 0.25 + 0.75 * smoothstep(0.0, 0.014, -bare);
        }`
            : `diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.33))), diffuseColor.rgb, 0.4);
        diffuseColor.rgb *= vec3(0.24, 0.26, 0.24) * (1.15 - 0.75 * smoothstep(0.4, 0.7, dirt));
        // Hands that dug through something, blood run down from the jaw.
        float hand = smoothstep(0.4, 0.5, abs(vRest.x));
        float caked = smoothstep(0.42, 0.6, 0.75 * cutNoise(vRest * 26.0) + 0.35 * hand);
        float throat = smoothstep(1.44, 1.5, vRest.y) * step(abs(vRest.x), 0.12);
        float run = smoothstep(0.45, 0.6, cutNoise(vRest * vec3(48.0, 5.0, 48.0)) + 0.1);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.016, 0.0022, 0.0016), 0.92 * max(hand * caked, throat * run));
        // The face stays a guess: soaked from the nose down, eyes in the dark.
        float face = smoothstep(1.52, 1.6, vRest.y);
        diffuseColor.rgb *= mix(1.0, 0.3, face);
        float mouth = smoothstep(0.075, 0.03, distance(vRest * vec3(1.0, 0.8, 0.6), vec3(0.0, 1.288, 0.09)) + 0.03 * dirt);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.006, 0.0014, 0.001), mouth);
        diffuseColor.rgb *= 1.0 - 0.9 * smoothstep(0.03, 0.012, distance(vec3(abs(vRest.x), vRest.yz), vec3(0.032, 1.682, 0.135)));`
        }`,
      );
    if (cuts)
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          float elbow = smoothstep(0.17, 0.04, abs(abs(vRest.x) - 0.43)) * step(1.0, vRest.y);
          float knee = smoothstep(0.17, 0.03, abs(vRest.y - 0.5)) * step(vRest.y, 0.9);
          float h = 0.0024 * creased(vRest, max(elbow, knee));
          vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
          vec3 r1 = cross(dy, normal), r2 = cross(normal, dx);
          float det = dot(dx, r1);
          vec3 slope = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
          normal = normalize(abs(det) * normal - slope);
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
