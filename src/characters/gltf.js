import { AnimationMixer, Euler, LoopRepeat, Quaternion, Vector3 } from "three";
import { publicAssetUrl } from "../assets/paths.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { JOINTS, FACE_KEYS } from "../animations/humanoid.js";
import { RIG_PROFILES } from "./rig-profiles.js";
import { ADAM_BASE } from "./adam.js";

const euler = new Euler();
// Parent first: each limb segment and the joint that ends it.
const LIMBS = [
  ["upperArmL", "forearmL"],
  ["upperArmR", "forearmR"],
  ["forearmL", "handL"],
  ["forearmR", "handR"],
  ["thighL", "shinL"],
  ["thighR", "shinR"],
  ["shinL", "footL"],
  ["shinR", "footR"],
];
const delta = new Quaternion();
const local = new Quaternion();

/** Rest data so a character-frame rotation can be replayed on any bone axes. */
function bindBone(bone, rootInverse) {
  const world = new Quaternion();
  bone.updateWorldMatrix(true, false);
  bone.getWorldQuaternion(world);
  world.premultiply(rootInverse);
  return {
    bone,
    restLocal: bone.quaternion.clone(),
    world,
    worldInverse: world.clone().invert(),
  };
}

// Express `rotation` (character frame) in the bone's own rest frame.
function toBoneFrame(binding, rotation, out) {
  return out
    .copy(binding.worldInverse)
    .multiply(rotation)
    .multiply(binding.world);
}

function setFromEuler(target, [x, y, z]) {
  return target.setFromEuler(euler.set(x, y, z, "XYZ"));
}

/**
 * Adapter for licensed rigged GLB characters. Same contract as the procedural
 * rig: root + applyPose(pose, config, time). Two driving modes:
 * - "clips": the shot's semantic clips (pose.clips) mapped to GLB clip names,
 *   sampled at absolute times and blended by weight, plus breathing overlay;
 * - "joints": no mapped clip, the normalised pose drives the mapped bones.
 * Facial channels drive morph targets with ARKit names when present.
 */
export async function loadRiggedCharacter(
  url,
  {
    scale = 1,
    profile = "projet-zero",
    clips = {},
    morphAliases = {},
    alphaHash = false,
    opaqueMaterials = [],
  } = {},
) {
  const gltf = await new GLTFLoader().loadAsync(publicAssetUrl(url));
  const root = gltf.scene;
  // Skinned bounds are computed once, in the bind pose: once the bones move
  // the character (lying down, sitting up), meshes such as the hair would be
  // culled although visible.
  root.traverse((object) => {
    if (object.isSkinnedMesh) object.frustumCulled = false;
    // Some Blender exports mark skin and teeth as BLEND despite being opaque.
    // Opt in per material: keep hair-card alpha and other characters intact.
    for (const material of [object.material].flat()) {
      if (material && opaqueMaterials.includes(material.name)) {
        material.transparent = false;
        material.opacity = 1;
        material.depthWrite = true;
      }
    }
  });
  // Hair cards: dithered transparency, depth-tested like opaque surfaces, so
  // thousands of overlapping strands need no sorting (stable from frame to frame).
  // `alphaHash`: true for every textured transparent material, or material names.
  const hashed = (material) =>
    Array.isArray(alphaHash) ? alphaHash.includes(material.name) : alphaHash;
  if (alphaHash)
    root.traverse((object) => {
      for (const material of [object.material].flat())
        if (material?.transparent && material.map && hashed(material)) {
          material.alphaHash = true;
          material.transparent = false;
          material.depthWrite = true;
        }
    });
  root.scale.setScalar(scale);
  root.updateMatrixWorld(true);
  const rig = RIG_PROFILES[profile];
  if (!rig) throw new Error(`Profil de squelette inconnu : ${profile}`);
  const rootInverse = root.getWorldQuaternion(new Quaternion()).invert();
  const find = (name) => (name ? root.getObjectByName(name) : null);

  // Bring the bind pose to the reference rest pose, parents first.
  for (const joint of JOINTS) {
    const bone = find(rig.bones[joint]);
    const rest = rig.rest?.[joint];
    if (!bone || !rest) continue;
    const binding = bindBone(bone, rootInverse);
    setFromEuler(delta, rest).invert();
    bone.quaternion.multiply(toBoneFrame(binding, delta, local));
  }
  // T-pose and A-pose binds: limbs are turned to hang straight down, as in
  // the reference pose, measured from the joints rather than assumed.
  if (rig.alignLimbs !== false) {
    const down = new Vector3(0, -1, 0);
    const from = new Vector3();
    const to = new Vector3();
    for (const [joint, child] of LIMBS) {
      const bone = find(rig.bones[joint]);
      const next = find(rig.bones[child]);
      if (!bone || !next) continue;
      root.updateMatrixWorld(true);
      bone.getWorldPosition(from);
      next.getWorldPosition(to);
      const direction = to.sub(from).applyQuaternion(rootInverse).normalize();
      if (direction.lengthSq() < 0.5) continue;
      const binding = bindBone(bone, rootInverse);
      delta.setFromUnitVectors(direction, down);
      bone.quaternion.multiply(toBoneFrame(binding, delta, local));
    }
  }
  root.updateMatrixWorld(true);
  const bones = {};
  for (const joint of JOINTS) {
    const bone = find(rig.bones[joint]);
    if (bone) bones[joint] = bindBone(bone, rootInverse);
  }
  const eyes = (rig.eyes || [])
    .map(find)
    .filter(Boolean)
    .map((eye) => bindBone(eye, rootInverse));
  const hips =
    bones.hips?.bone.getWorldPosition(new Vector3()) ?? new Vector3();
  hips.sub(root.position);

  const faces = [];
  root.traverse((object) => {
    if (object.morphTargetDictionary && object.morphTargetInfluences)
      faces.push(object);
  });
  const morphs = new Set(
    faces.flatMap((mesh) => Object.keys(mesh.morphTargetDictionary)),
  );

  const mixer = new AnimationMixer(root);
  const actions = new Map();
  for (const [id, name] of Object.entries(clips)) {
    const clip = gltf.animations.find((item) => item.name === name);
    if (!clip) continue;
    const action = mixer.clipAction(clip);
    action.setLoop(LoopRepeat, Infinity);
    action.play();
    action.setEffectiveWeight(0);
    actions.set(id, action);
  }
  const mode = actions.size ? "clips" : "joints";

  return {
    root,
    report: {
      mode,
      profile: rig.label,
      joints: Object.keys(bones),
      clips: [...actions.keys()],
      morphs: FACE_KEYS.filter((key) => morphs.has(morphAliases[key] ?? key)),
      animations: gltf.animations.map((clip) => clip.name),
    },
    applyPose(pose, config) {
      root.position.set(
        ADAM_BASE[0] + config.adamX - hips.x,
        ADAM_BASE[1] - hips.y,
        ADAM_BASE[2] + config.adamZ - hips.z,
      );
      // Start every frame from the rest pose so nothing carries over.
      for (const binding of Object.values(bones))
        binding.bone.quaternion.copy(binding.restLocal);
      if (mode === "clips") {
        for (const action of actions.values()) action.setEffectiveWeight(0);
        for (const { id, weight, time } of pose.clips) {
          const action = actions.get(id);
          if (!action) continue;
          action.setEffectiveWeight(weight);
          action.time = time % action.getClip().duration;
        }
        // Zero delta: applies the times set above; nothing accumulates.
        mixer.update(0);
        for (const [joint, rotation] of Object.entries(pose.overlay || {})) {
          const binding = bones[joint];
          if (!binding) continue;
          binding.bone.quaternion.multiply(
            toBoneFrame(binding, setFromEuler(delta, rotation), local),
          );
        }
      } else {
        for (const [joint, binding] of Object.entries(bones)) {
          setFromEuler(delta, pose.joints[joint]);
          binding.bone.quaternion
            .copy(binding.restLocal)
            .multiply(toBoneFrame(binding, delta, local));
        }
      }
      setFromEuler(delta, [-pose.gaze.pitch, pose.gaze.yaw, 0]);
      eyes.forEach((eye, i) => {
        // `skew`: eyes that no longer look at the same thing.
        if (pose.gaze.skew)
          setFromEuler(delta, [
            -pose.gaze.pitch - (i ? 0.5 : 0) * pose.gaze.skew,
            pose.gaze.yaw + (i ? 1 : -0.3) * pose.gaze.skew,
            0,
          ]);
        eye.bone.quaternion
          .copy(eye.restLocal)
          .multiply(toBoneFrame(eye, delta, local));
      });
      for (const mesh of faces)
        for (const key of FACE_KEYS) {
          const index = mesh.morphTargetDictionary[morphAliases[key] ?? key];
          if (index !== undefined)
            mesh.morphTargetInfluences[index] = pose.face[key];
        }
    },
    /** World position of a normalised joint (used by the duvet drape). */
    jointPosition(name, target) {
      return (bones[name]?.bone ?? root).getWorldPosition(target);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}
