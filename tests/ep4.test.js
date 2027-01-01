import { test } from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import {
  CAPTIONS,
  CUES,
  DURATION,
  SHOTS,
  captionAt,
  sampleEpisode,
} from "../src/ep4/timeline.js";
import { CUES as BEFORE } from "../src/ep3/cues.js";
import { sampleEpisode as lastEpisode } from "../src/ep3/timeline.js";
import { workerAt } from "../src/ep3/people.js";
import { DEAD, manAt, womanAt } from "../src/ep4/people.js";
import { bagAt, bottleAt, FLOOR, smallAt } from "../src/ep4/props.js";
import { MENU, sheetAt } from "../src/ep4/menu.js";
import { STAT_IDS, STATS, spend } from "../src/rpg/character.js";
import { ADAM_AFTER_EPISODE_3 } from "../src/rpg/items.js";

const between = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const values = (sheet) => STAT_IDS.map((id) => sheet.stats[id]);

test("épisode 4 : une fonction pure du temps", () => {
  for (const t of [0.4, 13, 41.6, 64.4, 68.5, 77.4]) {
    const before = sampleEpisode(t);
    sampleEpisode(70);
    assert.deepEqual(sampleEpisode(t), before);
  }
});

test("épisode 4 : reprend la dernière image de l’épisode 3", () => {
  const last = lastEpisode(BEFORE.end - 0.001);
  const { camera, bar, adapt } = sampleEpisode(0);
  assert.ok(between(camera.path, last.camera.path) < 0.002);
  for (const key of ["yaw", "pitch", "fov", "lift", "roll"])
    assert.ok(Math.abs(camera[key] - last.camera[key]) < 0.01, key);
  assert.ok(between(bar.at, last.bar.at) < 0.002);
  assert.ok(Math.abs(adapt - last.adapt) < 0.01);
  // The one under the shelf stays there, and stays dead.
  const { hands, ...still } = DEAD;
  const { hands: before, ...then } = workerAt(BEFORE.end);
  assert.deepEqual(still, then);
  // Only his hand was lifted out of the floor.
  assert.deepEqual(hands.R, before.R);
  assert.ok(hands.L[0].target[1] > FLOOR + 0.03);
});

test("épisode 4 : un seul plan, sans saut ni vitesse impossible", () => {
  const step = 1 / 60;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let a = sampleEpisode(0);
  for (let t = step; t < CUES.end; t += step) {
    const b = sampleEpisode(t);
    for (const key of ["yaw", "pitch", "roll"])
      assert.ok(
        Math.abs(wrap(a.camera[key] - b.camera[key])) < 0.12,
        `${key} à ${t.toFixed(2)} s`,
      );
    const speed = between(a.camera.path, b.camera.path) / step;
    assert.ok(speed < 2.2, `${speed.toFixed(1)} m/s à ${t.toFixed(2)} s`);
    for (const key of ["bag", "bottle"])
      assert.ok(
        between(a[key].at, b[key].at) < 0.06,
        `${key} saute à ${t.toFixed(2)} s`,
      );
    assert.ok(
      between(a.small.position, b.small.position) < 0.08,
      `petit carton à ${t.toFixed(2)} s`,
    );
    for (const key of ["woman", "man"])
      if (a[key] && b[key])
        assert.ok(between(a[key].position, b[key].position) < 0.06, key);
    a = b;
  }
});

test("épisode 4 : la fiche suit exactement le script", () => {
  const { level, freePoints } = ADAM_AFTER_EPISODE_3;
  const opened = sheetAt(CUES.gains + 2);
  assert.deepEqual([opened.level, opened.freePoints], [level, freePoints]);
  assert.deepEqual(
    STAT_IDS.map((id) => STATS[id].name),
    ["Force", "Agilité", "Vitalité", "Intelligence", "Perception", "Volonté"],
  );
  assert.deepEqual(values(sheetAt(MENU.open)), [5, 5, 5, 7, 6, 5]);
  assert.deepEqual(values(opened), [6, 6, 6, 8, 7, 6]);
  const perception = (t) => [
    sheetAt(t).stats.perception,
    sheetAt(t).freePoints,
  ];
  assert.deepEqual(perception(CUES.first + 0.01), [8, 2]);
  assert.deepEqual(perception(CUES.second + 0.01), [9, 1]);
  const done = sheetAt(CUES.confirm);
  assert.deepEqual(values(done), [6, 7, 6, 8, 9, 6]);
  assert.equal(done.freePoints, 0);
  assert.throws(() => spend(done, "strength"));
  assert.deepEqual([done.class, done.profession], [null, null]);
});

test("épisode 4 : l’interface ne s’ouvre que quand il l’appelle", () => {
  for (const t of [1, 9, MENU.open - 0.02, MENU.close + 0.02, 60, 77])
    assert.equal(sampleEpisode(t).sheet, null, `${t} s`);
  const asked = sampleEpisode(CUES.ask + 0.6).sheet;
  assert.equal(asked.ask, 1);
  assert.ok(sampleEpisode(CUES.ask - 0.1).sheet.ask === 0);
  // The pane hangs in the air: it does not follow his eyes.
  const [a, b] = [22.5, 26].map((t) => sampleEpisode(t).sheet);
  assert.ok(between(a.at, b.at) < 0.03);
  // His senses only change after he accepts.
  assert.equal(sampleEpisode(CUES.confirm).acute, 0);
  assert.ok(sampleEpisode(CUES.drop).acute > 0.9);
});

test("épisode 4 : le sac et la bouteille obéissent à sa main", () => {
  const hook = bagAt(0).at;
  assert.ok(between(bagAt(CUES.grab).at, hook) < 1e-6);
  assert.ok(between(bagAt(CUES.zip).at, bagAt(79).at) < 1e-6);
  assert.equal(bagAt(CUES.zip - 0.01).zip, 0);
  assert.equal(bagAt(CUES.zipped).zip, 1);
  assert.ok(between(bottleAt(CUES.bottle - 0.01).at, bottleAt(0).at) < 1e-6);
  const [into, bag] = [bottleAt(75).at, bagAt(75).at];
  assert.ok(Math.hypot(into[0] - bag[0], into[2] - bag[2]) < 0.1);
  assert.ok(into[1] < bag[1] - 0.3);
  // A hand holds each thing for as long as it moves.
  for (let t = CUES.lift; t < CUES.set; t += 0.05)
    assert.ok(sampleEpisode(t).hands.L.some((g) => g.world && g.weight > 0.98));
  for (let t = CUES.bottle + 0.02; t < CUES.inside - 0.15; t += 0.05)
    assert.ok(sampleEpisode(t).hands.L.some((g) => g.world && g.weight > 0.98));
  for (let t = 0; t < 80; t += 0.05)
    assert.ok(smallAt(t).position[1] > FLOOR + 0.05);
});

test("épisode 4 : les infectés restent dehors, derrière la vitrine", () => {
  for (const at of [womanAt, manAt]) {
    assert.equal(at(60), null);
    for (let t = 69.5; t < CUES.end; t += 0.1)
      assert.ok(at(t).position[0] > -14.7, `${t} s`);
  }
});

test("épisode 4 : dix plans, des textes lisibles et leurs voix", async () => {
  assert.equal(DURATION, 80);
  assert.equal(SHOTS.length, 10);
  assert.equal(captionAt(52), null);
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
