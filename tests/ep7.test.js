import { test } from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import {
  CAPTIONS,
  CUES,
  DURATION,
  SHOTS,
  sampleEpisode,
} from "../src/ep7/timeline.js";
import { openAt } from "../src/ep7/menu.js";
import { variantAt } from "../src/ep7/people.js";
import {
  ADAM_AFTER_EPISODE_6,
  ADAM_AFTER_EPISODE_7,
  headcount,
  QUEST,
  WORLD,
} from "../src/rpg/progress.js";

const C = CUES;
const between = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

test("épisode 7 : une fonction pure du temps", () => {
  for (const t of [0.4, 5.2, 12, 24, 43, 57, 67.5, 77.4]) {
    const before = sampleEpisode(t);
    sampleEpisode(70);
    assert.deepEqual(sampleEpisode(t), before);
  }
});

test("épisode 7 : un seul plan, sans saut ni vitesse impossible", () => {
  const step = 1 / 60;
  let a = sampleEpisode(0);
  for (let t = step; t < C.end; t += step) {
    const b = sampleEpisode(t);
    for (const key of ["yaw", "pitch", "roll"])
      assert.ok(
        Math.abs(wrap(a.camera[key] - b.camera[key])) < 0.1,
        `${key} à ${t.toFixed(2)} s`,
      );
    const speed = between(a.camera.path, b.camera.path) / step;
    assert.ok(speed < 2, `${speed.toFixed(1)} m/s à ${t.toFixed(2)} s`);
    for (const key of ["bar", "snack", "bottle", "photo"])
      assert.ok(
        between(a[key].at, b[key].at) < 0.05,
        `${key} à ${t.toFixed(2)} s`,
      );
    b.drifters.forEach((state, i) => {
      if (state && a.drifters[i])
        assert.ok(between(state.position, a.drifters[i].position) < 0.05);
    });
    a = b;
  }
});

test("épisode 7 : le rapport mondial tombe juste", () => {
  assert.equal(headcount("alive"), 4.1e9);
  assert.equal(headcount("infected"), 3.28e9);
  assert.equal(headcount("dead"), 820e6);
  const total = Object.keys(WORLD.shares).reduce(
    (sum, id) => sum + headcount(id),
    0,
  );
  assert.equal(total, WORLD.reference);
});

test("épisode 7 : la quête continue, elle ne recommence pas", () => {
  assert.ok(QUEST.left < 60 * 3600 && QUEST.left > 50 * 3600);
  const a = sampleEpisode(42).book.left;
  const b = sampleEpisode(45).book.left;
  assert.equal(a - b, 3);
});

test("épisode 7 : niveau 3, points gardés, les pages dans l’ordre", () => {
  assert.equal(ADAM_AFTER_EPISODE_7.level, 3);
  assert.equal(ADAM_AFTER_EPISODE_7.freePoints, 3);
  assert.equal(ADAM_AFTER_EPISODE_7.wallet, ADAM_AFTER_EPISODE_6.wallet);
  const pages = ["menu", "sheet", "skill", "item", "quest", "report"].map(
    openAt,
  );
  assert.deepEqual(
    pages,
    [...pages].sort((a, b) => a - b),
  );
  assert.equal(sampleEpisode(C.shut + 1).book, null);
});

test("épisode 7 : la variante ne bouge que la tête, vers sa fenêtre", () => {
  const a = variantAt(C.parted);
  const b = variantAt(C.turned);
  assert.deepEqual(a.position, b.position);
  assert.equal(a.yaw, b.yaw);
  assert.ok(
    Math.abs(a.pose.joints.head[1] - b.pose.joints.head[1]) > 0.1,
    "la tête tourne",
  );
});

test("épisode 7 : 80 secondes, des textes lisibles et leurs voix", async () => {
  assert.equal(DURATION, 80);
  assert.equal(SHOTS.length, 8);
  for (const [i, { start, end, said, voice }] of CAPTIONS.entries()) {
    assert.ok(end - start >= 1, `${voice} trop court`);
    assert.ok(said <= end - start, `${voice} déborde`);
    assert.ok(i === 0 || start >= CAPTIONS[i - 1].end, voice);
    await access(
      new URL(`../public/assets/sons/${voice}.mp3`, import.meta.url),
    );
  }
  assert.equal(sampleEpisode(C.end + 0.01).lids, 1);
});
