import * as THREE from "three";
import { seeded } from "../characters/adam-parts.js";
import { ROAD } from "./residence-plan.js";
import { canvasTexture, group } from "./objects.js";

/** The same street with the sun gone: a moon behind clouds, one lamp left. */
export function createNight(scene) {
  const root = group(scene, "Nuit");
  const random = seeded(23);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(90, 48, 24),
    new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      map: canvasTexture(2048, 1024, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h * 0.52);
        g.addColorStop(0, "#04070d");
        g.addColorStop(0.7, "#0b131f");
        g.addColorStop(0.94, "#1b2431");
        // Something burns, far behind the roofs.
        g.addColorStop(1, "#3a2c26");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.filter = "blur(14px)";
        for (let i = 0; i < 70; i++) {
          ctx.fillStyle = `rgba(70,84,104,${0.05 + 0.1 * random()})`;
          ctx.beginPath();
          ctx.ellipse(
            w * random(),
            h * (0.12 + 0.34 * random()),
            90 + 220 * random(),
            8 + 18 * random(),
            0,
            0,
            7,
          );
          ctx.fill();
        }
        ctx.filter = "none";
      }),
    }),
  );
  dome.name = "Ciel de nuit";
  dome.position.set(-4, 0, -28);
  root.add(dome);
  const moon = new THREE.DirectionalLight("#8fb0dc", 0.55);
  moon.name = "Lune";
  moon.position.set(20, 30, -52);
  moon.target.position.set(-7, 0, -29);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, {
    left: -20,
    right: 20,
    top: 20,
    bottom: -20,
    near: 8,
    far: 80,
  });
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.03;
  const air = new THREE.HemisphereLight("#506b92", "#1a1a1c", 0.34);
  // The lamp at the corner still works, for some reason.
  const lamp = new THREE.SpotLight("#ffc98c", 95, 17, 1.05, 0.75, 1.55);
  lamp.name = "Lampadaire allumé";
  lamp.position.set(ROAD.right + 0.35 - 1.05, 5.55, -23.4);
  lamp.target.position.set(ROAD.right + 0.1, 0, -26.2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.bias = -0.001;
  const bulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.02, 0.15),
    new THREE.MeshBasicMaterial({ color: "#ffdfb4" }),
  );
  bulb.name = "Ampoule";
  bulb.position.copy(lamp.position).y -= 0.04;
  root.add(moon, moon.target, air, lamp, lamp.target, bulb);
  return { root, moon, air, lamp };
}
