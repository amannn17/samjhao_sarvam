// Small sounds for the notebook, made in the browser, so there is nothing to download.
// They are quiet, because Chiku may be talking. None of them plays while the mic is on.
import { audioContext } from "./recorder.ts";

/** How long the mic's note lasts. */
export const TING_MS = 200;

/** Soft noise, like something moving on paper. */
function paper(ctx: AudioContext, at: number, seconds: number, from: number, to: number, volume: number) {
  const noise = ctx.createBufferSource();
  noise.buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const samples = noise.buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const tone = ctx.createBiquadFilter();
  tone.type = "bandpass";
  tone.Q.value = 0.9;
  tone.frequency.setValueAtTime(from, at);
  tone.frequency.linearRampToValueAtTime(to, at + seconds);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + seconds * 0.35);
  gain.gain.linearRampToValueAtTime(0, at + seconds);
  noise.connect(tone).connect(gain).connect(ctx.destination);
  noise.start(at);
}

/** A round little pop. */
function pop(ctx: AudioContext, at: number, pitch: number, volume: number) {
  const tone = ctx.createOscillator();
  tone.frequency.setValueAtTime(pitch * 0.55, at);
  tone.frequency.exponentialRampToValueAtTime(pitch, at + 0.05);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
  tone.connect(gain).connect(ctx.destination);
  tone.start(at);
  tone.stop(at + 0.18);
}

/** Without a running meter there is no sound, and nothing else changes. */
function play(make: (ctx: AudioContext, now: number) => void) {
  const ctx = audioContext();
  if (ctx?.state !== "running") return;
  try {
    make(ctx, ctx.currentTime + 0.01);
  } catch {
    // Never let a small sound stop the lesson
  }
}

export const effects = {
  /** The pencil turns to ink in a few strokes, then one pop for each new tick, each a little higher. */
  ink: (ticks: number) =>
    play((ctx, now) => {
      for (let i = 0; i < 5; i++) paper(ctx, now + i * 0.135, 0.12, i % 2 ? 3800 : 2900, i % 2 ? 2900 : 3800, 0.18);
      for (let i = 0; i < ticks; i++) pop(ctx, now + 0.66 + i * 0.11, 620 * 1.19 ** i, 0.14);
    }),
  /** A highlighter sweeps over a school-book word, and its tick pops. */
  term: () =>
    play((ctx, now) => {
      paper(ctx, now, 0.42, 1500, 2600, 0.2);
      pop(ctx, now + 0.1, 880, 0.12);
    }),
  /** The mic is on: one soft, clear note. Over before the recording starts. */
  ting: () =>
    play((ctx, now) => {
      for (const [pitch, volume] of [[1320, 0.13], [2640, 0.04]]) {
        const tone = ctx.createOscillator();
        tone.frequency.value = pitch;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + TING_MS / 1000 - 0.02);
        tone.connect(gain).connect(ctx.destination);
        tone.start(now);
        tone.stop(now + TING_MS / 1000);
      }
    }),
  /** His hair is let go: it wobbles, lower and lower. */
  boing: () =>
    play((ctx, now) => {
      const tone = ctx.createOscillator();
      tone.type = "triangle";
      const gain = ctx.createGain();
      for (let i = 0; i < 7; i++) {
        tone.frequency.setValueAtTime(230 + 26 * i, now + i * 0.07);
        tone.frequency.exponentialRampToValueAtTime(420 - 24 * i, now + i * 0.07 + 0.06);
      }
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      tone.connect(gain).connect(ctx.destination);
      tone.start(now);
      tone.stop(now + 0.52);
    }),
  page: () => play((ctx, now) => paper(ctx, now + 0.05, 0.5, 900, 3200, 0.18)),
  sticker: () =>
    play((ctx, now) => {
      paper(ctx, now, 0.07, 700, 400, 0.3);
      pop(ctx, now + 0.05, 520, 0.16);
      pop(ctx, now + 0.17, 780, 0.12);
    }),
};
