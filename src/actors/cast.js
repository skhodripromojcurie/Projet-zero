import { Vector3 } from "three";
import { createArms } from "../pov/arms.js";
import { addStrands } from "../characters/strands.js";
import { darkHair, relief } from "../characters/surface.js";
import { groundAt } from "../environments/stairs-plan.js";
import { createLegs } from "./legs.js";

const vector = (v) => new Vector3(...v);

/** Puts a loaded character under the orders of the actors' states. */
export function createPlayer(
  scene,
  character,
  { tint, soiled = false, strands = 5000 } = {},
) {
  const { root } = character;
  root.rotation.order = "YXZ";
  scene.add(root);
  root.updateMatrixWorld(true);
  const legs = createLegs(root);
  const arms = createArms(root);
  const hair = [];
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
    if (tint && /Haut|Pantalon/.test(object.material.name)) {
      object.material = object.material.clone();
      object.material.color.set(tint);
    }
    const { name } = object.material;
    const kind = { Haut: "haut", Pantalon: "bas", Peau: "peau" }[name];
    if (kind)
      object.material = relief(object.material.clone(), kind, 1, soiled);
    // Cards fade out on the samples of a pixel instead of a coarse stipple.
    if (/Cheveux|Sourcils/.test(name)) {
      object.material.alphaHash = false;
      object.material.alphaToCoverage = true;
      object.material.needsUpdate = true;
    }
    if (name === "Cheveux" && object.isSkinnedMesh) {
      darkHair(object.material);
      hair.push(object);
    }
  });
  hair.forEach((object, i) =>
    addStrands(object, { seed: 7 + i, count: strands }),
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
