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
} from "../src/ep2/timeline.js";
import { samplePov } from "../src/pov/timeline.js";
import { PAGES } from "../src/pov/panel.js";
import { CHAIN } from "../src/environments/hallway.js";
import { groundAt } from "../src/environments/stairs-plan.js";
import { PLATE } from "../src/ep2/set.js";
import { chainAt, doorAt, neighbourDoorAt } from "../src/ep2/props.js";
import { childAt, firstAt, hordeAt, neighbourAt } from "../src/ep2/people.js";

const between = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const everyone = (t) => ({
  father: neighbourAt(t),
  son: childAt(t),
  first: firstAt(t),
  ...hordeAt(t),
});

test("épisode 2 : une fonction pure du temps, personnages compris", () => {
  for (const t of [1.1, 26, 49.6, 73]) {
    const first = [sampleEpisode(t), everyone(t), chainAt(t)];
    sampleEpisode(12);
    everyone(66);
    assert.deepEqual([sampleEpisode(t), everyone(t), chainAt(t)], first);
  }
});

test("épisode 2 : reprend exactement la dernière image de l’épisode 1", () => {
  const end = samplePov(80).camera;
  const { camera } = sampleEpisode(0);
  for (const key of ["yaw", "pitch"])
    assert.ok(Math.abs(camera[key] - end[key]) < 1e-9, key);
  assert.ok(between(camera.path, end.path) < 1e-9);
  assert.ok(Math.abs(camera.fov - end.fov) < 0.5);
  assert.equal(doorAt(0), 0);
});

test("épisode 2 : un seul plan, ni le regard ni les pas ne sautent", () => {
  const step = 1 / 48;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  for (let t = step; t < CUES.end; t += step) {
    const a = sampleEpisode(t - step).camera;
    const b = sampleEpisode(t).camera;
    for (const key of ["yaw", "pitch", "roll"])
      assert.ok(
        Math.abs(wrap(a[key] - b[key])) < 0.16,
        `${key} à ${t.toFixed(2)} s`,
      );
    assert.ok(between(a.path, b.path) < 0.07, `pas à ${t.toFixed(2)} s`);
  }
});

test("épisode 2 : personne n’apparaît, ne saute ni ne flotte", () => {
  const step = 1 / 48;
  let before = everyone(0);
  for (let t = step; t < CUES.end; t += step) {
    const now = everyone(t);
    for (const [name, state] of Object.entries(now)) {
      if (!state || !before[name]) continue;
      const jump = between(state.position, before[name].position);
      assert.ok(jump < 0.14, `${name} saute à ${t.toFixed(2)} s : ${jump}`);
    }
    before = now;
  }
  for (const [name, state] of Object.entries(everyone(74)))
    if (state && name !== "first")
      for (const { x, y, z, swing } of Object.values(state.feet ?? {}))
        if (!swing && y !== undefined)
          assert.ok(y > groundAt(x, z) - 0.12, `${name} s’enfonce`);
});

test("épisode 2 : la chaînette retient la porte puis pend à son cadre", () => {
  for (let t = CUES.snap; t < CUES.slack; t += 0.1)
    assert.ok(between(chainAt(t), PLATE) < CHAIN + 0.03, `${t.toFixed(1)} s`);
  // Unhooked before the door opens wide, never the other way round.
  assert.ok(doorAt(CUES.unhook + 0.6) < 0.2);
  assert.ok(doorAt(CUES.open + 2) > 1.4);
  assert.ok(between(chainAt(CUES.open + 2), PLATE) < CHAIN + 0.05);
  assert.equal(neighbourDoorAt(CUES.bolt), 0);
});

test("épisode 2 : le Système ne montre que « Infecté »", () => {
  const { tall, ...said } = PAGES.infected;
  assert.ok(tall < 400);
  const page = JSON.stringify(said);
  assert.match(page, /Infecté/);
  assert.doesNotMatch(page, /niveau|vie|PV|XP|\d/i);
  assert.ok(sampleEpisode(CUES.identify + 1).system > 0.9);
  for (const t of [CUES.identify - 0.1, CUES.hunt + 0.1, 53, 60, 70])
    assert.equal(sampleEpisode(t).system, 0);
});

test("épisode 2 : huit plans, des textes lisibles et leurs voix", async () => {
  assert.equal(DURATION, 80);
  assert.equal(SHOTS.length, 8);
  assert.equal(CAPTIONS.length, 15);
  assert.equal(captionAt(61), null);
  for (const [i, { start, end, said, voice }] of CAPTIONS.entries()) {
    assert.ok(end - start >= 1, `${voice} trop court`);
    assert.ok(said <= end - start + 0.6, `${voice} déborde`);
    assert.ok(i === 0 || start >= CAPTIONS[i - 1].start, voice);
    await access(
      new URL(`../public/assets/sons/${voice}.mp3`, import.meta.url),
    );
  }
  assert.ok(sampleEpisode(CUES.end + 0.01).lids === 1);
});
