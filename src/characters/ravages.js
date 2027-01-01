import * as THREE from "three";
import { NOISE } from "./surface.js";

// What the infection does to a face, and what a life does to a pair of hands.
// Everything is read on the body at rest, from its own eyes, teeth and joints:
// the same code fits any model of the series.

const n = (v) => v.toFixed(5);
const vec = (v) => `vec3(${v.map(n).join(",")})`;

/** Where the eyes and the mouth are on this body, in its rest pose. */
export function faceOf(root) {
  const box = (name) => {
    let found = null;
    root.traverse((object) => {
      if (object.isMesh && object.material.name === name) found ??= object;
    });
    return found
      ? new THREE.Box3().setFromBufferAttribute(
          found.geometry.attributes.position,
        )
      : null;
  };
  const eyes = box("Yeux");
  const teeth = box("Dents");
  if (!eyes || !teeth) return null;
  return {
    eye: [0.031, (eyes.min.y + eyes.max.y) / 2, eyes.max.z],
    mouth: [0, (teeth.min.y + teeth.max.y) / 2 - 0.002, teeth.max.z + 0.01],
  };
}

const extend = (material, key, edit) => {
  const before = material.onBeforeCompile;
  const old = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    edit(shader);
  };
  material.customProgramCacheKey = () => `${old}-${key}`;
  material.needsUpdate = true;
  return material;
};

/**
 * Recent, not rotten: grey and yellow skin, sunken eyes, torn lips, dried blood
 * on the chin, one scraped cheek. `side` (±1) is the side that suffered most.
 * Expects a material already given its relief (it declares vRest and the noise).
 */
export function ravage(material, { eye, mouth }, { seed = 0, side = 1 } = {}) {
  return extend(material, `ravage-${seed}-${side}-${eye[1]}`, (shader) => {
    // The jaw no longer closes straight.
    shader.vertexShader = shader.vertexShader.replace(
      "vRest = position;",
      `vRest = position;
      transformed.x += ${n(0.0065 * side)} * smoothstep(${n(mouth[1] + 0.004)}, ${n(mouth[1] - 0.03)}, position.y)
        * smoothstep(${n(mouth[2] - 0.1)}, ${n(mouth[2] - 0.03)}, position.z) * step(${n(mouth[1] - 0.09)}, position.y);`,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float pzWet = 0.0;
        {
          vec3 q = vRest + ${n(seed)};
          vec3 s = vec3(vRest.x * ${n(side)}, vRest.yz);
          float grain = pzNoise(q * 95.0);
          float pool = smoothstep(0.42, 0.72, 0.65 * pzNoise(q * 11.0) + 0.35 * pzNoise(q * 37.0));
          float bile = smoothstep(0.48, 0.78, pzNoise(q * 7.0 + 7.0));
          float ash = smoothstep(0.45, 0.7, pzNoise(q * 15.0 + 21.0));
          float vein = smoothstep(0.05, 0.0, abs(pzNoise(q * 27.0 + 2.0 * pzNoise(q * 11.0)) - 0.5)) * smoothstep(0.3, 0.6, pzNoise(q * 5.0 + 3.0));
          float grey = dot(diffuseColor.rgb, vec3(0.33));
          diffuseColor.rgb = mix(diffuseColor.rgb, grey * vec3(1.0, 1.0, 0.86), 0.45);
          // Ashen on dark skin, dull on pale skin.
          diffuseColor.rgb *= mix(1.7, 0.62, smoothstep(0.06, 0.32, grey));
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.46, 0.66), 0.75 * pool);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(1.05, 0.95, 0.6), 0.6 * bile);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.7, 0.68), 0.6 * ash);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.42, 0.36, 0.55), 0.62 * vein);

          float front = smoothstep(${n(mouth[2] - 0.075)}, ${n(mouth[2] - 0.04)}, vRest.z);
          // Sunken, bruised eyes, one worse than the other.
          for (int i = 0; i < 2; i++) {
            float k = i == 0 ? 1.0 : -1.0;
            vec3 d = (s - vec3(k * ${n(eye[0])}, ${n(eye[1] - 0.004)}, ${n(eye[2])})) * vec3(0.85, 1.15, 0.6);
            float ring = smoothstep(0.034, 0.011, length(d) + 0.008 * (grain - 0.5));
            diffuseColor.rgb *= mix(vec3(1.0), vec3(0.27, 0.16, 0.22), ring * (i == 0 ? 0.92 : 0.7));
          }
          // Hollow cheeks.
          float hollow = smoothstep(0.03, 0.006, length((abs(vRest.x) - 0.049) * 1.0) + 0.6 * abs(vRest.y - ${n(mouth[1] + 0.016)}));
          diffuseColor.rgb *= 1.0 - 0.45 * hollow * (s.x > 0.0 ? 1.0 : 0.6);

          // Split lips, and what ran from them.
          vec2 lip = vec2((s.x - 0.004) * 0.72, (vRest.y - ${n(mouth[1])}) * 1.25);
          float torn = pzNoise(q * vec3(210.0, 60.0, 90.0));
          float mouthful = front * smoothstep(0.034, 0.012, length(lip) + 0.02 * (grain - 0.4));
          float run = front * smoothstep(0.5, 0.66, pzNoise(q * vec3(120.0, 9.0, 60.0)))
            * smoothstep(0.03, 0.012, abs(s.x - 0.012)) * step(vRest.y, ${n(mouth[1])}) * smoothstep(${n(mouth[1] - 0.11)}, ${n(mouth[1] - 0.03)}, vRest.y);
          float crust = clamp(max(mouthful, 0.9 * run), 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.05, 0.008, 0.008), vec3(0.07, 0.014, 0.012), torn), 0.9 * crust);
          // The cheek that met the ground.
          vec3 c = (s - vec3(0.047, ${n(eye[1] - 0.036)}, ${n(eye[2] - 0.022)})) * vec3(1.0, 0.8, 0.7);
          float ragged = length(c) + 0.016 * (pzNoise(q * 55.0) - 0.5) + 0.009 * (pzNoise(q * vec3(40.0, 220.0, 40.0)) - 0.5);
          float raw = smoothstep(0.02, 0.013, ragged);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.3, 0.38), smoothstep(0.036, 0.018, ragged));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.045, 0.007, 0.007), vec3(0.085, 0.015, 0.012), pzNoise(q * 130.0)), 0.92 * raw);
          // Dirt and blood under the nails, up to the wrists.
          float hand = smoothstep(0.36, 0.5, abs(vRest.x));
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.4, 0.27, 0.25), hand * smoothstep(0.36, 0.66, pzNoise(q * 21.0)));
          pzWet = max(0.5 * crust, raw);
        }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(max(roughnessFactor, 0.72), 0.34, pzWet);`,
      );
  });
}

/** A veil over the cornea, thicker on one side; the whites turn yellow and red. */
export function cloudEyes(material, side = 1) {
  return extend(material, `voile-${side}`, (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvRest = position;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${NOISE}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          float worse = step(0.0, vRest.x * ${n(side)});
          float milk = mix(0.22, 0.52, worse) * (0.75 + 0.5 * pzNoise(vRest * 260.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.31, 0.25), clamp(milk, 0.0, 0.85));
          float burst = smoothstep(0.07, 0.0, abs(pzNoise(vRest * 330.0) - 0.5)) * smoothstep(0.4, 0.7, pzNoise(vRest * 90.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.03, 0.025), 0.6 * burst);
          diffuseColor.rgb *= 0.42;
        }`,
      );
  });
}

/** Torn here and there, never everywhere: a dark hole, frayed threads round it. */
export function tatter(material, seed = 0) {
  return extend(material, `dechire-${seed}`, (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      {
        vec3 q = vRest * vec3(15.0, 8.0, 15.0) + ${n(seed)};
        float cut = pzNoise(q) + 0.09 * (pzNoise(vRest * 120.0) - 0.5);
        float threads = 0.5 + 0.5 * sin(vRest.x * 2600.0 + 3.0 * pzNoise(vRest * 90.0));
        float rim = smoothstep(0.82, 0.85, cut) * (1.0 - smoothstep(0.86, 0.885, cut));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + 0.03, 0.7 * rim * threads);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.032, 0.027), smoothstep(0.87, 0.89, cut));
      }`,
    );
  });
}

/* ---- Adam's hands --------------------------------------------------------- */
const LONG = ["index", "middle", "ring", "pinky"];

/** Joints of both hands in the space of the mesh at rest. */
function joints(mesh) {
  const { bones, boneInverses } = mesh.skeleton;
  const back = mesh.bindMatrix.clone().invert();
  const at = (name) => {
    const i = bones.findIndex((bone) => bone.name === name);
    return i < 0
      ? null
      : new THREE.Vector3()
          .setFromMatrixPosition(boneInverses[i].clone().invert())
          .applyMatrix4(back);
  };
  return ["l", "r"].map((s) => {
    const wrist = at(`hand_${s}`);
    const fingers = LONG.map((f) =>
      [1, 2, 3].map((i) => at(`${f}_0${i}_${s}`)),
    );
    const along = fingers[1][0].clone().sub(wrist);
    const across = fingers[0][0].clone().sub(fingers[3][0]);
    const palm = along.cross(across).normalize();
    if (s === "r") palm.negate();
    return {
      wrist,
      elbow: at(`lowerarm_${s}`),
      fingers,
      dorsal: palm.negate(),
    };
  });
}

const CARVE = `
  {
    vec3 px = dFdx(vRest), py = dFdy(vRest);
    float h = pzShape(vRest);
    vec2 dh = vec2(pzShape(vRest + px) - h, pzShape(vRest + py) - h);
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
    float det = dot(sx, r1) * faceDirection;
    normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2));
  }`;

const onRest = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvRest = position;",
    );
};

/**
 * His hands are half of every picture: knuckles, tendons and veins that catch
 * the light, colour where the blood comes near, and a skin that stays in the
 * same light as the room. His sleeves gather at the wrist.
 */
export function carveHands(root) {
  root.updateMatrixWorld(true);
  root.traverse((object) => {
    if (!object.isSkinnedMesh) return;
    const { name } = object.material;
    if (name === "Adam_Morel.body") {
      const hands = joints(object);
      const list = [];
      for (const { fingers, dorsal } of hands)
        for (const finger of fingers)
          finger.forEach((p, i) => {
            const next = finger[i + 1] ?? p;
            const from = finger[i + 1] ? p : finger[i - 1];
            const d = next.clone().sub(from).normalize();
            list.push({ p, d, dorsal, size: [1, 0.62, 0.5][i], i });
          });
      const array = (pick) => list.map(pick);
      const uniforms = {
        pzAt: { value: array(({ p }) => p) },
        pzAlong: { value: array(({ d }) => d) },
        pzBack: { value: array(({ dorsal }) => dorsal) },
        pzSize: { value: array(({ size }) => size) },
        pzWrist: { value: hands.map(({ wrist }) => wrist) },
      };
      object.material = extend(object.material.clone(), "mains", (shader) => {
        onRest(shader);
        Object.assign(shader.uniforms, uniforms);
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>\n${NOISE}
            uniform vec3 pzAt[${list.length}]; uniform vec3 pzAlong[${list.length}]; uniform vec3 pzBack[${list.length}];
            uniform float pzSize[${list.length}]; uniform vec3 pzWrist[2];
            float pzShape(vec3 p) {
              int s = p.x * pzWrist[0].x > 0.0 ? 0 : 1;
              vec3 w = pzWrist[s];
              if (distance(p, w) > 0.24) return 0.0;
              float h = 0.0;
              for (int i = 0; i < ${list.length / 2}; i++) {
                int k = i + s * ${list.length / 2};
                vec3 d = p - pzAt[k];
                float up = smoothstep(-0.002, 0.005, dot(d, pzBack[k]));
                float r = length(d - dot(d, pzBack[k]) * pzBack[k]);
                float size = pzSize[k];
                if (i % 3 == 0) {
                  // The knuckle, and the tendon that runs to it.
                  h += up * 0.0022 * exp(-pow(r / 0.0085, 2.0));
                  vec3 t = pzAt[k] - w; float u = clamp(dot(p - w, t) / dot(t, t), 0.0, 1.0);
                  vec3 o = p - w - u * t; o -= dot(o, pzBack[k]) * pzBack[k];
                  h += up * 0.0016 * exp(-pow(length(o) / 0.0026, 2.0)) * smoothstep(0.1, 0.5, u) * (1.0 - smoothstep(0.9, 1.0, u));
                } else {
                  // Skin folded over the joint.
                  float a = dot(d, pzAlong[k]);
                  float near = exp(-pow(r / (0.0085 * (0.5 + size)), 2.0));
                  h += up * near * (0.0009 - 0.00042 * pow(0.5 + 0.5 * cos(a * 3000.0 + 2.5 * pzNoise(p * 260.0)), 3.0));
                }
              }
              float vein = pzRidge(p * 42.0 + 1.3 * pzNoise(p * 30.0));
              return h + 0.0007 * pow(max(vein, 0.0), 6.0) * smoothstep(0.11, 0.05, distance(p, w)) ;
            }`,
          )
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
            {
              int s = vRest.x * pzWrist[0].x > 0.0 ? 0 : 1;
              float flush = 0.0;
              for (int i = 0; i < ${list.length / 2}; i++) {
                int k = i + s * ${list.length / 2};
                flush = max(flush, pzSize[k] * exp(-pow(distance(vRest, pzAt[k]) / 0.0135, 2.0)));
              }
              float patchy = pzNoise(vRest * 60.0);
              diffuseColor.rgb *= 0.66;
              diffuseColor.rgb *= mix(vec3(1.0), vec3(1.02, 0.7, 0.62), clamp(1.3 * flush, 0.0, 1.0) * (0.55 + 0.45 * patchy));
              diffuseColor.rgb *= mix(vec3(1.0), vec3(0.9, 0.86, 0.82), smoothstep(0.4, 0.75, pzNoise(vRest * 23.0)));
              // A morning on the run: dust in the creases.
              diffuseColor.rgb *= 1.0 - 0.14 * smoothstep(0.52, 0.8, 0.6 * pzNoise(vRest * 75.0) + 0.4 * pzNoise(vRest * 210.0));
            }`,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>${CARVE}`,
          )
          .replace(
            "#include <opaque_fragment>",
            `float pzLit = dot(outgoingLight, vec3(0.3333));
            outgoingLight /= 1.0 + 0.85 * max(0.0, pzLit - 0.12);
            #include <opaque_fragment>`,
          );
      });
    }
    if (/fingernails/.test(name)) {
      object.material = object.material.clone();
      object.material.color.multiply(new THREE.Color(0.74, 0.58, 0.54));
      object.material.roughness = 0.38;
    }
    if (/^Sweat/.test(name)) {
      const arms = joints(object);
      const glsl = arms
        .map(({ wrist, elbow }) => {
          const d = elbow.clone().sub(wrist);
          const length = d.length();
          d.normalize();
          return `{ vec3 q = p - ${vec(wrist.toArray())}; float a = dot(q, ${vec(d.toArray())});
            if (length(q - a * ${vec(d.toArray())}) < 0.11 && a > -0.06) {
              float low = exp(-max(a, 0.0) / 0.075), bend = exp(-pow((a - ${n(length)}) / 0.06, 2.0));
              float wave = a * 62.0 + 2.6 * pzNoise(p * 19.0) + 1.1 * pzNoise(p * 47.0);
              float ring = pow(0.5 + 0.5 * sin(wave * 2.6), 1.6);
              h += 0.011 * ring * (0.16 + 0.84 * max(low, bend)) * (0.55 + 0.6 * pzNoise(p * 26.0));
              h += 0.007 * pzRidge(vec3(p.x * 9.0, p.y * 30.0, p.z * 30.0) + 1.4 * pzNoise(p * 12.0));
            } }`;
        })
        .join("\n");
      object.material = extend(object.material.clone(), "manches", (shader) => {
        onRest(shader);
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>\n${NOISE}
            float pzShape(vec3 p) { float h = 0.0; ${glsl} return h; }`,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>${CARVE}
            diffuseColor.rgb *= 0.78 + 0.34 * smoothstep(0.001, 0.008, pzShape(vRest));`,
          );
      });
    }
  });
}
