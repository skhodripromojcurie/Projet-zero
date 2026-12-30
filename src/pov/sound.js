import { CUES, DURATION } from "./timeline.js";
import { seeded } from "../characters/adam-parts.js";

// Whole soundtrack synthesised offline: no sample, no download, no licence.
export async function renderSoundtrack(rate = 44100) {
  const ctx = new OfflineAudioContext(2, DURATION * rate, rate);
  const master = ctx.createDynamicsCompressor();
  master.threshold.value = -14;
  master.ratio.value = 4;
  master.connect(ctx.destination);

  const random = seeded(77);
  const noiseBuffer = ctx.createBuffer(1, rate * 4, rate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;

  const envelope = (points) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(points[0][1], 0);
    for (const [at, value] of points)
      gain.gain.linearRampToValueAtTime(value, at);
    return gain;
  };
  const chain = (...nodes) => {
    nodes.reduce((a, b) => (a.connect(b), b));
    nodes.at(-1).connect(master);
  };
  const filter = (type, frequency, q = 0.7) => {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    return node;
  };
  const hiss = (at, stop) => {
    const node = ctx.createBufferSource();
    node.buffer = noiseBuffer;
    node.loop = true;
    node.start(at, (at * 0.37) % 3);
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

  // Room tone, and the mains hum that dies with the power cut.
  chain(
    hiss(0, DURATION),
    filter("lowpass", 240),
    envelope([
      [0, 0],
      [1.5, 0.1],
      [CUES.end, 0.12],
      [CUES.end + 0.05, 0],
    ]),
  );
  for (const [f, level] of [
    [100, 0.02],
    [200, 0.009],
  ])
    chain(
      tone("sine", f, 0, CUES.blackout),
      envelope([
        [0, 0],
        [1.5, level],
        [CUES.blackout - 0.02, level],
        [CUES.blackout, 0],
      ]),
    );

  // Breathing: in, out. Slow in bed, short after the scream.
  const breaths = [
    [0.5, 1.9],
    [2.8, 1.8],
    [5.62, 0.6],
    [6.45, 0.75],
    [7.4, 0.8],
    [8.4, 0.9],
    [9.5, 0.8],
    [10.45, 0.7],
    [11.4, 1],
    [12.7, 1.1],
  ];
  for (const [at, length] of breaths) {
    const strong = at > CUES.scream && at < 8 ? 0.2 : 0.1;
    const air = filter("bandpass", 1500, 0.9);
    air.frequency.setValueAtTime(1900, at);
    air.frequency.linearRampToValueAtTime(850, at + length);
    chain(
      hiss(at, at + length),
      air,
      envelope([
        [0, 0],
        [at, 0],
        [at + length * 0.3, strong * 0.7],
        [at + length * 0.46, strong * 0.08],
        [at + length * 0.62, strong],
        [at + length, 0],
      ]),
    );
  }

  // Heartbeat, faster and louder after the scream.
  for (let at = CUES.scream + 0.35; at < CUES.end - 0.2;) {
    const calm = Math.min(1, (at - CUES.scream) / 7);
    for (const [offset, level] of [
      [0, 0.42],
      [0.17, 0.26],
    ]) {
      const beat = tone("sine", 72, at + offset, at + offset + 0.2);
      beat.frequency.exponentialRampToValueAtTime(38, at + offset + 0.16);
      chain(
        beat,
        envelope([
          [0, 0],
          [at + offset, 0],
          [at + offset + 0.012, level * (1 - 0.45 * calm)],
          [at + offset + 0.18, 0],
        ]),
      );
    }
    at += 0.55 + 0.3 * calm;
  }

  // The scream: a strained voice through vowel formants, muffled by the
  // window, with the echo of the street.
  const voice = ctx.createGain();
  const start = CUES.scream - 0.08;
  for (const detune of [0, 9]) {
    const cord = tone("sawtooth", 430, start, start + 1.8);
    cord.detune.value = detune;
    cord.frequency.linearRampToValueAtTime(860, start + 0.22);
    cord.frequency.linearRampToValueAtTime(790, start + 0.9);
    cord.frequency.exponentialRampToValueAtTime(360, start + 1.7);
    const wobble = tone("sine", 27, start, start + 1.8);
    const depth = ctx.createGain();
    depth.gain.value = 38;
    wobble.connect(depth).connect(cord.frequency);
    cord.connect(voice);
  }
  const mouth = ctx.createGain();
  for (const [f, q, level] of [
    [950, 7, 1],
    [1500, 9, 0.7],
    [2900, 10, 0.35],
  ]) {
    const formant = filter("bandpass", f, q);
    const amount = ctx.createGain();
    amount.gain.value = level;
    voice.connect(formant).connect(amount).connect(mouth);
  }
  const dry = envelope([
    [0, 0],
    [start, 0],
    [start + 0.1, 0.34],
    [start + 1.0, 0.24],
    [start + 1.7, 0],
  ]);
  const muffled = filter("lowpass", 1900);
  mouth.connect(muffled).connect(dry);
  dry.connect(master);
  const street = ctx.createBuffer(2, rate * 1.8, rate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = street.getChannelData(channel);
    for (let i = 0; i < samples.length; i++)
      samples[i] = (random() * 2 - 1) * (1 - i / samples.length) ** 3;
  }
  const echo = ctx.createConvolver();
  echo.buffer = street;
  const wet = ctx.createGain();
  wet.gain.value = 0.5;
  dry.connect(echo).connect(wet).connect(master);

  // Sheets as he sits up.
  chain(
    hiss(5.6, 6.9),
    filter("bandpass", 2600, 0.5),
    envelope([
      [0, 0],
      [5.6, 0],
      [5.85, 0.11],
      [6.3, 0.05],
      [6.5, 0.08],
      [6.9, 0],
    ]),
  );

  // Power cut: two relay clicks, then a falling thud.
  for (const at of [CUES.blackout - 0.42, CUES.blackout - 0.16, CUES.blackout])
    chain(
      hiss(at, at + 0.05),
      filter("highpass", 1800),
      envelope([
        [0, 0],
        [at, 0],
        [at + 0.002, 0.3],
        [at + 0.04, 0],
      ]),
    );
  const thud = tone("sine", 110, CUES.blackout, CUES.blackout + 1.2);
  thud.frequency.exponentialRampToValueAtTime(28, CUES.blackout + 0.9);
  chain(
    thud,
    envelope([
      [0, 0],
      [CUES.blackout, 0],
      [CUES.blackout + 0.02, 0.6],
      [CUES.blackout + 1.1, 0],
    ]),
  );

  // The System: three glass notes and a held shimmer until he touches it.
  for (const [i, f] of [1174.7, 1568, 2349.3].entries()) {
    const at = CUES.system + i * 0.09;
    chain(
      tone("sine", f, at, at + 1.6),
      envelope([
        [0, 0],
        [at, 0],
        [at + 0.01, 0.12],
        [at + 0.25, 0.04],
        [at + 1.5, 0],
      ]),
    );
  }
  for (const f of [392, 587.3, 589.5])
    chain(
      tone("triangle", f, CUES.system, CUES.end),
      envelope([
        [0, 0],
        [CUES.system, 0],
        [CUES.system + 1, 0.018],
        [CUES.touch, 0.035],
        [CUES.end - 0.02, 0.13],
        [CUES.end, 0],
      ]),
    );
  return ctx.startRendering();
}
