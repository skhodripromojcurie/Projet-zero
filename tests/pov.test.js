import { test } from "node:test";
import assert from "node:assert/strict";
import { CUES, DURATION, captionAt, samplePov } from "../src/pov/timeline.js";

test("l’essai est une fonction pure du temps", () => {
  const first = samplePov(6.3);
  samplePov(12);
  assert.deepEqual(samplePov(6.3), first);
});

test("le regard tourne sans saut d’une image à l’autre", () => {
  const step = 1 / 48;
  for (let t = step; t < DURATION; t += step) {
    const a = samplePov(t - step).camera;
    const b = samplePov(t).camera;
    for (const key of ["yaw", "pitch", "roll"])
      assert.ok(Math.abs(a[key] - b[key]) < 0.09, `${key} à ${t.toFixed(2)} s`);
  }
});

test("les temps forts : cri, coupure, Système, noir final", () => {
  assert.equal(samplePov(0).lids, 1);
  assert.ok(samplePov(4).lids < 0.01);
  assert.equal(samplePov(CUES.blackout - 1).power, 1);
  assert.equal(samplePov(CUES.blackout + 0.1).power, 0);
  assert.equal(samplePov(CUES.system - 0.1).system, 0);
  assert.equal(samplePov(CUES.system + 1).system, 1);
  assert.equal(samplePov(CUES.end).lids, 1);
  assert.equal(captionAt(6), null);
});
