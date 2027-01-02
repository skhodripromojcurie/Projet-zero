import { test } from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import {
  CAPTIONS,
  CUES,
  DURATION,
  SHOTS,
  sampleEpisode,
} from "../src/ep5/timeline.js";
import { BLOWS as FORCES } from "../src/ep5/cues.js";
import { CUES as BEFORE } from "../src/ep4/cues.js";
import { sampleEpisode as lastEpisode } from "../src/ep4/timeline.js";
import { manAt, thirdAt, womanAt } from "../src/ep5/people.js";
import {
  crackAt,
  exitDoorAt,
  innerDoorAt,
  PANES,
  serviceDoorAt,
} from "../src/ep5/props.js";
import { ADAM_AFTER_EPISODE_4, STAT_IDS } from "../src/rpg/character.js";
import { ADAM_AFTER_EPISODE_5 } from "../src/rpg/progress.js";

const C = CUES;
const between = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test("épisode 5 : une fonction pure du temps", () => {
  for (const t of [0.4, 13, 28.7, 36.9, 43, 63.1, 72.1, 77.4]) {
    const before = sampleEpisode(t);
    sampleEpisode(70);
    assert.deepEqual(sampleEpisode(t), before);
  }
});

test("épisode 5 : reprend la dernière image de l’épisode 4", () => {
  const last = lastEpisode(BEFORE.end - 0.001);
  const { camera, bar, bag, adapt } = sampleEpisode(0);
  assert.ok(between(camera.path, last.camera.path) < 0.002);
  for (const key of ["yaw", "pitch", "fov", "lift", "roll"])
    assert.ok(Math.abs(camera[key] - last.camera[key]) < 0.01, key);
  assert.ok(between(bar.at, last.bar.at) < 0.002);
  assert.ok(between(bag.at, last.bag.at) < 0.002);
  assert.ok(Math.abs(adapt - last.adapt) < 0.01);
});

test("épisode 5 : un seul plan, sans saut ni vitesse impossible", () => {
  const step = 1 / 60;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let a = sampleEpisode(0);
  for (let t = step; t < CUES.end; t += step) {
    const b = sampleEpisode(t);
    for (const key of ["yaw", "pitch", "roll"])
      assert.ok(
        Math.abs(wrap(a.camera[key] - b.camera[key])) < 0.18,
        `${key} à ${t.toFixed(2)} s`,
      );
    // He runs here: nobody untrained goes faster with a bag on his back.
    const speed = between(a.camera.path, b.camera.path) / step;
    assert.ok(speed < 4.8, `${speed.toFixed(1)} m/s à ${t.toFixed(2)} s`);
    assert.ok(between(a.bag.at, b.bag.at) < 0.09, `sac à ${t.toFixed(2)} s`);
    for (const key of ["woman", "man", "third", "trapped"])
      // At 11.25 s the storeroom wall hides them: they take their new places.
      if (a[key] && b[key] && Math.abs(t - 11.25) > step)
        assert.ok(
          between(a[key].position, b[key].position) < 0.13,
          `${key} à ${t.toFixed(2)} s`,
        );
    a = b;
  }
});

test("épisode 5 : la vitrine se fend, puis cède", () => {
  const force = (t) => JSON.stringify(crackAt(t));
  assert.notEqual(force(0.5), force(C.hit + 1));
  assert.notEqual(force(5), force(36.5));
  assert.ok(PANES.length >= 2);
  assert.ok(FORCES.every(([t], i) => i === 0 || t > FORCES[i - 1][0]));
  // Nobody is inside before the glass is down.
  for (const at of [womanAt, manAt, thirdAt])
    for (let t = 0; t < C.break; t += 0.2) {
      const state = at(t);
      if (state) assert.ok(state.position[0] > -14.95, `${t.toFixed(1)} s`);
    }
});
test("épisode 5 : les portes obéissent à ceux qui les poussent", () => {
  assert.ok(Math.abs(serviceDoorAt(C.push - 0.05)) < 0.01);
  assert.ok(Math.abs(serviceDoorAt(C.brake)) > 0.9);
  assert.ok(Math.abs(exitDoorAt(C.panic - 0.05)) < 0.01);
  assert.ok(Math.abs(exitDoorAt(C.out)) > 0.5);
  assert.ok(Math.abs(exitDoorAt(C.closed + 0.3)) < 0.02);
  const shut = innerDoorAt(C.latched + 0.3, 1);
  assert.ok(Math.abs(shut) < 0.1);
});

test("épisode 5 : l’interface ne s’ouvre que quand il l’appelle", () => {
  for (const t of [3, 20, 40, 50, 66, 74]) {
    const { panel, sheet } = sampleEpisode(t);
    assert.equal(sheet ?? null, null, `fiche à ${t} s`);
    if (t > 30) assert.ok(!panel || panel.opacity < 0.02, `page à ${t} s`);
  }
});

test("épisode 5 : Adam garde son niveau et remplit son sac", () => {
  const { stats, level, freePoints, bag, wallet } = ADAM_AFTER_EPISODE_5;
  assert.equal(level, 2);
  assert.equal(freePoints, 0);
  assert.equal(wallet, 0);
  assert.deepEqual(stats, ADAM_AFTER_EPISODE_4.stats);
  assert.deepEqual(
    STAT_IDS.map((id) => stats[id]),
    [6, 7, 6, 8, 9, 6],
  );
  for (const id of ["trousse-de-secours", "lampe-torche", "bouteille-eau"])
    assert.ok(bag.includes(id), id);
});

test("épisode 5 : 80 secondes, des textes lisibles et leurs voix", async () => {
  assert.equal(DURATION, 80);
  assert.ok(SHOTS.length >= 6);
  for (const [i, { start, end, said, voice }] of CAPTIONS.entries()) {
    assert.ok(end - start >= 1, `${voice} trop court`);
    assert.ok(said <= end - start, `${voice} déborde`);
    assert.ok(i === 0 || start >= CAPTIONS[i - 1].end, voice);
    await access(
      new URL(`../public/assets/sons/${voice}.mp3`, import.meta.url),
    );
  }
  assert.equal(sampleEpisode(CUES.end + 0.01).lids, 1);
});
