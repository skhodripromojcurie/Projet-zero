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
import { REWARDS } from "../src/rpg/items.js";
import { PAGES } from "../src/pov/panel.js";
import { groundAt } from "../src/environments/stairs-plan.js";
import { CHAIN, onLeaf, PLATE } from "../src/ep2/set.js";
import { lampAt, OUTAGES } from "../src/ep2/light.js";
import {
  bumperAt,
  cartAt,
  chainAt,
  chainLineAt,
  doorAt,
  neighbourDoorAt,
} from "../src/ep2/props.js";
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

/** Someone who falls turns about his hips, not about his heels. */
const hips = ({ position: [x, y, z], yaw, tilt = [0] }) => [
  x + 0.9 * Math.sin(tilt[0]) * Math.sin(yaw),
  y + 0.9 * Math.cos(tilt[0]),
  z + 0.9 * Math.sin(tilt[0]) * Math.cos(yaw),
];

test("épisode 2 : personne n’apparaît, ne saute ni ne flotte", () => {
  const step = 1 / 48;
  let before = everyone(0);
  for (let t = step; t < CUES.end; t += step) {
    const now = everyone(t);
    for (const [name, state] of Object.entries(now)) {
      if (!state || !before[name]) continue;
      // Out of sight, behind Adam, he has had time to turn over.
      if (name === "first" && t - step < CUES.reward && t >= CUES.reward) {
        const { yaw, path } = sampleEpisode(t).camera;
        const [dx, , dz] = hips(state).map((v, i) => v - path[i]);
        assert.ok(Math.cos(Math.atan2(dx, dz) - yaw) < 0.4, "vu se retourner");
        continue;
      }
      const jump = between(hips(state), hips(before[name]));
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
  assert.ok(doorAt(CUES.unhook - 0.3) < 0.03);
  assert.ok(doorAt(CUES.open + 2) > 1.4);
  assert.ok(between(chainAt(CUES.open + 2), PLATE) < CHAIN + 0.05);
  assert.equal(neighbourDoorAt(CUES.bolt), 0);
});

test("épisode 2 : la chaînette contourne la porte sans la traverser", () => {
  for (let t = CUES.snap; t < CUES.open + 1; t += 1 / 24) {
    const angle = doorAt(t);
    for (const [x, , z] of chainLineAt(t)) {
      // The same point, seen from the leaf: across it, and into its thickness.
      const [ox, , oz] = onLeaf(angle, [0, 0, 0]);
      const [dx, dz] = [x - ox, z - oz];
      const across = dx * Math.cos(angle) - dz * Math.sin(angle);
      const deep = dx * Math.sin(angle) + dz * Math.cos(angle);
      const inWood = across < 0.914 && deep > 0.002 && deep < 0.058;
      assert.ok(!inWood, `dans le bois à ${t.toFixed(2)} s`);
    }
  }
});

test("épisode 2 : vivants et infectés gardent leurs distances", () => {
  const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  for (let t = 0; t < CUES.end; t += 1 / 12) {
    const at = `à ${t.toFixed(2)} s`;
    const eye = sampleEpisode(t).camera.path;
    const [son, father, first] = [childAt(t), neighbourAt(t), firstAt(t)];
    // Once through their door, nobody sees them any more.
    if (son && father && t < CUES.thanks + 1)
      assert.ok(flat(son.position, father.position) > 0.36, `famille ${at}`);
    if (first) {
      assert.ok(flat(hips(first), eye) > 1.3, `Adam ${at}`);
      if (son)
        assert.ok(flat(first.position, son.position) > 0.85, `fils ${at}`);
    }
    const pack = hordeAt(t).filter(Boolean);
    pack.forEach((one, i) => {
      const level = Math.abs(one.position[1] + 1.6 - eye[1]);
      if (level < 1) assert.ok(flat(one.position, eye) > 0.95, `horde ${at}`);
      for (const other of pack.slice(i + 1))
        assert.ok(between(one.position, other.position) > 0.5, `mêlée ${at}`);
    });
  }
});

test("épisode 2 : le chariot pousse l’infecté, puis le dépasse sans le traverser", () => {
  const gap = (t) => firstAt(t).position[0] - bumperAt(t)[0];
  assert.ok(gap(CUES.hit - 0.2) > 0.25, "pas encore touché");
  // In front of him, and touching, for as long as he is carried.
  for (let t = CUES.hit + 0.02; t < CUES.topple; t += 1 / 24)
    assert.ok(gap(t) > 0.1 && gap(t) < 0.25, `contact à ${t.toFixed(2)} s`);
  const carried =
    firstAt(CUES.topple).position[0] - firstAt(CUES.hit).position[0];
  assert.ok(carried > 0.35, `recul ${carried.toFixed(2)} m`);
  for (let t = CUES.topple + 0.15; t < CUES.topple + 1.3; t += 1 / 24) {
    const { position } = cartAt(t);
    const aside = position[2] - firstAt(t).position[2];
    assert.ok(aside > 0.4, `${aside.toFixed(2)} m à ${t.toFixed(2)} s`);
    // Nor through the rail.
    assert.ok(position[2] + 0.27 < 8.56 + 0.01);
  }
});

test("épisode 2 : la lumière manque aux moments prévus, puis revient", () => {
  for (const [from, to] of OUTAGES) {
    assert.ok(lampAt((from + to) / 2) < 0.05);
    assert.ok(lampAt(to + 0.03) > 0.5);
  }
});

test("épisode 2 : l’identification ne dit que « Infecté »", () => {
  const { tall, ...said } = PAGES.infected;
  assert.ok(tall < 400);
  const page = JSON.stringify(said);
  assert.match(page, /Infecté/);
  assert.doesNotMatch(page, /niveau|vie|PV|XP|\d/i);
  assert.ok(sampleEpisode(CUES.identify + 1).system > 0.9);
  for (const t of [CUES.identify - 0.1, CUES.hunt + 0.5, 53, 62.1, 70])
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

test("épisode 2 : l’enfant est à l’abri avant que le chariot parte", () => {
  const [son, father] = [childAt(CUES.safe), neighbourAt(CUES.safe)];
  assert.ok(between(son.position, father.position) < 0.7);
  assert.ok(CUES.safe < CUES.grab && CUES.grab < CUES.shove);
});

test("épisode 2 : la quête secondaire remplit la moitié de la barre", () => {
  const { page, system, countdown } = sampleEpisode(CUES.reward + 2.3);
  assert.equal(page, "rescue");
  assert.ok(system > 0.95);
  assert.equal(countdown, 0.5);
  assert.equal(sampleEpisode(CUES.reward + 0.6).countdown, 0);
  // Two full seconds to look at the bar once it has stopped.
  for (let t = CUES.reward + 1.9; t < CUES.reward + 3.8; t += 0.1)
    assert.ok(sampleEpisode(t).system > 0.95, `quête à ${t.toFixed(1)} s`);
  // Not before the boy is home, and the other half waits for episode 3.
  assert.ok(CUES.reward > CUES.bolt);
  assert.equal(REWARDS.rescue, REWARDS.infected + REWARDS.improvised);
  assert.doesNotMatch(JSON.stringify(PAGES.rescue), /\/|niveau 2/i);
});

test("épisode 2 : ni bras dans le mur, ni main au travers de la rampe", () => {
  for (let t = CUES.fingers + 0.6; t < CUES.leaves - 0.4; t += 0.25) {
    // The opening stops at 1.44 m, and the hand goes round the leaf (0.914 m
    // wide), not into it: the wrist stays well in front of the wood.
    const { target, elbow } = neighbourAt(t).hands.R.at(-1);
    assert.ok(target[0] < 1.43 && elbow[0] < 0, `voisin à ${t} s`);
    const face = onLeaf(doorAt(t), [0.89, target[1], 0.15]);
    assert.ok(target[2] > face[2], `main dans la porte à ${t} s`);
  }
  // His father's hand stays on his own side of the boy.
  for (let t = CUES.flee + 0.4; t < 52.8; t += 0.1) {
    const [son, father] = [childAt(t).position, neighbourAt(t)];
    for (const { target, weight } of father.hands.L) {
      if (weight < 0.95 || target[0] < 0.2) continue;
      const [ax, az] = [
        father.position[0] - son[0],
        father.position[2] - son[2],
      ];
      const side = (target[0] - son[0]) * ax + (target[2] - son[2]) * az;
      assert.ok(side > 0, `père à ${t.toFixed(1)} s`);
    }
  }
  // Nobody of those who touch the walls is without them.
  for (const t of [CUES.hunt, CUES.topple, CUES.thanks, CUES.rising + 1])
    assert.ok(firstAt(t).walls && firstAt(t).floor !== undefined, `mur ${t} s`);
  for (let t = CUES.child + 3.6; t < CUES.flee; t += 0.1)
    for (const { target } of Object.values(childAt(t).hands).flat())
      assert.ok(target[2] < 8.53, `enfant à ${t.toFixed(1)} s`);
});
