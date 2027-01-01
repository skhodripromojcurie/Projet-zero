import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CAPTIONS,
  CUES,
  VANISH,
  DURATION,
  SHOTS,
  captionAt,
  samplePov,
  shotAt,
  walkedAt,
} from "../src/pov/timeline.js";
import { breathing } from "../src/pov/breath.js";
import { RUN, limper } from "../src/pov/passerby.js";
import { PAGES } from "../src/pov/panel.js";

test("l’épisode est une fonction pure du temps", () => {
  for (const t of [6.3, 37, 73]) {
    const first = samplePov(t);
    samplePov(12);
    assert.deepEqual(samplePov(t), first);
  }
});

test("un seul plan : ni le regard ni les pas ne sautent", () => {
  const step = 1 / 48;
  for (let t = step; t < DURATION; t += step) {
    const a = samplePov(t - step).camera;
    const b = samplePov(t).camera;
    for (const key of ["yaw", "pitch", "roll"])
      assert.ok(Math.abs(a[key] - b[key]) < 0.09, `${key} à ${t.toFixed(2)} s`);
    a.path.forEach((value, i) =>
      assert.ok(Math.abs(value - b.path[i]) < 0.06, `pas à ${t.toFixed(2)} s`),
    );
  }
  assert.ok(walkedAt(DURATION) > walkedAt(CUES.push));
});

test("les neuf plans du storyboard se suivent sur 80 secondes", () => {
  assert.equal(DURATION, 80);
  assert.deepEqual(
    SHOTS.map(({ id }) => id),
    ["A01", "A02", "A03", "A04", "A05", "A06", "A07", "A08", "A09"],
  );
  assert.equal(shotAt(0).id, "A01");
  assert.equal(shotAt(45).id, "A05");
  assert.equal(shotAt(DURATION).id, "A09");
});

test("les temps forts : cri, coupure, Système, poignée, noir final", () => {
  assert.equal(samplePov(0).lids, 1);
  assert.ok(samplePov(4).lids < 0.01);
  assert.equal(samplePov(CUES.blackout - 1).power, 1);
  assert.equal(samplePov(CUES.blackout + 0.1).power, 0);
  assert.equal(samplePov(CUES.system - 0.1).system, 0);
  assert.equal(samplePov(CUES.system + 1).page, "welcome");
  assert.equal(samplePov(18).page, "profile");
  assert.equal(samplePov(55).page, "quest");
  assert.ok(samplePov(CUES.shut + 0.8).inner);
  assert.equal(samplePov(70).system, 0);
  assert.ok(samplePov(CUES.handle - 0.5).hall.handle < 0.01);
  assert.ok(samplePov(CUES.end - 0.05).hall.handle > 0.7);
  assert.equal(samplePov(CUES.end).lids, 1);
});

test("la silhouette boite sans glisser, puis s’arrête", () => {
  const at = (t) => limper(t, { halt: 4.5, stare: 5.9 });
  for (let t = 0; t < 7; t += 1 / 24) {
    const step = at(t + 1 / 24).travelled - at(t).travelled;
    assert.ok(step > -1e-9 && step < 0.09, `avance régulière à ${t}`);
  }
  assert.ok(at(7).travelled - at(6.5).travelled < 0.01);
  // The planted leg: hip ahead of ankle grows exactly as the body advances.
  const ankle = ({ pose, travelled }) => {
    const thigh = -pose.joints.thighL[0];
    const knee = pose.joints.shinL[0];
    return travelled + 0.43 * Math.sin(thigh) + 0.42 * Math.sin(thigh - knee);
  };
  assert.ok(Math.abs(ankle(at(0.7)) - ankle(at(0.3))) < 0.02);
});

test("les phares se rallument sur une rue vide", () => {
  assert.ok(samplePov(CUES.stare).street.passerby);
  assert.equal(samplePov(CUES.dark + 0.1).street.beam, 0);
  const after = samplePov(CUES.dark + 1).street;
  assert.equal(after.beam, 1);
  assert.equal(after.passerby, null);
  // He never vanishes in plain sight: the eyes are shut when it happens.
  assert.ok(samplePov(VANISH).lids > 0.99);
  assert.ok(samplePov(VANISH - 0.02).street.passerby);
  assert.equal(samplePov(VANISH + 0.02).street.passerby, null);
});

test("chaque texte reste lisible et respecte la bible", () => {
  for (const { start, end } of CAPTIONS) assert.ok(end - start >= 1.5);
  assert.equal(captionAt(6), null);
  const { welcome, profile, quest } = PAGES;
  const shown = JSON.stringify({ welcome, profile, quest });
  assert.match(shown, /LES 72 PREMIÈRES HEURES/);
  // Level thresholds stay hidden, and nobody names a zombie in episode 1.
  assert.doesNotMatch(shown + JSON.stringify(CAPTIONS), /XP|zombie|infecté/i);
});

test("on a le temps de voir la personne qui s’enfuit", () => {
  // Horizontal half-angle of a vertical picture.
  const half = (fov) =>
    Math.atan((Math.tan((fov * Math.PI) / 360) * 9) / 16) * 0.95;
  let seen = 0;
  for (let t = CUES.runner; t < CUES.runner + 4.4; t += 1 / 24) {
    const { camera, street } = samplePov(t);
    if (!street.passerby) continue;
    const [x, , z] = RUN.at(t - CUES.runner);
    const at = Math.atan2(x - camera.path[0], z - camera.path[2]);
    if (Math.abs(at - camera.yaw) < half(camera.fov)) seen += 1 / 24;
  }
  assert.ok(seen > 1.8, `${seen.toFixed(2)} s dans le cadre`);
});

test("il a vu Adam, puis la rue reste vide avant qu’Adam recule", () => {
  // Head up and still, sharp, before the lights go.
  for (let t = CUES.stare + 0.58; t < CUES.dark; t += 1 / 24)
    assert.ok(samplePov(t).blur < 0.02, `net à ${t.toFixed(2)} s`);
  assert.ok(CUES.dark - (CUES.stare + 0.58) >= 0.6);
  const held = samplePov(CUES.recoil).camera;
  const before = samplePov(CUES.relit + 0.1).camera;
  assert.ok(CUES.recoil - CUES.relit >= 0.6);
  assert.ok(Math.abs(held.yaw - before.yaw) < 0.03);
});

test("derrière la porte, un pied arrive avant l’autre", () => {
  const { steps } = samplePov(CUES.shadow + 0.7).hall;
  assert.ok(steps[1] > 0.9 && steps[0] < 0.1);
  assert.deepEqual(samplePov(CUES.handle).hall.steps, [1, 1]);
});

test("la respiration ne tourne jamais en boucle", () => {
  const breaths = breathing([[0, 40, "inquietude"]]);
  assert.deepEqual(breaths, breathing([[0, 40, "inquietude"]]));
  const gaps = breaths.slice(1).map(([at], i) => at - breaths[i][0]);
  assert.ok(Math.max(...gaps) > 1.5 * Math.min(...gaps));
  assert.ok(breaths.every(([at, length]) => at + length <= 40));
});
