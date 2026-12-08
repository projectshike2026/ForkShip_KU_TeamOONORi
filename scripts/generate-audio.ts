/**
 * Generates compact, 100% original CC0 WAV sound effects and looping chiptune tracks
 * into `public/audio/` using pure PCM synthesis (zero external dependencies).
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'public/audio');
const SAMPLE_RATE = 22050;

function writeWav(filename: string, samples: Float32Array): void {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(path.join(OUT_DIR, filename), buffer);
}

function synth(durationSec: number, fn: (t: number, progress: number) => number): Float32Array {
  const count = Math.floor(SAMPLE_RATE * durationSec);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const t = i / SAMPLE_RATE;
    out[i] = fn(t, i / count);
  }
  return out;
}

const square = (phase: number) => (Math.sin(phase) >= 0 ? 1 : -1);
const triangle = (phase: number) => (2 / Math.PI) * Math.asin(Math.sin(phase));
const saw = (phase: number) => 2 * ((phase / (Math.PI * 2)) % 1) - 1;
const midiFreq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
const iHash = (n: number) => Math.sin(n * 12.9898) * 43758.5453;

fs.mkdirSync(OUT_DIR, { recursive: true });

writeWav(
  'jump.wav',
  synth(0.14, (t, p) => {
    const freq = 260 + p * 420;
    const env = Math.pow(1 - p, 1.4);
    return (square(2 * Math.PI * freq * t) * 0.45 + triangle(2 * Math.PI * freq * t) * 0.55) * env * 0.35;
  }),
);

writeWav(
  'doublejump.wav',
  synth(0.17, (t, p) => {
    const freq = p < 0.45 ? 520 + p * 350 : 720 + p * 480;
    const env = Math.pow(1 - p, 1.2);
    return triangle(2 * Math.PI * freq * t) * env * 0.4;
  }),
);

writeWav(
  'dash.wav',
  synth(0.16, (t, p) => {
    const noise = (Math.sin(iHash(t * SAMPLE_RATE)) * 0.5 + (Math.random() * 2 - 1) * 0.5) * 0.35;
    const sweep = saw(2 * Math.PI * (640 - p * 460) * t) * 0.3;
    const env = Math.pow(1 - p, 1.3);
    return (noise + sweep) * env * 0.42;
  }),
);

writeWav(
  'coin.wav',
  synth(0.2, (t, p) => {
    const freq = t < 0.065 ? 987.77 : 1318.51;
    const env = Math.pow(1 - p, 1.4);
    return (square(2 * Math.PI * freq * t) * 0.25 + triangle(2 * Math.PI * freq * t) * 0.75) * env * 0.36;
  }),
);

writeWav(
  'shard.wav',
  synth(0.32, (t, p) => {
    const notes = [659.25, 880, 1318.51];
    const idx = Math.min(2, Math.floor(t / 0.08));
    const freq = notes[idx];
    const env = Math.pow(1 - p, 1.1);
    return (Math.sin(2 * Math.PI * freq * t) * 0.7 + triangle(2 * Math.PI * freq * 2 * t) * 0.3) * env * 0.38;
  }),
);

writeWav(
  'stomp.wav',
  synth(0.16, (t, p) => {
    const freq = 220 * Math.pow(0.28, p);
    const punch = Math.sin(2 * Math.PI * freq * t) * Math.pow(1 - p, 1.6);
    const pop = square(2 * Math.PI * (380 + p * 260) * t) * Math.max(0, 1 - p * 3) * 0.25;
    return (punch * 0.8 + pop) * 0.5;
  }),
);

writeWav(
  'spring.wav',
  synth(0.26, (t, p) => {
    const mod = Math.sin(2 * Math.PI * 22 * t) * 65;
    const freq = 240 + p * 560 + mod;
    const env = Math.pow(1 - p, 1.15);
    return triangle(2 * Math.PI * freq * t) * env * 0.42;
  }),
);

writeWav(
  'hurt.wav',
  synth(0.24, (t, p) => {
    const freq = 280 - p * 190;
    const env = Math.pow(1 - p, 1.2);
    return (saw(2 * Math.PI * freq * t) * 0.55 + square(2 * Math.PI * (freq * 0.5) * t) * 0.45) * env * 0.38;
  }),
);

writeWav(
  'checkpoint.wav',
  synth(0.38, (t, p) => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const idx = Math.min(3, Math.floor(t / 0.075));
    const freq = notes[idx];
    const env = Math.pow(1 - p, 0.9);
    return (triangle(2 * Math.PI * freq * t) * 0.7 + Math.sin(2 * Math.PI * freq * t) * 0.3) * env * 0.36;
  }),
);

writeWav(
  'unlock.wav',
  synth(0.28, (t, p) => {
    const freq = t < 0.1 ? 587.33 : 880;
    const env = Math.pow(1 - p, 1.1);
    return (square(2 * Math.PI * freq * t) * 0.3 + Math.sin(2 * Math.PI * freq * 1.5 * t) * 0.5) * env * 0.35;
  }),
);

writeWav(
  'powerup.wav',
  synth(0.42, (t, p) => {
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51];
    const idx = Math.min(notes.length - 1, Math.floor(p * notes.length));
    const freq = notes[idx];
    const env = Math.pow(1 - p, 0.85);
    return (square(2 * Math.PI * freq * t) * 0.25 + triangle(2 * Math.PI * freq * t) * 0.75) * env * 0.36;
  }),
);

writeWav(
  'brick.wav',
  synth(0.14, (t, p) => {
    const noise = (Math.random() * 2 - 1) * 0.45;
    const thud = Math.sin(2 * Math.PI * (140 - p * 90) * t) * 0.65;
    return (noise + thud) * Math.pow(1 - p, 1.5) * 0.5;
  }),
);

writeWav(
  'fireball.wav',
  synth(0.12, (t, p) => {
    const freq = 620 - p * 380;
    return (triangle(2 * Math.PI * freq * t) * 0.6 + saw(2 * Math.PI * freq * 0.5 * t) * 0.4) * Math.pow(1 - p, 1.3) * 0.36;
  }),
);

writeWav(
  'pipe.wav',
  synth(0.32, (t, p) => {
    const freq = 380 - ((t * 14) % 1) * 140 - p * 120;
    return square(2 * Math.PI * freq * t) * Math.pow(1 - p, 1.1) * 0.3;
  }),
);

writeWav(
  'win.wav',
  synth(0.65, (t, p) => {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    const idx = Math.min(4, Math.floor(t / 0.1));
    const freq = notes[idx];
    const env = Math.pow(1 - p, 0.85);
    return (
      (triangle(2 * Math.PI * freq * t) * 0.65 +
        square(2 * Math.PI * freq * t) * 0.18 +
        Math.sin(2 * Math.PI * (freq * 0.5) * t) * 0.25) *
      env *
      0.38
    );
  }),
);

{
  const bpm = 120;
  const stepSec = 60 / bpm / 2;
  const lead = [
    72, 76, 79, 76, 84, 79, 76, 74,
    72, 74, 76, 79, 76, 74, 72, 67,
    69, 72, 76, 72, 81, 79, 76, 72,
    74, 79, 83, 79, 76, 74, 72, 0,
  ];
  const bass = [
    48, 0, 55, 0, 48, 0, 55, 0,
    45, 0, 52, 0, 45, 0, 52, 0,
    41, 0, 48, 0, 41, 0, 48, 0,
    43, 0, 50, 0, 43, 50, 55, 0,
  ];
  writeWav(
    'music.wav',
    synth(stepSec * lead.length, (t) => {
      const step = Math.floor(t / stepSec) % lead.length;
      const localT = t - Math.floor(t / stepSec) * stepSec;
      const noteEnv = Math.exp(-localT * 9);
      let sample = 0;

      const ln = lead[step];
      if (ln > 0) {
        const f = midiFreq(ln);
        sample += triangle(2 * Math.PI * f * t) * 0.22 * noteEnv;
        sample += Math.sin(2 * Math.PI * f * 2 * t) * 0.05 * noteEnv;
      }

      const bn = bass[step];
      if (bn > 0) {
        const bf = midiFreq(bn);
        sample += Math.sin(2 * Math.PI * bf * t) * 0.18 * Math.exp(-localT * 5);
      }
      return sample;
    }),
  );
}

{
  const stepSec = 60 / 140 / 2;
  const lead = [
    64, 67, 71, 64, 72, 71, 67, 66,
    64, 67, 71, 76, 74, 72, 71, 67,
    60, 64, 67, 72, 71, 67, 64, 62,
    62, 66, 69, 74, 71, 69, 67, 66,
  ];
  const bass = [
    40, 40, 47, 40, 40, 40, 47, 40,
    40, 40, 47, 40, 43, 43, 47, 43,
    36, 36, 43, 36, 36, 36, 43, 36,
    38, 38, 45, 38, 47, 47, 45, 43,
  ];
  writeWav(
    'boss.wav',
    synth(stepSec * lead.length, (t) => {
      const step = Math.floor(t / stepSec) % lead.length;
      const localT = t - Math.floor(t / stepSec) * stepSec;
      const env = Math.exp(-localT * 11);
      const lf = midiFreq(lead[step]);
      const bf = midiFreq(bass[step]);
      return square(2 * Math.PI * lf * t) * 0.14 * env + saw(2 * Math.PI * bf * t) * 0.12 * Math.exp(-localT * 7);
    }),
  );
}

console.log(`Generated audio files in ${OUT_DIR}`);
