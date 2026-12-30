import { seeded } from "../characters/adam-parts.js";
import { publicAssetUrl } from "../assets/paths.js";
import { noise } from "../animations/curves.js";
import {
  CAPTIONS,
  CUES,
  DURATION,
  STRIDE,
  gazeAt,
  walkedAt,
  samplePov,
} from "./timeline.js";
import { LIMP } from "./passerby.js";

// Real recordings (all CC0, listed in THIRD_PARTY_NOTICES.md) for bodies, doors
// and voices; synthesis for the System, the drone and the weight of the thuds.
// Outside sounds are placed in space around Adam: they turn when he turns.
const SAMPLES = [
  "cri",
  "cri-lointain",
  "souffle",
  "coup-1",
  "coup-2",
  "pas-traine-1",
  "pas-traine-2",
  "pas",
  "course",
  "serrure",
  "poignee",
  "verrou",
  "chaine",
  "grincement",
  "draps",
  "draps-longs",
  "chien",
  "alarme",
  "rale",
  "soupir",
  "ville",
  "couloir",
  "coupure",
  ...CAPTIONS.map(({ voice }) => voice),
];
const WINDOW = [-1, 0.1];
const FRONT_DOOR = [0.05, 1];

export async function renderSoundtrack(rate = 44100) {
  const ctx = new OfflineAudioContext(2, DURATION * rate, rate);
  const random = seeded(77);

  // Master: gentle glue, then a ceiling. Everything stops dead at the cut.
  const master = ctx.createGain();
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -20;
  glue.ratio.value = 2.5;
  glue.attack.value = 0.012;
  const ceiling = ctx.createDynamicsCompressor();
  ceiling.threshold.value = -5;
  ceiling.ratio.value = 20;
  ceiling.attack.value = 0.001;
  ceiling.release.value = 0.08;
  // Soft saturation: gives thumps and heartbeats harmonics a phone can play.
  const warmth = ctx.createWaveShaper();
  warmth.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = (i / 2048 - 1) * 2;
    return Math.tanh(x + 0.18 * x * x) / 1.1;
  });
  warmth.oversample = "4x";
  const clean = ctx.createBiquadFilter();
  clean.type = "highpass";
  clean.frequency.value = 28;
  // Everything steps back a little while he thinks.
  const world = ctx.createGain();
  world.gain.setValueAtTime(1, 0);
  for (const { start, said } of CAPTIONS) {
    world.gain.setTargetAtTime(0.5, start - 0.12, 0.05);
    world.gain.setTargetAtTime(1, start + said, 0.12);
  }
  master
    .connect(world)
    .connect(glue)
    .connect(warmth)
    .connect(clean)
    .connect(ceiling)
    .connect(ctx.destination);

  const buffer = (seconds, fill, channels = 1) => {
    const result = ctx.createBuffer(channels, Math.ceil(seconds * rate), rate);
    for (let c = 0; c < channels; c++) fill(result.getChannelData(c), c);
    return result;
  };
  const white = buffer(5, (d) => {
    for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
  });
  // Pink-ish noise: closer to air and cloth than white noise.
  const pink = buffer(7, (d) => {
    let a = 0,
      b = 0,
      c = 0;
    for (let i = 0; i < d.length; i++) {
      const w = random() * 2 - 1;
      a = 0.997 * a + 0.03 * w;
      b = 0.96 * b + 0.09 * w;
      c = 0.6 * c + 0.25 * w;
      d[i] = (a + b + c) * 1.2;
    }
  });
  const reverb = (seconds, power, cutoff, delay = 0) => {
    const node = ctx.createConvolver();
    node.buffer = buffer(
      seconds,
      (d) => {
        let low = 0;
        const skip = delay * rate;
        for (let i = 0; i < d.length; i++) {
          if (i < skip) continue;
          low += cutoff * (random() * 2 - 1 - low);
          d[i] = low * (1 - i / d.length) ** power;
        }
      },
      2,
    );
    return node;
  };
  const bus = (impulse, level) => {
    const input = ctx.createGain();
    const wet = ctx.createGain();
    wet.gain.value = level;
    input.connect(impulse).connect(wet).connect(master);
    return input;
  };
  const room = bus(reverb(0.55, 4, 0.5), 0.5);
  const street = bus(reverb(2.8, 2.6, 0.22, 0.05), 0.5);
  const stairs = bus(reverb(3.2, 2.2, 0.3, 0.02), 0.9);
  const space = bus(reverb(4, 1.8, 0.6), 0.55);

  const thought = ctx.createGain();
  thought.gain.value = 0.16;
  thought.connect(reverb(1.6, 2.5, 0.5, 0.01)).connect(glue);
  const envelope = (points) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, 0);
    gain.gain.setValueAtTime(points[0][1], Math.max(0, points[0][0]));
    for (const [at, value] of points.slice(1))
      gain.gain.linearRampToValueAtTime(value, at);
    return gain;
  };
  const filter = (type, frequency, q = 0.7) => {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    return node;
  };
  const air = (source, at, stop, offset = (at * 0.37) % 3) => {
    const node = ctx.createBufferSource();
    node.buffer = source;
    node.loop = true;
    node.start(at, offset);
    node.stop(stop);
    return node;
  };
  const tone = (type, frequency, at, stop) => {
    const node = ctx.createOscillator();
    node.type = type;
    node.frequency.setValueAtTime(frequency, at);
    node.start(at);
    node.stop(stop);
    return node;
  };
  const chain = (...nodes) => nodes.reduce((a, b) => (a.connect(b), b));
  const send = (node, ...outputs) => outputs.forEach((o) => node.connect(o));

  const recorded = Object.fromEntries(
    await Promise.all(
      SAMPLES.map(async (name) => {
        const response = await fetch(publicAssetUrl(`assets/sons/${name}.mp3`));
        if (!response.ok) throw new Error(`Son introuvable : ${name}`);
        return [name, await ctx.decodeAudioData(await response.arrayBuffer())];
      }),
    ),
  );
  /** Play part of a recording; `points` shapes its level, seconds from `at`. */
  const play = (
    name,
    at,
    { level = 1, rate: speed = 1, offset = 0, length, points, tone: node },
    ...output
  ) => {
    const source = ctx.createBufferSource();
    source.buffer = recorded[name];
    source.playbackRate.value = speed;
    const span = length ?? recorded[name].duration / speed;
    if (span * speed > recorded[name].duration) source.loop = true;
    source.start(at, offset);
    source.stop(at + span);
    const gain = envelope(
      (
        points ?? [
          [0, 1],
          [span - 0.05, 1],
          [span, 0],
        ]
      ).map(([t, v]) => [at + t, v * level]),
    );
    if (node) chain(source, node, gain);
    else source.connect(gain);
    send(gain, ...output);
  };

  // A place in the world, heard from where he is looking.
  const placed = ([x, z]) => {
    const node = ctx.createPanner();
    node.panningModel = "HRTF";
    node.distanceModel = "linear";
    node.refDistance = 1;
    node.rolloffFactor = 0;
    const count = Math.round(DURATION * 20) + 1;
    const xs = new Float32Array(count);
    const zs = new Float32Array(count);
    const bearing = Math.atan2(x, z);
    for (let i = 0; i < count; i++) {
      // yaw < 0 looks right: a source further right than his gaze is at +x.
      const angle = gazeAt((i / (count - 1)) * DURATION).yaw - bearing;
      xs[i] = Math.sin(angle);
      zs[i] = -Math.cos(angle);
    }
    node.positionX.setValueCurveAtTime(xs, 0, DURATION);
    node.positionZ.setValueCurveAtTime(zs, 0, DURATION);
    node.positionY.value = 0;
    node.connect(master);
    return node;
  };
  // The window muffles the street; it opens up when he leans on the glass.
  const pane = filter("lowpass", 1500, 0.5);
  pane.frequency.setValueAtTime(1500, 0);
  pane.frequency.setValueAtTime(1500, 29);
  pane.frequency.linearRampToValueAtTime(3400, 33);
  pane.frequency.setValueAtTime(3400, 49.3);
  pane.frequency.linearRampToValueAtTime(1200, 50.3);
  pane.frequency.linearRampToValueAtTime(500, 66);
  const outdoors = placed(WINDOW);
  pane.connect(outdoors);
  const outside = ctx.createGain();
  outside.connect(pane);
  outside.connect(street);
  const landing = placed(FRONT_DOOR);

  /* ---- Rooms --------------------------------------------------------- */
  // The city at rest, the wind on the pane, the corridor's hollow air.
  send(
    chain(
      air(pink, 0, DURATION),
      filter("lowpass", 170),
      envelope([
        [0, 0],
        [1.5, 0.05],
        [30, 0.045],
        [34, 0.075],
        [50, 0.045],
        [66, 0.03],
        [72, 0.016],
        [CUES.end, 0.014],
        [CUES.end + 0.03, 0],
      ]),
    ),
    master,
  );
  const wind = filter("bandpass", 420, 2.2);
  for (let t = 0; t <= DURATION; t += 0.5)
    wind.frequency.linearRampToValueAtTime(420 + 160 * noise(t * 0.4, 5), t);
  send(
    chain(
      air(pink, 0, CUES.end),
      wind,
      envelope([
        [0, 0],
        [4, 0.05],
        [30, 0.08],
        [34, 0.2],
        [49, 0.18],
        [52, 0.07],
        [CUES.end, 0.02],
      ]),
    ),
    outdoors,
  );
  play(
    "ville",
    0,
    {
      length: 58,
      points: [
        [0, 0],
        [2, 0.05],
        [30, 0.06],
        [34, 0.22],
        [49, 0.2],
        [51, 0.06],
        [58, 0],
      ],
    },
    outside,
  );
  play(
    "couloir",
    62.8,
    {
      length: CUES.end - 62.8,
      points: [
        [0, 0],
        [2, 0.05],
        [8.5, 0.05],
        [10, 0.022],
        [CUES.end - 62.8, 0.03],
      ],
    },
    master,
  );
  // Mains: a fridge and a transformer, gone with the power cut.
  for (const [f, level] of [
    [50, 0.05],
    [100, 0.035],
    [150, 0.012],
    [200, 0.012],
  ])
    send(
      chain(
        tone("sine", f, 0, CUES.blackout + 0.3),
        envelope([
          [0, 0],
          [1.5, level],
          [CUES.blackout - 0.42, level],
          [CUES.blackout - 0.36, level * 0.2],
          [CUES.blackout - 0.3, level],
          [CUES.blackout, level],
          [CUES.blackout + 0.25, 0],
        ]),
      ),
      master,
    );
  // No music: a low growl, barely there at the window, that climbs to the handle.
  // Two close notes, and one that never resolves.
  for (const [f, level] of [
    [41.2, 0.2],
    [41.9, 0.18],
    [61.9, 0.06],
    [87.8, 0.04],
  ])
    send(
      chain(
        tone("sawtooth", f, 24, CUES.end),
        filter("lowpass", 190, 1.2),
        envelope([
          [24, 0],
          [41, level * 0.12],
          [48.2, level * 0.5],
          [51, level * 0.18],
          [58.5, level * 0.26],
          [67.5, level * 0.42],
          [CUES.handle, level * 0.7],
          [CUES.end - 0.02, level * 1.8],
          [CUES.end, 0],
        ]),
      ),
      master,
      space,
    );

  /* ---- Adam ---------------------------------------------------------- */
  // Breath in through the nose, out through the mouth; [start, length, force].
  const breaths = [
    [0.5, 1.9, 0.5],
    [2.8, 1.9, 0.5],
    [11.6, 1.3, 0.8],
    [13.1, 1.3, 0.6],
    [14.6, 1.5, 0.6],
    [16.4, 1.7, 0.6],
    [18.4, 1.9, 0.55],
    [20.4, 1.3, 0.8],
    [22.2, 1.7, 0.7],
    [24.2, 1.2, 1],
    [25.6, 1.1, 0.9],
    [27, 1.4, 0.65],
    [28.7, 1.5, 0.6],
    [30.6, 1.7, 0.55],
    [32.6, 1.8, 0.55],
    [34.8, 1.7, 0.5],
    [37, 1.2, 0.8],
    [38.5, 1.4, 0.7],
    [40.3, 1.6, 0.55],
    [42.4, 1.7, 0.5],
    [44.5, 1.6, 0.5],
    [51.4, 1.1, 0.9],
    [52.9, 1.4, 0.7],
    [54.7, 1.6, 0.65],
    [56.7, 1.5, 0.6],
  ];
  for (const [at, length, force] of breaths) {
    const jitter = 1 + 0.1 * noise(at, 3);
    for (const [from, to, f0, f1, q, level] of [
      [0, 0.42, 1500, 2300, 1.6, 0.16],
      [0.5, 1, 1050, 620, 1.1, 0.26],
      [0.5, 1, 2500, 1700, 2, 0.09],
    ]) {
      const a = at + from * length;
      const b = at + to * length;
      const throat = filter("bandpass", f0 * jitter, q);
      throat.frequency.setValueAtTime(f0 * jitter, a);
      throat.frequency.linearRampToValueAtTime(f1 * jitter, b);
      send(
        chain(
          air(pink, a, b),
          throat,
          envelope([
            [a, 0],
            [a + 0.35 * (b - a), level * force * 1.5],
            [a + 0.6 * (b - a), level * force],
            [b, 0],
          ]),
        ),
        master,
        room,
      );
    }
  }
  // Frightened, it is a real man's breath; held when the feet stop outside.
  for (const [at, offset, length, level, slow] of [
    [5.62, 0.1, 5.6, 0.5, 0.92],
    [47.35, 2.2, 4.2, 0.45, 0.95],
    [58.72, 0.6, 5.4, 0.5, 0.95],
    [65.8, 3.4, 4.2, 0.55, 0.97],
    [71.1, 1.2, 0.75, 0.4, 0.9],
    [75.1, 4.2, 2.2, 0.4, 1.05],
  ])
    play(
      "souffle",
      at,
      {
        offset,
        length,
        rate: slow,
        level,
        points: [
          [0, 0],
          [0.06, 1],
          [length * 0.5, 0.75],
          [length, 0],
        ],
      },
      master,
      room,
    );
  // Cloth and mattress; bare feet on the parquet, one per stride.
  const rustle = (at, length, level, f = 2600) =>
    send(
      chain(
        air(white, at, at + length),
        filter("bandpass", f, 0.6),
        envelope([
          [at, 0],
          [at + length * 0.18, level],
          [at + length * 0.45, level * 0.35],
          [at + length * 0.65, level * 0.7],
          [at + length, 0],
        ]),
      ),
      master,
      room,
    );
  rustle(2.8, 0.8, 0.03);
  play("draps", 5.55, { level: 0.75 }, master, room);
  rustle(12.6, 0.8, 0.03);
  play("draps-longs", 24.1, { level: 0.42, length: 2.4 }, master, room);
  play("draps", 49.3, { level: 0.35, length: 0.6 }, master, room);
  play("draps", 58.8, { level: 0.3, length: 0.7 }, master, room);
  rustle(72.4, 1.2, 0.025);
  play("draps", 74.75, { level: 0.35, length: 0.6 }, master, room);
  const creak = (at, length, f0, f1, level, output = [master, room]) => {
    // Stick and slip: a rough pulse train through a wooden body.
    const saw = tone("sawtooth", f0, at, at + length);
    for (let i = 1; i <= 12; i++)
      saw.frequency.linearRampToValueAtTime(
        (f0 + ((f1 - f0) * i) / 12) * (1 + 0.16 * noise(i * 1.7, at)),
        at + (length * i) / 12,
      );
    const out = envelope([
      [at, 0],
      [at + length * 0.2, level],
      [at + length * 0.55, level * 0.45],
      [at + length * 0.8, level * 0.9],
      [at + length, 0],
    ]);
    for (const [f, q] of [
      [430, 7],
      [980, 9],
      [1900, 10],
    ])
      chain(saw, filter("bandpass", f, q), out);
    send(out, ...output);
  };
  creak(24.5, 0.5, 38, 62, 0.1);
  creak(25.7, 0.3, 70, 48, 0.08);
  for (let step = 0, t = 0; t < DURATION; t += 1 / 60) {
    if (Math.floor(walkedAt(t) / STRIDE) <= step) continue;
    step = Math.floor(walkedAt(t) / STRIDE);
    const soft = 0.75 + 0.25 * noise(step, 9);
    const heel = tone("triangle", 105, t, t + 0.16);
    heel.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    send(
      chain(
        heel,
        envelope([
          [t, 0],
          [t + 0.008, 0.2 * soft],
          [t + 0.15, 0],
        ]),
      ),
      master,
      room,
    );
    play(
      "pas",
      t - 0.02,
      { offset: 0.4 * (step % 6), length: 0.36, level: 0.5 * soft },
      master,
      room,
    );
    if (step % 4 === 2) creak(t + 0.05, 0.22, 60, 95, 0.05);
  }
  // Heart, driven by the same fear as the picture.
  for (let at = CUES.scream + 0.35; at < CUES.end - 0.15;) {
    const fear = heartAt(at);
    for (const [offset, level] of [
      [0, 1],
      [0.17 - 0.04 * fear, 0.6],
    ]) {
      const beat = tone("triangle", 74, at + offset, at + offset + 0.24);
      beat.frequency.exponentialRampToValueAtTime(34, at + offset + 0.18);
      send(
        chain(
          beat,
          envelope([
            [at + offset, 0],
            [at + offset + 0.014, level * (0.05 + 0.5 * fear)],
            [at + offset + 0.21, 0],
          ]),
        ),
        master,
      );
    }
    at += 0.95 - 0.42 * fear;
  }

  /* ---- The street ---------------------------------------------------- */
  // Voices: vocal cords with jitter, breath noise, and moving vowels.
  const cry = ({ at, length, pitch, vowels, level, rough, output }) => {
    const cords = ctx.createGain();
    const steps = 40;
    for (const [detune, gain] of [
      [0, 1],
      [14, 0.5],
      [-1200, rough],
    ]) {
      const cord = tone("sawtooth", pitch[0][1], at, at + length);
      cord.detune.value = detune;
      const curve = new Float32Array(steps + 1);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const k = pitch.findIndex(([p]) => p >= u) || 1;
        const [p0, v0] = pitch[k - 1];
        const [p1, v1] = pitch[k];
        const base = v0 + ((v1 - v0) * (u - p0)) / (p1 - p0);
        curve[i] =
          base * (1 + 0.035 * noise(i * 1.3, at) + 0.02 * Math.sin(i * 1.9));
      }
      cord.frequency.setValueCurveAtTime(curve, at, length);
      const amount = ctx.createGain();
      amount.gain.value = gain * 0.4;
      cord.connect(amount).connect(cords);
    }
    // A voice that breaks: fast, irregular amplitude.
    const broken = ctx.createGain();
    const rasp = new Float32Array(400);
    for (let i = 0; i < rasp.length; i++)
      rasp[i] = 1 - rough * 0.55 * (0.5 + 0.5 * noise(i * 0.9, at + 1));
    broken.gain.setValueCurveAtTime(rasp, at, length);
    const breathy = ctx.createGain();
    breathy.gain.value = 0.25 + 0.5 * rough;
    chain(air(white, at, at + length), breathy, cords);
    cords.connect(broken);
    const out = envelope([
      [at, 0],
      [at + 0.07 * length, level],
      [at + 0.55 * length, level * 0.75],
      [at + length, 0],
    ]);
    vowels.forEach(([from, to, q, gain]) => {
      const formant = filter("bandpass", from, q);
      formant.frequency.setValueAtTime(from, at);
      formant.frequency.linearRampToValueAtTime(to, at + length * 0.8);
      const amount = ctx.createGain();
      amount.gain.value = gain;
      chain(broken, formant, amount, out);
    });
    send(out, ...output);
  };
  // The very first sound: the scream that wakes him, close, through his sleep.
  play("cri", 0, { level: 1.9, offset: 0.12, length: 3.2 }, outside, space);
  // 06:42. A man, then not quite: the same voice falls an octave lower.
  play("cri", CUES.scream - 0.1, { level: 1.5, length: 3.4 }, outside);
  play(
    "cri",
    CUES.scream + 0.75,
    {
      rate: 0.52,
      offset: 0.35,
      length: 2.6,
      level: 1.1,
      points: [
        [0, 0],
        [0.7, 1],
        [1.6, 0.8],
        [2.6, 0],
      ],
    },
    outside,
  );
  play("cri-lointain", 26.9, { level: 0.16, rate: 1.08 }, outside);
  play(
    "soupir",
    CUES.stare + 0.2,
    { level: 1.1, rate: 0.8, length: 2.6 },
    outside,
  );
  // What the silhouette breathes out when it lifts its head.
  cry({
    at: CUES.stare + 0.35,
    length: 1.15,
    pitch: [
      [0, 74],
      [0.4, 98],
      [1, 58],
    ],
    vowels: [
      [380, 620, 5, 1.6],
      [900, 760, 6, 1.2],
      [2300, 2000, 7, 0.35],
    ],
    level: 0.3,
    rough: 1,
    output: [outside],
  });
  // A dog, a car alarm, a siren that gives up.
  play("chien", 3.3, { level: 0.14 }, outside);
  play("chien", 14.2, { level: 0.2, rate: 0.97 }, outside);
  play("chien", 28.4, { level: 0.24, rate: 1.03 }, outside);
  play(
    "alarme",
    17,
    {
      length: 23.2,
      points: [
        [0, 0],
        [3, 0.02],
        [14, 0.03],
        [17, 0.08],
        [22.8, 0.07],
        [23.2, 0],
      ],
    },
    outside,
  );
  const siren = tone("sawtooth", 435, 8.2, 24);
  for (let t = 8.2, high = false; t < 23; t += 0.62, high = !high)
    siren.frequency.setValueAtTime(high ? 580 : 435, t);
  siren.frequency.setValueAtTime(435, 23);
  siren.frequency.linearRampToValueAtTime(180, 24);
  send(
    chain(
      siren,
      filter("bandpass", 900, 0.8),
      envelope([
        [8.2, 0],
        [12, 0.05],
        [20, 0.075],
        [23, 0.06],
        [24, 0],
      ]),
    ),
    outside,
  );
  // Shoes on asphalt: running, then one foot that drags.
  const tap = (at, level, f = 1500) =>
    send(
      chain(
        air(white, at, at + 0.07),
        filter("bandpass", f, 1.2),
        envelope([
          [at, 0],
          [at + 0.004, level],
          [at + 0.06, 0],
        ]),
      ),
      outside,
    );
  play(
    "course",
    CUES.runner,
    {
      length: 4.4,
      level: 1.5,
      points: [
        [0, 0.15],
        [1.6, 1],
        [3, 0.7],
        [4.4, 0],
      ],
    },
    outside,
  );
  // One step and one scrape for each cycle of his walk; the last one dies out.
  [1.2, 1.3, 1.16, 1.06].forEach((rate, k) =>
    play(
      "pas-traine-2",
      CUES.walker + k * LIMP.period - 0.06,
      { level: [0.8, 0.9, 0.95, 0.7][k], rate, length: k < 3 ? 1.42 : 0.9 },
      outside,
    ),
  );
  // Hazard relay, just audible at the window.
  for (let k = Math.ceil(32 * 1.35); k / 1.35 < 50; k += 0.5)
    tap(k / 1.35, 0.07, 2600);

  /* ---- Mains, headlights -------------------------------------------- */
  const click = (at, level, output = [master, room]) =>
    send(
      chain(
        air(white, at, at + 0.04),
        filter("bandpass", 2600, 1.5),
        envelope([
          [at, 0],
          [at + 0.001, level],
          [at + 0.03, 0],
        ]),
      ),
      ...output,
    );
  const thump = (at, from, to, length, level, output = [master]) => {
    const body = tone("triangle", from, at, at + length);
    body.frequency.exponentialRampToValueAtTime(to, at + length * 0.7);
    send(
      chain(
        body,
        envelope([
          [at, 0],
          [at + 0.01, level],
          [at + length * 0.35, level * 0.45],
          [at + length, 0],
        ]),
      ),
      ...output,
    );
  };
  for (const at of [CUES.blackout - 0.42, CUES.blackout - 0.16, CUES.blackout])
    click(at, 0.5);
  thump(0.02, 70, 30, 1.2, 0.8, [master, space]);
  play("coupure", CUES.blackout, { level: 0.6 }, master, room);
  thump(CUES.blackout, 105, 27, 1.5, 0.9);
  click(CUES.dark, 0.3, [outside]);
  thump(CUES.dark, 70, 30, 1.1, 0.5);
  click(CUES.dark + 0.88, 0.3, [outside]);

  /* ---- The System ---------------------------------------------------- */
  // A rubbed glass: slow attack, partials slightly out of tune.
  const glass = (at, f, level, length) => {
    for (const [ratio, gain] of [
      [1, 1],
      [2.003, 0.35],
      [2.76, 0.22],
      [5.4, 0.08],
    ])
      send(
        chain(
          tone("sine", f * ratio, at, at + length),
          envelope([
            [at, 0],
            [at + 0.02, level * gain],
            [at + length * 0.3, level * gain * 0.35],
            [at + length, 0],
          ]),
        ),
        master,
        space,
      );
  };
  const appear = (at, notes, level) => {
    thump(at, 60, 38, 0.9, 0.35);
    notes.forEach((f, i) => glass(at + i * 0.1, f, level, 2.4));
  };
  appear(CUES.system, [587.3, 880, 1318.5], 0.11);
  appear(CUES.profile, [659.3, 987.8], 0.08);
  glass(CUES.touch, 1760, 0.09, 1.6);
  appear(CUES.quest, [440, 554.4, 830.6], 0.12);
  const hum = (from, to, level) => {
    for (const f of [146.8, 220.3, 293.2])
      send(
        chain(
          tone("sine", f, from, to),
          envelope([
            [from, 0],
            [from + 0.8, level],
            [to - 0.25, level],
            [to, 0],
          ]),
        ),
        master,
        space,
      );
  };
  hum(CUES.system, 24, 0.012);
  hum(CUES.quest, CUES.knock + 0.15, 0.016);
  // Eyes shut: the world goes, the System stays.
  hum(CUES.shut + 0.2, CUES.shut + 1.5, 0.045);
  // The countdown: one dry tick a second.
  for (let i = 1; i < 7; i++) {
    click(CUES.quest + 0.9 + i, 0.1, [master, space]);
    glass(CUES.quest + 0.9 + i, 2093, 0.012, 0.25);
  }

  /* ---- Doors --------------------------------------------------------- */
  // Someone's whole weight against a hollow door, in a stairwell.
  const knock = (at, level, name = "coup-1") => {
    play(name, at, { level: 1.5 * level }, landing, stairs);
    thump(at, 88, 41, 0.5, 1.1 * level, [landing, stairs, master]);
    for (const [f, q, gain] of [
      [130, 5, 2.2],
      [245, 8, 1.6],
      [410, 9, 0.9],
      [760, 8, 0.4],
    ])
      send(
        chain(
          air(white, at, at + 0.32),
          filter("bandpass", f, q),
          envelope([
            [at, 0],
            [at + 0.004, gain * level],
            [at + 0.06, gain * level * 0.4],
            [at + 0.3, 0],
          ]),
        ),
        landing,
        stairs,
      );
  };
  const rattle = (at, count, level) => {
    for (let i = 0; i < count; i++) {
      const t = at + 0.03 + i * 0.047 + 0.02 * random();
      const fade = 0.35 * level * (1 - i / count) ** 1.4;
      for (const f of [3150, 4720, 6900])
        send(
          chain(
            tone("sine", f * (1 + 0.08 * random()), t, t + 0.09),
            envelope([
              [t, 0],
              [t + 0.001, fade * 0.07],
              [t + 0.08, 0],
            ]),
          ),
          landing,
          room,
        );
    }
  };
  // From the bedroom the first one comes through two doors.
  knock(CUES.knock, 0.7);
  knock(CUES.knock2 - 0.02, 1, "coup-2");
  play("chaine", CUES.knock2 + 0.02, { level: 0.9 }, landing, room);
  rattle(CUES.knock2, 13, 1);
  // Bedroom door.
  play("verrou", 62.45, { level: 0.7 }, master, room);
  play("grincement", 62.95, { level: 0.55, length: 1.5 }, master, room);
  // The landing: a foot that drags, then stops on the other side.
  play("pas-traine-2", 67.1, { level: 0.55, rate: 0.94 }, landing, stairs);
  play(
    "pas-traine-1",
    68.75,
    { level: 0.9, rate: 0.92, length: 1.7 },
    landing,
    stairs,
  );
  // Its breath against the wood.
  play(
    "rale",
    70.7,
    {
      rate: 0.86,
      length: 6.7,
      level: 0.2,
      points: [
        [0, 0],
        [0.8, 0.7],
        [2.6, 0.5],
        [5, 0.9],
        [6.7, 1.5],
      ],
      tone: filter("lowpass", 1100),
    },
    landing,
    stairs,
  );
  // The handle: a dry spring, a stop, then all the way down.
  play("serrure", CUES.handle, { level: 0.9, rate: 0.7 }, landing, room);
  creak(CUES.handle + 0.3, 1.2, 24, 41, 0.12, [landing, room]);
  rattle(CUES.handle + 0.1, 5, 0.4);
  play("poignee", 76.35, { level: 1.4, rate: 0.85 }, landing, room);
  creak(76.4, 0.9, 38, 66, 0.16, [landing, room]);
  // His thoughts: close, dry, a trace of space so they are not spoken aloud.
  for (const { start, voice } of CAPTIONS)
    play(voice, start, { level: 1.25 }, glue, thought);
  /* ---- Black --------------------------------------------------------- */
  thump(CUES.end, 74, 24, 2.4, 1.2, [master, stairs]);
  knock(CUES.end + 0.02, 1.1, "coup-2");
  const result = await ctx.startRendering();
  // Leave a little headroom, whatever the peaks added up to.
  const sides = [result.getChannelData(0), result.getChannelData(1)];
  let peak = 0;
  for (const side of sides)
    for (const value of side) peak = Math.max(peak, Math.abs(value));
  for (const side of sides)
    for (let i = 0; i < side.length; i++) side[i] *= 0.84 / peak;
  return result;
}

/** 0 calm – 1 terror: the pace of his heart. */
function heartAt(t) {
  return Math.min(1, Math.max(0.05, samplePov(t).fear));
}
