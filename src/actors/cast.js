import { Vector3 } from "three";
import { createArms } from "../pov/arms.js";
import { addStrands } from "../characters/strands.js";
import { cloudEyes, faceOf, ravage, tatter } from "../characters/ravages.js";
import { darkHair, matte, relief } from "../characters/surface.js";
import { groundAt } from "../environments/stairs-plan.js";
import { createLegs } from "./legs.js";

const vector = (v) => new Vector3(...v);

/** Puts a loaded character under the orders of the actors' states. */
export function createPlayer(
  scene,
  character,
  {
    tint,
    shade,
    fill,
    soiled = false,
    pale = 0,
    torn = true,
    strands = 5000,
    grey = false,
  } = {},
) {
  const { root } = character;
  root.rotation.order = "YXZ";
  scene.add(root);
  root.updateMatrixWorld(true);
  const legs = createLegs(root);
  const arms = createArms(root);
  const hair = [];
  // `pale`: a seed; which side of the face suffered follows from it.
  const face = pale ? faceOf(root) : null;
  const side = Math.round(pale * 10) % 2 ? 1 : -1;
  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = object.receiveShadow = true;
    // Inside a mouth there is no sky to reflect.
    if (/Dents|Langue/.test(object.material.name)) {
      object.material = object.material.clone();
      object.material.color.multiplyScalar(0.34);
      object.material.envMapIntensity = 0.15;
      object.material.roughness = 0.7;
    }
    // Less light on him than on the road: from a silhouette to a stranger.
    if (shade) {
      object.material = object.material.clone();
      // Blender may have numbered the name: « Chaussures.001 ».
      const [called] = object.material.name.split(".");
      const own = { Peau: 0.62, Chaussures: 0.3 }[called] ?? 1;
      object.material.color.multiplyScalar(shade * own);
    }
    if (tint && /Haut|Pantalon/.test(object.material.name)) {
      object.material = object.material.clone();
      object.material.color.set(tint);
    }
    const { name } = object.material;
    const kind = { Haut: "haut", Pantalon: "bas", Peau: "peau" }[name];
    if (kind)
      object.material = relief(object.material.clone(), kind, 1, soiled);
    if (face && kind === "peau")
      ravage(object.material, face, { seed: pale, side });
    if (face && torn && kind && kind !== "peau") tatter(object.material, pale);
    if (face && name === "Yeux")
      object.material = cloudEyes(object.material.clone(), side);
    // Seen from afar at night: a little sky of his own, so he can be read.
    if (fill) {
      object.material.envMap = scene.environment;
      object.material.envMapIntensity = fill;
      if (kind || /Chaussures/.test(name)) matte(object.material);
    }
    // Cards fade out on the samples of a pixel instead of a coarse stipple.
    if (/Cheveux|Sourcils/.test(name)) {
      object.material.alphaHash = false;
      object.material.alphaToCoverage = true;
      object.material.needsUpdate = true;
    }
    if (name === "Cheveux" && object.isSkinnedMesh) {
      darkHair(object.material, grey);
      if (grey) object.material.color.setRGB(5.2, 5.0, 4.7);
      hair.push(object);
    }
  });
  hair.forEach((object, i) =>
    addStrands(object, { seed: 7 + i, count: strands, matted: pale > 0 }),
  );
  return {
    root,
    character,
    /** state: null when he is not there. See acting.js for its content. */
    apply(state, config, time) {
      root.visible = Boolean(state);
      if (!state) return;
      const { pose, position, yaw, tilt = [0, 0], feet, grip = 1 } = state;
      character.applyPose(pose, config, time);
      root.position.set(...position);
      root.rotation.set(tilt[0], yaw, tilt[1]);
      root.updateMatrixWorld(true);
      if (legs && feet)
        for (const side of ["L", "R"])
          legs.plant(side, feet[side], yaw, feet[side].weight ?? grip);
      if (!arms) return;
      for (const side of ["L", "R"]) {
        arms.curl(side, state.curl?.[side] ?? 0.35);
        for (const goal of state.hands?.[side] ?? [])
          arms.reach(side, {
            ...goal,
            target: vector(goal.target),
            fingers: vector(goal.fingers),
            palm: vector(goal.palm),
            elbow: vector(goal.elbow),
          });
        if (state.walls)
          arms.clear(side, [
            ...state.walls,
            ...(state.floor === undefined
              ? []
              : [
                  [
                    [0, 1, 0],
                    ({ x, z }) =>
                      groundAt(x, z, state.floor, false) - (state.give ?? 0),
                  ],
                ]),
          ]);
      }
    },
  };
}
