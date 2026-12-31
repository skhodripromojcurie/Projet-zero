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
} from "../src/ep3/timeline.js";
import { CUES as BEFORE } from "../src/ep2/cues.js";
import {
  gazeAt as lastGaze,
  sampleEpisode as lastEpisode,
} from "../src/ep2/timeline.js";
import { firstAt as lastFirst, hordeAt } from "../src/ep2/people.js";
import {
  firstAt,
  packAt,
  runnerAt,
  stoopedAt,
  workerAt,
} from "../src/ep3/people.js";
import { cartonAt, FLOOR, leanAt } from "../src/ep3/props.js";
import { PAGES } from "../src/pov/panel.js";
import { ADAM_AFTER_EPISODE_3, ITEMS, RARITIES } from "../src/rpg/items.js";

const between = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const everyone = (t) => ({
  first: firstAt(t),
  runner: runnerAt(t),
  stooped: stoopedAt(t),
  worker: workerAt(t),
  ...packAt(t),
});

test("épisode 3 : une fonction pure du temps, décor et figurants compris", () => {
  for (const t of [0.4, 6.7, 31.5, 56, 61.4]) {
    const before = [sampleEpisode(t), everyone(t)];
    sampleEpisode(70);
    everyone(12);
    assert.deepEqual([sampleEpisode(t), everyone(t)], before);
  }
});

test("épisode 3 : reprend la dernière image de l’épisode 2", () => {
  const end = lastEpisode(BEFORE.end - 0.001).camera;
  const { camera } = sampleEpisode(0);
  assert.ok(between(camera.path, end.path) < 0.002);
  assert.ok(Math.abs(camera.yaw - end.yaw) < 1e-6);
  assert.ok(Math.abs(camera.pitch - end.pitch) < 1e-6);
  assert.ok(Math.abs(camera.fov - end.fov) < 0.5);
  assert.ok(Number.isFinite(lastGaze(BEFORE.end).yaw));
  assert.deepEqual(firstAt(0).position, lastFirst(BEFORE.end).position);
  const left = hordeAt(BEFORE.end).map(({ position }) => position);
  for (const { position } of packAt(0))
    assert.ok(left.some((one) => between(one, position) < 1e-9));
});

test("épisode 3 : un seul plan, ni le regard ni la course ne sautent", () => {
  const step = 1 / 48;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  for (let t = step; t < CUES.end; t += step) {
    const a = sampleEpisode(t - step).camera;
    const b = sampleEpisode(t).camera;
    for (const key of ["yaw", "pitch", "roll"])
      assert.ok(
        Math.abs(wrap(a[key] - b[key])) < 0.2,
        `${key} à ${t.toFixed(2)} s : ${wrap(a[key] - b[key]).toFixed(3)}`,
      );
    const speed = between(a.path, b.path) / step;
    assert.ok(speed < 5.6, `${speed.toFixed(1)} m/s à ${t.toFixed(2)} s`);
  }
});

test("épisode 3 : les infectés ne sautent pas et ne le touchent pas", () => {
  const step = 1 / 48;
  let before = everyone(0);
  for (let t = step; t < CUES.end; t += step) {
    const now = everyone(t);
    const eye = sampleEpisode(t).camera.path;
    for (const [name, state] of Object.entries(now)) {
      if (!state) continue;
      if (before[name]) {
        const jump = between(state.position, before[name].position);
        assert.ok(jump < 0.17, `${name} saute à ${t.toFixed(2)} s : ${jump}`);
      }
      const { position } = state;
      const apart = Math.hypot(position[0] - eye[0], position[2] - eye[2]);
      const level = Math.abs(position[1] + 1.6 - eye[1]);
      if (level < 1 && t > 1)
        assert.ok(apart > 0.45, `${name} à ${apart.toFixed(2)} m, ${t} s`);
    }
    before = now;
  }
});

test("épisode 3 : l’étagère tombe, ses cartons finissent au sol et y restent", () => {
  assert.equal(leanAt(CUES.shoulder - 0.1), 0);
  assert.ok(leanAt(CUES.pull - 0.05) < 0.12);
  assert.ok(leanAt(CUES.crash + 1) > 1.2);
  for (let i = 0; i < 12; i++) {
    for (let t = 50; t < 80; t += 0.05)
      assert.ok(cartonAt(i, t).position[1] > FLOOR, `carton ${i} sous le sol`);
    const a = cartonAt(i, 70);
    assert.ok(between(a.position, cartonAt(i, 79.9).position) < 1e-3);
  }
  const still = [workerAt(CUES.still + 0.5), workerAt(79)];
  assert.ok(between(still[0].position, still[1].position) < 1e-6);
  assert.deepEqual(still[0].pose.joints.handL, still[1].pose.joints.handL);
});

test("épisode 3 : chaque notification à son tour, sans seuil révélé", () => {
  const shown = (t) => {
    const { page, system } = sampleEpisode(t);
    return system > 0.6 ? page : null;
  };
  assert.equal(shown(CUES.item + 1), "bar");
  assert.equal(shown(CUES.optional + 1), "optional");
  for (const t of [30, 40, CUES.noise + 0.2, 53, 57, 62, 67])
    assert.equal(sampleEpisode(t).system, 0, `${t} s`);
  assert.equal(shown(CUES.xp + 0.9), "kill");
  assert.equal(shown(CUES.bonus + 1), "bonus");
  assert.equal(shown(CUES.level + 1), "level");
  const text = JSON.stringify([
    PAGES.bar,
    PAGES.optional,
    PAGES.kill,
    PAGES.bonus,
    PAGES.level,
  ]);
  for (const said of [
    "BARRE DE FER",
    "COMMUNE",
    "4–7",
    "34/40",
    "OBJECTIF OPTIONNEL ACCOMPLI",
    "INFECTÉ ÉLIMINÉ",
    "+20 XP",
    "+5 XP",
    "NIVEAU SUPÉRIEUR",
    "+3 points disponibles",
  ])
    assert.ok(text.includes(said), said);
  // The bible hides the thresholds, the classes and the infected's level.
  assert.doesNotMatch(text, /\/\s?\d+ XP|classe|profession|inventaire/i);
});

test("épisode 3 : objets configurables et état transmis à l’épisode 4", () => {
  assert.equal(Object.keys(RARITIES).length, 6);
  assert.ok(RARITIES[ITEMS["barre-de-fer"].rarity]);
  const { level, freePoints, equipped, profession } = ADAM_AFTER_EPISODE_3;
  assert.deepEqual([level, freePoints, profession], [2, 3, null]);
  assert.ok(ITEMS[equipped]);
});

test("épisode 3 : huit plans, des textes lisibles et leurs voix", async () => {
  assert.equal(DURATION, 80);
  assert.equal(SHOTS.length, 8);
  assert.equal(captionAt(60), null);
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
