// Relief computed on the body itself, in its rest pose: no seam, no texture to
// load, and it follows the skin when the character moves.
export const NOISE = `
varying vec3 vRest;
float pzHash(vec3 p) { p = fract(p * vec3(0.1031, 0.11369, 0.13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float pzNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(pzHash(i), pzHash(i + vec3(1,0,0)), f.x), mix(pzHash(i + vec3(0,1,0)), pzHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(pzHash(i + vec3(0,0,1)), pzHash(i + vec3(1,0,1)), f.x), mix(pzHash(i + vec3(0,1,1)), pzHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float pzRidge(vec3 p) { float v = 2.0 * pzNoise(p) - 1.0; return 1.08 - sqrt(v * v + 0.03); }
`;
// Heights in metres.
const HEIGHTS = {
  // Creases of a jersey: long, slanted, tighter towards the waist.
  haut: `float pzHeight(vec3 p) {
    p += 0.05 * (pzNoise(p * 7.0) - 0.5);
    float slant = p.y + 0.4 * p.x + 0.05 * sin(p.x * 13.0 + p.z * 9.0);
    float a = pzRidge(vec3(p.x * 13.0, slant * 6.0, p.z * 13.0));
    float b = pzRidge(vec3(p.x * 7.0 + 9.0, slant * 19.0, p.z * 7.0));
    return 0.0085 * a * a + 0.0055 * b * b * b + 0.0014 * pzNoise(p * 48.0);
  }`,
  // Trousers break across the leg, at the knee and over the shoe.
  bas: `float pzHeight(vec3 p) {
    p += 0.04 * (pzNoise(p * 8.0) - 0.5);
    float a = pzRidge(vec3(p.x * 6.0, p.y * 15.0 + 3.0 * abs(p.x), p.z * 6.0));
    float b = pzRidge(vec3(p.x * 14.0, p.y * 5.0, p.z * 14.0));
    return 0.007 * a * a * a + 0.005 * b * b + 0.001 * pzNoise(p * 60.0);
  }`,
  peau: `float pzHeight(vec3 p) {
    return 0.00035 * pzNoise(p * 420.0) + 0.00045 * pzNoise(p * vec3(170.0, 260.0, 170.0)) + 0.0006 * pzNoise(p * 70.0);
  }`,
};

// Days in the same clothes, a fall, and a bite where the neck meets the shoulder.
const SOIL = `
  float pzDirt = 0.6 * pzNoise(vRest * 8.0) + 0.4 * pzNoise(vRest * 29.0);
  float pzLow = smoothstep(0.75, 0.05, vRest.y);
  vec3 pzAt = vRest - vec3(0.085, 1.47, 0.02);
  float pzBite = length(pzAt * vec3(1.0, 0.8, 0.9)) + 0.05 * (pzNoise(vRest * 34.0) - 0.5);
  float pzRun = smoothstep(0.5, 0.72, pzNoise(vRest * vec3(46.0, 5.0, 46.0)))
    * smoothstep(0.075, 0.03, abs(pzAt.x)) * step(pzAt.y, 0.0) * smoothstep(-0.3, -0.02, pzAt.y) * step(-0.04, vRest.z);
`;
const SOILED = {
  cloth: `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.029, 0.021), 0.62 * smoothstep(0.42, 0.7, pzDirt + 0.18 * pzLow));`,
  skin: `diffuseColor.rgb *= 1.0 - 0.35 * smoothstep(0.5, 0.75, pzDirt);`,
};

/** Adds the relief of `kind` ("haut", "bas" or "peau") to a standard material. */
export function relief(material, kind, strength = 1, soiled = false) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvRest = position;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\n${NOISE}\n${HEIGHTS[kind]}`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          vec3 px = dFdx(vRest), py = dFdy(vRest);
          float h = pzHeight(vRest);
          vec2 dh = ${strength.toFixed(3)} * vec2(pzHeight(vRest + px) - h, pzHeight(vRest + py) - h);
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1) * faceDirection;
          normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2));
          ${
            soiled
              ? `${SOIL}${SOILED[kind === "peau" ? "skin" : "cloth"]}
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.006, 0.005), 0.9 * max(smoothstep(0.085, 0.045, pzBite), 0.75 * pzRun));`
              : ""
          }
          ${kind === "peau" ? "" : `diffuseColor.rgb *= 0.8 + 0.2 * smoothstep(0.001, 0.007, h);`}
        }`,
      );
  };
  material.customProgramCacheKey = () => `relief-${kind}-${strength}-${soiled}`;
  material.needsUpdate = true;
  return material;
}

/** Blood that no longer moves: yellow here, violet there, veins under both. */
export function livid(material, seed = 0) {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader) => {
    before(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      {
        vec3 q = vRest + ${seed.toFixed(2)};
        float pool = smoothstep(0.45, 0.78, 0.65 * pzNoise(q * 9.0) + 0.35 * pzNoise(q * 31.0));
        float bile = smoothstep(0.5, 0.8, pzNoise(q * 6.0 + 7.0));
        float vein = smoothstep(0.045, 0.0, abs(pzNoise(q * 27.0 + 2.0 * pzNoise(q * 11.0)) - 0.5)) * smoothstep(0.35, 0.65, pzNoise(q * 5.0 + 3.0));
        // One cheek has sunk more than the other.
        float hollow = smoothstep(0.036, 0.008, length((vRest - vec3(0.045, 1.595, 0.085)) * vec3(1.0, 0.75, 0.6)));
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.66, 0.53, 0.72), 0.6 * pool);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(1.02, 0.95, 0.68), 0.55 * bile);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.55, 0.48, 0.66), 0.55 * vein);
        diffuseColor.rgb *= 1.0 - 0.42 * hollow;
      }`,
    );
  };
  material.customProgramCacheKey = () => `${key}-livide-${seed}`;
  return material;
}

/** Worn cloth and dry skin: headlights that graze them leave no sheen. */
export function matte(material) {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_physical_fragment>",
      `#include <lights_physical_fragment>
      material.specularColor = vec3(0.003);
      material.specularColorBlended = vec3(0.003);
      material.specularF90 = 0.02;`,
    );
  };
  material.customProgramCacheKey = () => `${key}-mat`;
  material.needsUpdate = true;
  return material;
}

/**
 * Dark hair drinks the light: whatever a lamp a metre away sends, only part of
 * it comes back. Without this, the top of a head shines like a felt cap.
 */
export function darkHair(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float back = dot(outgoingLight, vec3(0.3333));
      outgoingLight *= vec3(1.0, 0.86, 0.74) / (1.0 + 34.0 * back);
      #include <opaque_fragment>`,
    );
  };
  material.customProgramCacheKey = () => "cheveux";
  material.needsUpdate = true;
  return material;
}
