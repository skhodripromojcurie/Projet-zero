import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createHallway } from "../environments/hallway.js";
import { createLanding } from "../environments/landing.js";
import { box, material } from "../environments/objects.js";
import { mix, smooth } from "../animations/curves.js";
import { createPipeline, createRenderer } from "../scenes/rendering.js";
import { createPlayer } from "../actors/cast.js";
import { createReflection } from "../pov/reflection.js";
import { createViewer } from "../pov/viewer.js";
import { samplePov } from "../pov/timeline.js";
import { childAt, firstAt, hordeAt, neighbourAt, railHand } from "./people.js";
import { lampAt } from "./light.js";
import { cartAt, neighbourDoorAt, parcelAt } from "./props.js";
import { CUES, sampleEpisode } from "./timeline.js";

/** cast: Adam, the neighbour, his son, the first one, then those upstairs. */
export function createLandingShot(canvas, config, cast) {
  const [adam, father, son, first, ...others] = cast;
  // Fewer strands of hair when it plays live, on a phone.
  const strands = config.quality === "standard" ? 1800 : 5000;
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b1015");
  scene.fog = new THREE.FogExp2("#16212a", 0.03);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(80, 9 / 16, 0.26, 45);

  const hall = createHallway(scene);
  const landing = createLanding(scene);
  // The far end of his corridor, for when he looks back at it.
  box(
    scene,
    "Fond du couloir",
    [1.5, 2.6, 0.1],
    [0.98, 1.3, 3.12],
    material("#565b58", 0.95),
  );
  box(
    scene,
    "Porte de la chambre",
    [0.9, 2.05, 0.06],
    [0.98, 1.02, 3.2],
    material("#3c4342", 0.8),
  );

  // What was left of the dawn from the bedroom, behind him.
  const dawn = new THREE.PointLight("#79b2e2", 1, 6, 1.2);
  dawn.position.set(0.9, 1.9, 4.1);
  scene.add(dawn);

  const people = {
    father: createPlayer(scene, father, { strands }),
    son: createPlayer(scene, son, { strands }),
    first: createPlayer(scene, first, { strands, soiled: true }),
    others: others.map((one, i) =>
      createPlayer(scene, one, {
        strands,
        tint: [null, null, null, "#6f7f8c"][i],
      }),
    ),
  };
  const viewer = createViewer(scene, camera, adam);
  const { panel, eyes } = viewer;
  const reflection = createReflection(scene, camera);
  const pipeline = createPipeline(renderer, scene, camera, [eyes]);
  pipeline.setQuality(config.quality);

  const { door } = hall;
  // Lit from the landing, polished steel would burn a hole in the picture.
  door.slide.traverse((part) => {
    if (part.isMesh) {
      part.material = part.material.clone();
      part.material.roughness = 0.6;
    }
  });
  // The corridor exactly as the first episode left it.
  const before = samplePov(80).hall;

  return {
    render(time) {
      const s = sampleEpisode(time);
      viewer.stand(s, config, time);
      const apart = Math.min(1, s.door / 0.2);
      hall.update({ time: 80, ...before, on: true });
      door.handle.rotation.z = s.latch;
      door.swing.rotation.y = s.door;
      const moved = time > CUES.burst;
      // Feet and light under the door were stand-ins for the real landing.
      door.strip.visible = !moved;
      for (const shoe of door.shoes) shoe.visible = !moved;
      door.lamp.intensity = 6.5 * (1 - apart);
      hall.hang(s.chain, time, s.rattle);
      const lamp = lampAt(time);
      landing.dim(lamp * apart, apart);

      people.father.apply(neighbourAt(time), config, time);
      people.son.apply(childAt(time), config, time);
      people.first.apply(firstAt(time), config, time);
      hordeAt(time).forEach((state, i) =>
        people.others[i]?.apply(
          i ? state : railHand(time, state),
          config,
          time,
        ),
      );
      const cart = cartAt(time);
      landing.cart.root.position.set(...cart.position);
      landing.cart.root.rotation.set(cart.roll, cart.yaw, cart.pitch, "YZX");
      for (const wheel of landing.cart.wheels) wheel.rotation.z = cart.spin;
      const parcel = parcelAt(time);
      landing.cart.parcel.position.set(...parcel.position);
      landing.cart.parcel.rotation.x = 0.25 * parcel.turn;
      landing.doors.neighbour.rotation.y = neighbourDoorAt(time);
      scene.updateMatrixWorld(true);

      viewer.look(s);
      adam.root.visible = !s.unseen;
      // At the very end the face of the first one has to be seen.
      const close = smooth(CUES.lunge + 0.2, CUES.end - 0.3, time);
      // Dark, but what the System names must be recognised on a phone.
      const faces =
        smooth(CUES.stare, CUES.stare + 0.3, time) *
        (1 -
          smooth(CUES.flee, CUES.flee + 1, time) * (1 - smooth(72, 73, time)));
      reflection.update(
        apart *
          smooth(CUES.leaves, CUES.open, time) *
          mix(
            // The window behind them is enough to tell one face from the next.
            0.14 + 0.12 * close + 0.26 * smooth(72.4, 73.4, time),
            0.42 + 0.5 * faces,
            lamp,
          ),
        mix(0.75, 0.2, close),
      );
      panel.mesh.renderOrder = 5;
      renderer.toneMappingExposure = config.exposure * 1.45 * s.adapt;
      scene.environmentIntensity = 0.05 - 0.018 * apart;
      // Through the gap, the leaf would darken a face an arm's length behind it.
      pipeline.render(
        time,
        mix(0.2, 1, smooth(CUES.leaves, CUES.unhook, time)),
      );
    },
    setSize(width, height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      eyes.uniforms.uAspect.value = width / height;
      pipeline.setSize(width, height);
    },
    // For tools/video/tourner-modeles.mjs and the tests.
    scene,
    camera,
    pipeline,
    people,
  };
}
