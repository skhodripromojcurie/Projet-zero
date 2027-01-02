import { test } from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import {
  blowsAt,
  CAPTIONS,
  CUES,
  DURATION,
  SHOTS,
  sampleEpisode,
} from "../src/ep6/timeline.js";
import { DEAD_MAN, hunterAt } from "../src/ep6/people.js";
import {
  CHEST,
  chestAt,
  entranceAt,
  flatDoorAt,
  groundOf,
  KEYS_AT,
} from "../src/ep6/props.js";
import { FLAT, HOUSE, KERB } from "../src/environments/residence-plan.js";
import { STAT_IDS } from "../src/rpg/character.js";
import { ADAM_AFTER_EPISODE_6 } from "../src/rpg/progress.js";

const C = CUES;
const between = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test("épisode 6 : une fonction pure du temps", () => {
  for (const t of [0.4, 13, 21, 27.4, 49.1, 62.8, 71, 77.4]) {
    const before = sampleEpisode(t);
    sampleEpisode(70);
    assert.deepEqual(sampleEpisode(t), before);
  }
});

test("épisode 6 : un seul plan, sans saut ni vitesse impossible", () => {
  const step = 1 / 60;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let a = sampleEpisode(0);
  for (let t = step; t < C.end; t += step) {
    const b = sampleEpisode(t);
    for (const key of ["yaw", "pitch", "roll"])
      assert.ok(
        Math.abs(wrap(a.camera[key] - b.camera[key])) < 0.125,
        `${key} à ${t.toFixed(2)} s`,
      );
    const speed = between(a.camera.path, b.camera.path) / step;
    assert.ok(speed < 3, `${speed.toFixed(1)} m/s à ${t.toFixed(2)} s`);
    for (const key of ["bar", "keys"])
      assert.ok(
        between(a[key].at, b[key].at) < 0.07,
        `${key} à ${t.toFixed(2)} s`,
      );
    for (const key of ["hunter", "corner", "far"])
      if (a[key] && b[key])
        assert.ok(
          between(a[key].position, b[key].position) < 0.08,
          `${key} à ${t.toFixed(2)} s`,
        );
    a = b;
  }
});

test("épisode 6 : les deux coups touchent, à bout de barre", () => {
  for (const [name, t] of [
    ["first", C.first],
    ["second", C.second],
  ]) {
    const { bar } = sampleEpisode(t);
    const reach = between(bar.at, blowsAt[name]());
    assert.ok(reach > 0.3 && reach < 0.71, `${name} : ${reach.toFixed(2)} m`);
  }
  // Once down it does not move again.
  const [a, b] = [C.down + 1, C.found - 2].map(hunterAt);
  if (a && b) assert.ok(between(a.position, b.position) < 0.02);
});

test("épisode 6 : le mort reste mort, ses clés attendent une main", () => {
  assert.deepEqual(DEAD_MAN, sampleEpisode(C.found).man);
  assert.ok(between(sampleEpisode(40).keys.at, KEYS_AT) < 0.06);
  const { hands, keys } = sampleEpisode(C.take + 0.6);
  assert.ok(keys.at[1] > KERB + 0.1);
  assert.ok(hands.L.some((g) => g.world && g.weight > 0.9));
});

test("épisode 6 : les portes, l’escalier et la commode", () => {
  assert.ok(Math.abs(entranceAt(C.push - 0.05)) < 0.01);
  assert.ok(Math.abs(entranceAt(C.push + 1)) > 0.6);
  assert.ok(Math.abs(flatDoorAt(C.ajar - 0.05)) < 0.01);
  assert.ok(Math.abs(flatDoorAt(C.shut + 0.1)) < 0.01);
  assert.ok(Math.abs(groundOf(-17, -27.5) - FLAT.level) < 0.05);
  assert.ok(groundOf(HOUSE.front - 1, HOUSE.door.z) < 0.3);
  // The chest ends across the door, and only moves when pushed.
  assert.equal(chestAt(0), chestAt(C.heave));
  assert.ok(Math.abs(chestAt(79) - FLAT.door.x) < 0.5);
  assert.ok(CHEST.z < FLAT.near);
});

test("épisode 6 : niveau 3, trois points gardés, douze crédits", () => {
  const { stats, level, freePoints, wallet, quests } = ADAM_AFTER_EPISODE_6;
  assert.equal(level, 3);
  assert.equal(freePoints, 3);
  assert.equal(wallet, 12);
  assert.deepEqual(
    STAT_IDS.map((id) => stats[id]),
    [7, 8, 7, 9, 10, 7],
  );
  assert.deepEqual(quests.active, ["Les 72 premières heures"]);
});

test("épisode 6 : 80 secondes, des textes lisibles et leurs voix", async () => {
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
