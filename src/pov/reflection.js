import { SpotLight, Vector3 } from "three";

/**
 * The pale walls around Adam send a little light back on whoever faces him.
 * It comes from above his head, along his gaze, and stays off his own hands.
 */
export function createReflection(scene, camera, power = 3) {
  const light = new SpotLight("#a9bac8", power, 9, 0.72, 1, 0.9);
  light.name = "Reflet des murs";
  scene.add(light, light.target);
  const ahead = new Vector3();
  return {
    update(level) {
      light.intensity = power * level;
      camera.getWorldDirection(ahead);
      light.position.copy(camera.position);
      light.position.y += 0.75;
      light.target.position.copy(camera.position).addScaledVector(ahead, 3);
      light.target.updateMatrixWorld();
      light.updateMatrixWorld();
    },
  };
}
