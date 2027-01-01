import { seeded } from "../characters/adam-parts.js";
import { publicAssetUrl } from "../assets/paths.js";
import { noise } from "../animations/curves.js";

/**
 * The sound studio every episode shares: rooms, recordings, places around Adam
 * and a few synthetic instruments. `front`: where knocks and chains are heard.
 */
export async function createMixer({
  duration,
  captions,
  samples,
  gazeAt,
  front,
  rate,
}) {
  const ctx = new OfflineAudioContext(2, duration * rate, rate);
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
  for (const { start, said } of captions) {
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
      samples.map(async (name) => {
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
  // `where`: [right-left, front-back] from Adam, fixed or a function of time.
  const placed = (where, output = master) => {
    const node = ctx.createPanner();
    node.panningModel = "HRTF";
    node.distanceModel = "linear";
    node.refDistance = 1;
    node.rolloffFactor = 0;
    const count = Math.round(duration * 20) + 1;
    const xs = new Float32Array(count);
    const zs = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // yaw < 0 looks right: a source further right than his gaze is at +x.
      const t = (i / (count - 1)) * duration;
      const [x, z] = typeof where === "function" ? where(t) : where;
      const angle = gazeAt(t).yaw - Math.atan2(x, z);
      xs[i] = Math.sin(angle);
      zs[i] = -Math.cos(angle);
    }
    node.positionX.setValueCurveAtTime(xs, 0, duration);
    node.positionZ.setValueCurveAtTime(zs, 0, duration);
    node.positionY.value = 0;
    node.connect(output);
    return node;
  };
  const door = placed(front);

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
  // Voices: vocal cords with jitter, breath noise, and moving vowels.
  // `under`: the octave below. A little of it is a beast, none of it a man.
  const cry = ({
    at,
    length,
    pitch,
    vowels,
    level,
    rough,
    under = rough,
    output,
  }) => {
    const cords = ctx.createGain();
    const steps = 40;
    for (const [detune, gain] of [
      [0, 1],
      [14, 0.5],
      [-1200, under],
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
  // Someone's whole weight against a hollow door, in a stairwell.
  const knock = (at, level, name = "coup-1") => {
    play(name, at, { level: 1.5 * level }, door, stairs);
    thump(at, 88, 41, 0.5, 1.1 * level, [door, stairs, master]);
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
        door,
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
          door,
          room,
        );
    }
  };
  // In through the nose, out through the mouth.
  const breathe = (at, length, force) => {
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
  };
  const finish = async () => {
    const result = await ctx.startRendering();
    // Leave a little headroom, whatever the peaks added up to.
    const sides = [result.getChannelData(0), result.getChannelData(1)];
    let peak = 0;
    for (const side of sides)
      for (const value of side) peak = Math.max(peak, Math.abs(value));
    for (const side of sides)
      for (let i = 0; i < side.length; i++) side[i] *= 0.84 / peak;
    return result;
  };
  return {
    ctx,
    random,
    master,
    glue,
    white,
    pink,
    reverb,
    bus,
    room,
    street,
    stairs,
    space,
    thought,
    envelope,
    filter,
    air,
    tone,
    chain,
    send,
    play,
    placed,
    rustle,
    creak,
    cry,
    click,
    thump,
    glass,
    appear,
    hum,
    knock,
    rattle,
    breathe,
    finish,
    door,
  };
}
