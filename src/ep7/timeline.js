import {
  blinks,
  clamp,
  mix,
  noise,
  pulse,
  smooth,
  smoother,
  track,
} from "../animations/curves.js";
import { flow } from "../actors/route.js";
import { UPPER } from "../environments/residence-plan.js";
import { createGaze, wrap } from "../pov/gaze.js";
import { fist, gazeFrame, lerp, pinch, unit } from "../pov/held.js";
import { createWalker, timeWords } from "../pov/take.js";
import { CAPTIONS, CUES, DURATION } from "./cues.js";
import { PANE, paneAt, pagesAt, pageLook } from "./menu.js";
import { driftersAt, variantAt, variantHead } from "./people.js";
import {
  BAR_AT,
  BOTTLE_AT,
  bottleAt,
  edgeAt,
  GAP,
  onTable,
  partedAt,
  PHOTO_AT,
  photoAt,
  SNACK_AT,
  snackAt,
  stirAt,
  TORCH_AT,
  torchAt,
} from "./props.js";
export { CAPTIONS, CUES, DURATION, SHOTS } from "./cues.js";

const C = CUES;
/* ---- Where his eyes are: seated, then at the window ----------------------------- */
const PATH = [
  [0, -12.1, 1.25, -32.7],
  [C.grab - 0.5, -12.1, 1.25, -32.7],
  [C.grab, -12.06, 1.1, -32.47],
  [C.grab + 0.6, -12.1, 1.25, -32.7],
  [C.stand - 0.5, -12.1, 1.25, -32.7],
  [C.stand, -12.06, 1.1, -32.47],
  [C.stand + 0.6, -12.1, 1.23, -32.67],
  [C.drop, -12.14, 1.06, -32.42],
  [C.photo, -12.17, 0.97, -32.27],
  [C.photo + 0.9, -12.11, 1.24, -32.7],
  [C.laid - 0.8, -12.11, 1.24, -32.7],
  [C.laid, -12.17, 0.97, -32.27],
  [17.4, -12.1, 1.26, -32.73],
  [30, -12.1, 1.26, -32.74],
  [50, -12.1, 1.25, -32.73],
  [C.shut, -12.1, 1.24, -32.72],
  [C.metal, -12.08, 1.25, -32.71],
  [C.rise, -12.06, 1.25, -32.66],
  [C.bar, -12.28, 0.98, -32.14],
  [C.bar + 0.4, -12.26, 1.14, -32.16],
  [C.dark, -12.44, 1.07, -32.02],
  [C.dark + 0.75, -11.85, 1.54, -32.3],
  [69.5, -11.25, 1.57, -31.95],
  [70.1, -10.95, 1.56, -31.5],
  [C.window, -10.76, 1.53, -31.12],
  [C.part, -10.68, 1.5, -31.02],
  [C.parted, -10.69, 1.52, -31.26],
  [C.identify, -10.66, 1.52, -31.27],
  [C.hide, -10.66, 1.52, -31.27],
  [C.hide + 0.3, -10.88, 1.48, -31.5],
  [C.hide + 0.65, -10.98, 1.44, -31.78],
  [C.end, -11.0, 1.43, -31.82],
];
const along = [1, 2, 3].map((i) => flow(PATH.map((key) => [key[0], key[i]])));
export const pathAt = (t) => [along[0](t), UPPER + along[1](t), along[2](t)];

/* ---- What he looks at -------------------------------------------------------------- */
const above = (at, y) => at.map((v, i) => v + y * (i === 1));
const WINDOW = [-10.3, UPPER + 1.35, -30.75];
const LOOKS = [
  [0, 0, [-12.2, UPPER + 0.95, -31.7]],
  [1.9, 0.6, [-12.6, UPPER + 1.35, -29.5]],
  [C.grab - 0.55, 0.45, above(BOTTLE_AT, 0.14)],
  [C.drink - 0.5, 0.5, [-12.3, UPPER + 1.95, -29.5]],
  [C.drunk + 0.15, 0.5, above(BOTTLE_AT, 0.12)],
  [C.stand + 0.25, 0.55, [-12.5, UPPER + 0.95, -30.2]],
  [C.drop - 0.5, 0.45, SNACK_AT],
  [C.photo - 0.5, 0.35, above(PHOTO_AT, 0.09)],
  [C.photo + 0.55, 0.55, { yaw: 0.02, pitch: -0.3 }],
  [C.laid - 0.6, 0.5, above(PHOTO_AT, 0.07)],
  [C.laid + 0.4, 0.7, [-12.9, UPPER + 1.5, -29.2]],
  ...pageLook,
  [C.shut + 0.35, 0.7, [-12.2, UPPER + 0.8, -31.2]],
  [C.scrape + 0.25, 0.5, [-10.6, UPPER + 1.15, -30.9]],
  [C.metal + 0.1, 0.4, WINDOW],
  [C.rise + 0.05, 0.45, above(BAR_AT, 0.02)],
  [C.dark - 0.5, 0.4, above(TORCH_AT, 0.03)],
  [C.dark + 0.35, 0.55, WINDOW],
  [70.3, 0.6, [-9.3, UPPER + 1.3, -30.6]],
  [C.part + 0.5, 0.7, [-4.4, 1.0, -28.3]],
  [72.75, 0.65, [variantHead[0], 1.3, variantHead[2]]],
  [C.label + 0.1, 0.4, [variantHead[0], 1.42, variantHead[2] + 0.1]],
  [C.hide + 0.04, 0.4, [-10.33, UPPER + 1.35, -31.9]],
];
const { look, facing } = createGaze({
  looks: LOOKS,
  pathAt,
  duration: DURATION,
  first: 0,
});
export const gazeAt = look;
export const { walkedAt, pacedAt, standing } = createWalker(
  pathAt,
  facing,
  DURATION,
  () => 0.5,
);
/** 1 on the sofa, 0 on his feet. */
const seatedAt = (t) => 1 - smoother(C.bar + 0.25, C.dark + 0.7, t);
/** The shoulders: square to the table as long as he sits. */
const turnAt = (t) => wrap(facing(t)) * (1 - 0.85 * seatedAt(t));
function bodyAt(t, breath) {
  const body = standing(t, breath);
  const sat = seatedAt(t);
  if (sat > 0) {
    const j = body.pose.joints;
    // Leaning lowers all of him: his knees give, his feet stay down.
    const low = Math.max(0, 1.25 - along[1](t));
    const bent = Math.asin(Math.min(0.9, low / 0.42));
    for (const [side, s] of [
      ["L", 1],
      ["R", -1],
    ]) {
      j[`thigh${side}`] = lerp(
        j[`thigh${side}`],
        [
          -1.5 - bent,
          0,
          s * (0.12 + 0.95 * bent + 0.5 * smoother(C.rise, C.bar, t)),
        ],
        sat,
      );
      j[`shin${side}`] = lerp(j[`shin${side}`], [1.52 + bent, 0, 0], sat);
      j[`foot${side}`] = lerp(j[`foot${side}`], [-0.02, 0, 0], sat);
    }
    body.gait *= 1 - sat;
  }
  return { ...body, yaw: turnAt(t) };
}

/* ---- The bar: on the table, then in his right hand ----------------------------------- */
const HELD = [
  [C.bar + 0.1, [0.25, -0.34, 0.36], [-0.5, 0.35, 0.78]],
  [C.dark, [0.28, -0.44, 0.3], [-0.2, 0.3, 0.93]],
  [69.3, [0.29, -0.57, 0.14], [0.05, -0.5, 0.85]],
  [78.4, [0.29, -0.57, 0.14], [0.05, -0.5, 0.85]],
  [79.0, [0.24, -0.3, 0.3], [-0.25, 0.88, 0.25]],
  [DURATION, [0.24, -0.3, 0.3], [-0.25, 0.88, 0.25]],
];
const chestFrame = (t, camera) =>
  gazeFrame(
    {
      yaw: camera.yaw + 0.6 * wrap(turnAt(t) - camera.yaw),
      pitch: camera.pitch * 0.12,
    },
    camera.path,
  );
const LYING = { dir: [-1, 0, 0.06], palm: [0, -1, 0.05] };
export function barAt(t, camera) {
  const frame = chestFrame(t, camera);
  let i = HELD.findIndex(([at]) => at > t);
  if (i < 0) i = HELD.length;
  const [t0, a0, d0] = HELD[Math.max(0, i - 1)];
  const [t1, a1, d1] = HELD[Math.min(HELD.length - 1, i)];
  const w = t1 > t0 ? smoother(t0, t1, t) : 0;
  const shiver = [0, 1, 2].map((k) => 0.002 * noise(t * 7, 300 + k));
  const up = smoother(C.bar, C.bar + 0.6, t);
  const at = frame.point(lerp(a0, a1, w)).map((v, k) => v + shiver[k]);
  const dir = frame.vector(unit(lerp(d0, d1, w)));
  return {
    at: lerp(BAR_AT, at, up),
    dir: unit(lerp(LYING.dir, dir, up)),
    palm: unit(lerp(LYING.palm, frame.vector([-1, -0.25, 0.25]), up)),
    lifted: up,
  };
}

/* ---- The whole image ------------------------------------------------------------------ */
const shake = (t, rate, seed) => noise(t * rate, seed);
export function sampleEpisode(time) {
  const t = clamp(time, 0, DURATION);
  const fear = track(
    [
      [0, 0.16],
      [9, 0.14],
      [12, 0.26],
      [17, 0.18],
      [50, 0.18],
      [56, 0.4],
      [63, 0.45],
      [C.scrape, 0.4],
      [C.metal + 0.2, 0.62],
      [C.window, 0.58],
      [C.label, 0.68],
      [C.turn + 0.3, 0.75],
      [C.turned, 0.95],
      [C.end, 1],
    ],
    t,
  );
  const breath = mix(
    Math.sin((t * 2 * Math.PI) / 4.2),
    Math.sin((t * 2 * Math.PI) / 1.7),
    smooth(0.45, 0.95, fear),
  );
  const body = bodyAt(t, breath);
  const gaze = look(t);
  const nerves = 1 + 0.9 * fear;
  const path = pathAt(t);
  const jolt =
    0.25 * pulse(t, C.metal + 0.03, 0.06, 0.4) +
    1.0 * pulse(t, C.hide, 0.06, 0.5);
  const chew =
    (smooth(C.bite + 0.5, C.bite + 0.7, t) - smooth(3.9, 4.1, t)) *
    Math.sin(t * 9.5);
  const camera = {
    yaw: gaze.yaw + 0.006 * nerves * shake(t, 0.8, 411) + dart(421, t),
    pitch:
      gaze.pitch +
      0.006 * nerves * shake(t, 1.0, 412) +
      dart(422, t) +
      (0.004 + 0.005 * fear) * breath +
      0.003 * chew +
      0.05 * jolt +
      // A sigh, seen from inside.
      0.03 * pulse(t, 14.0, 0.9, 1.1) +
      0.025 * pulse(t, 60.6, 0.9, 1.2) +
      0.006 * body.gait * Math.cos(body.phase * 2),
    roll:
      0.011 * body.gait * Math.sin(body.phase) +
      0.008 * nerves * shake(t, 0.5, 413),
    lift:
      0.005 * breath +
      0.012 * body.gait * Math.abs(Math.sin(body.phase)) +
      0.0012 * chew,
    fov:
      2.5 * jolt +
      track(
        [
          [0, 62],
          [7, 60],
          [C.photo, 58],
          [C.photo + 1.6, 46],
          [15, 46],
          [C.laid, 56],
          [C.menu, 58],
          [C.sheet + 0.6, 54],
          [50, 54],
          [C.people + 1, 50],
          [62, 47],
          [C.shut + 0.6, 60],
          [C.rise, 62],
          [C.window, 62],
          [C.parted, 50],
          // Sharper senses: the far end of the street comes to him.
          [73.9, 25],
          [C.turned, 22.5],
          [C.hide, 22.5],
          [C.hide + 0.3, 62],
          [C.end, 60],
        ],
        t,
      ),
    path,
    free: 1,
    near: 0.1,
  };
  const lids = Math.max(
    1 - smoother(0.1, 0.9, t),
    blinks(
      t,
      [
        3.4, 4.6, 6.2, 8.0, 10.8, 13.9, 14.25, 17.2, 19.9, 22.6, 27.3, 30.4,
        33.2, 35.6, 38.9, 41.9, 44.8, 47.9, 51.9, 57.6, 61.1, 61.5, 64.5, 66.4,
        68.9, 70.9, 73.1, 75.9,
      ],
      0.07,
      0.14,
    ),
    t >= C.end ? 1 : 0,
  );

  /* Hands */
  const between = (a, b, c, d) => smoother(a, b, t) * (1 - smoother(c, d, t));
  const frame = chestFrame(t, camera);
  const eyes = gazeFrame(camera, path);
  // What he holds follows his shoulders more than his eyes.
  const lap = gazeFrame(
    { yaw: camera.yaw * 0.6, pitch: mix(camera.pitch, -0.25, 0.5) },
    path,
  );
  const snack = snackAt(t, lap);
  const bottle = bottleAt(t, lap);
  const photo = photoAt(t, eyes);
  const bar = barAt(t, camera);
  const gripped = fist("R", bar.at, bar.dir, bar.palm);

  // Thumb in front, fingers behind: lying on the table he takes it from above.
  const snackHeld = pinch(
    "L",
    snack.at.map((v, i) => v - 0.02 * snack.dir[i]),
    lap.vector([0.55, 0.75, 0.35]),
    lap.vector([0.75, -0.45, -0.25]),
  );
  const snackLaid = pinch(
    "L",
    snack.at.map((v, i) => v - 0.02 * snack.dir[i]),
    [-0.35, -0.6, 0.72],
    [-0.35, -0.72, -0.6],
  );
  const snackHand = {
    world: true,
    target: lerp(snackHeld.target, snackLaid.target, snack.down),
    fingers: unit(lerp(snackHeld.fingers, snackLaid.fingers, snack.down)),
    palm: unit(lerp(snackHeld.palm, snackLaid.palm, snack.down)),
  };
  const grip = bottle.at.map((v, i) => v + 0.14 * bottle.axis[i]);
  const round = fist(
    "R",
    grip,
    bottle.axis,
    unit(lerp([0.75, -0.1, 0.55], lap.vector([-0.8, 0.1, 0.5]), bottle.lifted)),
    [0.08, 0.077],
  );
  const right = unit([
    photo.up[1] * photo.face[2] - photo.up[2] * photo.face[1],
    photo.up[2] * photo.face[0] - photo.up[0] * photo.face[2],
    photo.up[0] * photo.face[1] - photo.up[1] * photo.face[0],
  ]);
  // `right` of the picture as he sees it.
  const corner = photo.at.map(
    (v, i) => v + 0.05 * photo.up[i] + 0.072 * right[i] - 0.048 * photo.face[i],
  );
  const photoHand = pinch(
    "R",
    corner,
    [0, 1, 2].map((i) => -0.62 * right[i] + 0.72 * photo.up[i]),
    [0, 1, 2].map((i) => 0.9 * photo.face[i] - 0.35 * right[i]),
  );
  const torchGrip = TORCH_AT.map((v, i) => v + 0.02 * (i === 1));
  const edge = edgeAt(t);

  const hands = {
    L: [
      {
        ...snackHand,
        weight: 1 - smoother(C.drop + 0.05, C.drop + 0.55, t),
        curl: 0.62,
        pinch: 1 - smoother(C.drop, C.drop + 0.2, t),
        elbow: lap.vector([-0.6, -0.8, 0.05]),
      },
      // The switch of the torch, under his thumb.
      {
        ...fist("L", torchGrip, [0, 1, 0], [-0.75, 0, 0.66]),
        weight: between(
          C.dark - 0.5,
          C.dark - 0.06,
          C.dark + 0.12,
          C.dark + 0.5,
        ),
        curl: 1.05,
        grasp: between(
          C.dark - 0.15,
          C.dark - 0.03,
          C.dark + 0.1,
          C.dark + 0.22,
        ),
        elbow: [0.6, -0.6, -0.3],
      },
      {
        ...pinch("L", edge, [0.78, 0.42, -0.3], [-0.25, -0.2, 0.93]),
        weight: between(
          C.part - 0.55,
          C.part - 0.05,
          C.hide + 0.02,
          C.hide + 0.3,
        ),
        curl: 0.5,
        pinch: between(C.part - 0.16, C.part, C.hide, C.hide + 0.1),
        elbow: [-0.5, -0.75, -0.35],
      },
    ],
    R: [
      // Tearing the wrapper.
      {
        ...pinch(
          "R",
          snack.at.map(
            (v, i) =>
              v +
              (0.055 - 0.05 * snack.open) * snack.dir[i] +
              0.03 * snack.open * lap.vector([1, 0, -0.3])[i],
          ),
          lap.vector([-0.6, 0.35, 0.7]),
          lap.vector([-0.6, -0.75, -0.1]),
        ),
        weight: between(0.1, 0.5, C.tear + 0.72, C.tear + 1.15),
        curl: 0.6,
        pinch: 1,
        elbow: lap.vector([0.7, -0.75, 0]),
      },
      {
        ...round,
        wide: true,
        weight: between(
          C.grab - 0.5,
          C.grab - 0.04,
          C.stand + 0.05,
          C.stand + 0.5,
        ),
        curl:
          0.2 +
          0.48 *
            between(
              C.grab - 0.15,
              C.grab + 0.03,
              C.stand - 0.02,
              C.stand + 0.14,
            ),
        grasp: between(
          C.grab - 0.12,
          C.grab + 0.02,
          C.stand - 0.02,
          C.stand + 0.1,
        ),
        elbow: lap.vector([0.75, -0.65, -0.05]),
      },
      {
        ...photoHand,
        weight: between(
          C.photo - 0.5,
          C.photo - 0.03,
          C.laid + 0.05,
          C.laid + 0.5,
        ),
        curl: 0.45,
        pinch: between(C.photo - 0.12, C.photo + 0.03, C.laid, C.laid + 0.15),
        elbow: lap.vector([0.7, -0.75, -0.05]),
      },
      {
        ...gripped,
        weight: smoother(C.bar - 0.55, C.bar - 0.04, t),
        curl: mix(0.3, 1.15, smoother(C.bar - 0.14, C.bar + 0.03, t)),
        grasp: smoother(C.bar - 0.12, C.bar + 0.02, t),
        elbow: lerp(
          [-0.7, -0.5, -0.5],
          frame.vector([0.75, -0.65, -0.1]),
          bar.lifted,
        ),
      },
    ],
  };

  const shown =
    smoother(C.label, C.label + 0.3, t) *
    (1 - smoother(C.turned - 0.1, C.turned + 0.15, t));
  const pages = pagesAt(t);
  return {
    pose: body.pose,
    standing: { yaw: body.yaw },
    camera,
    lids,
    inner: false,
    blur:
      0.7 * (1 - smoother(0.4, 1.6, t)) + 0.35 * pulse(t, C.hide, 0.05, 0.3),
    acute: 0.75 + 0.25 * smoother(72, 74, t),
    surge: 0.35 * pulse(t, C.scrape + 0.25, 0.3, 1.0),
    hands,
    page: "variant",
    countdown: 0,
    system: shown,
    pulse: 0.7 * pulse(t, C.label + 0.06, 0.08, 0.5),
    panel: { at: labelAt(path), size: 0.19 },
    anchor: { yaw: camera.yaw, pitch: camera.pitch },
    ...pages,
    pane: { at: paneAt(t), facing: PANE },
    fear,
    snack,
    bottle,
    photo,
    bar: { at: bar.at, dir: bar.dir, across: gripped.across, held: bar.lifted },
    torch: torchAt(t),
    doors: {
      bolt: 1.57,
      chest: null,
      curtain: GAP,
      parted: partedAt(t),
      stir: stirAt(t),
    },
    drifters: driftersAt.map((at) => at(t)),
    variant: variantAt(t),
  };
}
/** What Identification says, in the air between the two of them. */
function labelAt([x, y, z]) {
  const aim = [variantHead[0], variantHead[1] + 1.1, variantHead[2] + 0.35];
  const way = unit(aim.map((v, i) => v - [x, y, z][i]));
  return [x, y, z].map((v, i) => v + 0.5 * way[i]);
}
/** Even at rest his eyes jump from one detail to the next. */
function dart(seed, t) {
  const at = (u) => 0.005 * noise(Math.floor(u * 1.7) * 1.7 + 0.5, seed);
  const u = t * 1.7;
  const k = Math.floor(u);
  return mix(at((k - 0.5) / 1.7), at(t), smooth(0, 0.14, u - k));
}
export { onTable };
export const captionAt = (t) => timeWords(CAPTIONS, t);
