import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createPlayer } from "../actors/cast.js";
import { mix } from "../animations/curves.js";
import { createIronBar, layBar } from "../environments/iron-bar.js";
import { createKeys } from "../environments/keys.js";
import { createResidenceB } from "../environments/residence-b.js";
import {
  createEvening,
  createResidenceStreet,
} from "../environments/residence-street.js";
import { createViewer } from "../pov/viewer.js";
import { createPipeline, createRenderer } from "../scenes/rendering.js";
import { sampleEpisode } from "./timeline.js";

/** cast: Adam, the hunter, the one at the corner, the far one, the dead man. */
export function createRoofShot(canvas, config, cast) {
  const [adam, hunter, corner, far, man] = cast;
  const strands = config.quality === "standard" ? 1800 : 5000;
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#a9a79c");
  scene.fog = new THREE.FogExp2("#b9a58c", 0.011);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(62, 9 / 16, 0.14, 130);

  const street = createResidenceStreet(scene);
  const house = createResidenceB(scene);
  const sky = createEvening(scene);
  const sun = { light: sky.sun.intensity, air: sky.air.intensity };
  // What is left of the day, through the curtains.
  const dusk = new THREE.SpotLight("#ffb777", 0, 11, 1.05, 0.8, 1.3);
  dusk.name = "Jour par la baie";
  dusk.position.set(-9.2, 4.6, -31.4);
  dusk.target.position.set(-15.6, 2.7, -30.2);
  scene.add(dusk, dusk.target);
  const bar = createIronBar(scene);
  const keys = createKeys(scene);
  const people = {
    hunter: createPlayer(scene, hunter, { strands, soiled: true, pale: 5.3 }),
    corner: createPlayer(scene, corner, { strands, soiled: true, pale: 6.2 }),
    far: createPlayer(scene, far, { strands, pale: 2.1 }),
    man: createPlayer(scene, man, {
      strands: 2400,
      soiled: true,
      grey: true,
    }),
  };
  const viewer = createViewer(scene, camera, adam, { carved: true });
  const { eyes } = viewer;
  const pipeline = createPipeline(renderer, scene, camera, [eyes]);
  pipeline.setQuality(config.quality);

  return {
    render(time) {
      const s = sampleEpisode(time);
      viewer.stand(s, config, time);
      street.update(time);
      house.update(s.doors);
      house.room.visible = time > 62;
      layBar(bar, { ...s.bar, held: 1 });
      keys.set(s.keys, s.camera.path);
      for (const id of Object.keys(people))
        people[id].apply(s[id], config, time);
      // Behind two walls the sun only comes through the window.
      sky.sun.intensity = sun.light;
      sky.air.intensity = mix(sun.air, 0.34, s.indoors);
      for (const light of house.lights)
        light.visible = time > 52 && time < 67.9;
      dusk.visible = s.indoors > 0.5;
      dusk.intensity = 26 * s.flat;
      scene.environmentIntensity = mix(0.3, mix(0.11, 0.16, s.flat), s.indoors);
      scene.fog.density = mix(0.011, 0.006, s.indoors);
      scene.updateMatrixWorld(true);
      viewer.look(s);
      if (s.panel) {
        viewer.panel.mesh.lookAt(...s.camera.path);
        viewer.panel.mesh.updateMatrixWorld(true);
      }
      renderer.toneMappingExposure =
        config.exposure * mix(1.0, mix(1.5, 1.7, s.flat), s.indoors);
      pipeline.render(time);
    },
    setSize(width, height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      eyes.uniforms.uAspect.value = width / height;
      pipeline.setSize(width, height);
    },
    scene,
    camera,
    renderer,
    pipeline,
    people,
    parts: { street, house, keys, bar },
  };
}
