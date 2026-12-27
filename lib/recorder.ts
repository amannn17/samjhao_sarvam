import { effects, TING_MS } from "./effects.ts";
import { prepareLive } from "./live.ts";

// Records from the mic and hands back a small WAV file. Nothing is saved.

export const MAX_SECONDS = 25; // Sarvam accepts up to 30 seconds per request

// How long the student can be quiet before the mic stops itself.
// Raise this if people get cut off while they are still thinking.
export const SILENCE_MS = 2000;
// When the mic opens by itself, they get longer to start talking.
export const PATIENCE_MS = 7000;
// In a loud room the mic can miss a quiet voice, so it stays open longer and they can tap.
const NOISY_PATIENCE_MS = 15000;
const NOISY = 0.03; // a room this loud, from 0 to 1, can drown out a voice
const WARN_MS = 900; // the "about to send" cue shows for this long before that

export type Result =
  | { kind: "audio"; audio: Blob }
  | { kind: "silent" } // stopped by hand, but nothing was heard
  | { kind: "notStarted"; noisy: boolean }; // the student hasn't said anything yet, or the room drowned it out

export type Recording = { stop: () => void; cancel: () => void; level: () => number };

// The browser's name for each mic problem, matched to advice in lib/words.ts that fixes it.
const MIC_ERRORS: Record<string, string> = {
  NotAllowedError: "mic_blocked",
  SecurityError: "mic_blocked",
  NotFoundError: "mic_missing",
  OverconstrainedError: "mic_missing",
  NotSupportedError: "mic_unsupported",
};
export const micProblem = (e: unknown) => MIC_ERRORS[(e as Error).name] ?? "mic_busy";

// One audio meter for the whole visit. iPhones only start it inside a tap, and
// later the mic opens without one, so it is kept and used again.
let ctx: AudioContext | null = null;

/** For the small sounds in lib/effects.ts. */
export const audioContext = () => ctx;

/** Call this inside every tap. */
export function wakeMeter() {
  try {
    ctx ??= new AudioContext();
    ctx.resume().catch(() => {});
    prepareLive(ctx);
  } catch {
    // Without it there are no moving bars or automatic stop. Tapping still works.
  }
}

export async function startRecording(
  onDone: (result: Result) => void,
  // While it fades, "soFar" gives the recording up to now, so that it can already be sent.
  onFading: (fading: boolean, soFar: () => Promise<Blob | null>) => void,
  patience = SILENCE_MS,
  onSound?: (ctx: AudioContext, source: AudioNode) => void, // for the live words
  onNoisy?: () => void, // the room is loud, and no voice stands out yet
): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined")
    throw new DOMException("No microphone support", "NotSupportedError");

  wakeMeter(); // before asking for the mic, while the tap still counts
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
  });

  let source: MediaStreamAudioSourceNode | null = null;
  let analyser: AnalyserNode | null = null;
  let watcher: ReturnType<typeof setInterval> | undefined;
  const release = () => {
    clearInterval(watcher);
    stream.getTracks().forEach((t) => t.stop());
    source?.disconnect();
    source = analyser = null;
  };

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream);
  } catch (e) {
    release();
    throw e;
  }

  try {
    if (ctx) {
      source = ctx.createMediaStreamSource(stream);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      // Only measure where speech is. Fans and traffic are mostly lower, and hiss is higher.
      // The recording itself is not changed.
      const low = new BiquadFilterNode(ctx, { type: "highpass", frequency: 180 });
      const high = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 3400 });
      source.connect(low).connect(high).connect(analyser);
    }
  } catch {
    analyser = null; // no automatic stop, but tapping still works
  }
  const samples = new Float32Array(2048);
  /** Average loudness right now, from 0 to 1. */
  const loudness = () => {
    if (!analyser) return 0;
    analyser.getFloatTimeDomainData(samples);
    let sum = 0;
    for (const s of samples) sum += s * s;
    return Math.sqrt(sum / samples.length);
  };

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };

  /** Only for WebM: an unfinished iPhone recording can't always be read. */
  const soFar = async () => {
    if (recorder.state !== "recording" || !recorder.mimeType.includes("webm")) return null;
    await new Promise((ready) => {
      recorder.addEventListener("dataavailable", ready, { once: true });
      recorder.requestData();
    });
    return (await toWav(new Blob(chunks, { type: recorder.mimeType }))).wav;
  };

  let ending: "send" | "cancel" | "notStarted" = "send";
  let noisy = false;
  const timer = setTimeout(stop, MAX_SECONDS * 1000);
  recorder.onstop = async () => {
    clearTimeout(timer);
    release();
    if (ending === "cancel") return;
    if (ending === "notStarted") return onDone({ kind: "notStarted", noisy });
    const original = new Blob(chunks, { type: recorder.mimeType });
    try {
      const { wav, peak } = await toWav(original);
      onDone(peak < 0.01 ? { kind: "silent" } : { kind: "audio", audio: wav });
    } catch {
      // Sarvam also reads the phone's own format, so send that instead.
      onDone(original.size ? { kind: "audio", audio: original } : { kind: "silent" });
    }
  };
  // Only now is it sure that the mic works. The note tells them, and the recording starts right after it
  if (ctx?.state === "running") {
    effects.ting();
    await new Promise((done) => setTimeout(done, TING_MS));
  }
  recorder.start();
  if (ctx?.state === "running" && source) onSound?.(ctx, source);

  watcher = setInterval(
    watchForSilence(
      loudness,
      {
        onFading: (fading) => onFading(fading, soFar),
        onQuiet: (spoke) => {
          if (!spoke) ending = "notStarted";
          stop();
        },
        onNoisy: () => {
          noisy = true;
          onNoisy?.();
        },
      },
      patience,
    ),
    100,
  );

  return {
    stop,
    cancel: () => {
      ending = "cancel";
      stop();
    },
    level: () => Math.min(1, loudness() * 6),
  };
}

/**
 * Returns a function to call every 100 ms. It compares each moment with the quietest ones
 * before and after it: a room makes a steady sound, but a voice rises and falls. So a voice has to stand
 * out from the room, however loud the room is.
 */
export function watchForSilence(
  loudness: () => number,
  on: { onFading: (fading: boolean) => void; onQuiet: (spoke: boolean) => void; onNoisy?: () => void },
  patience = SILENCE_MS, // how long to wait for the first word
  now: () => number = () => performance.now(),
) {
  const started = now();
  const heard: { t: number; level: number }[] = [];
  let micWorks = false;
  let ready = started; // when the mic began to work
  let noisy = false;
  let fading = false;
  let done = false;

  /** Nearly the quietest of some moments. */
  const calm = (from: number, to: number) => {
    const levels = heard.slice(Math.max(0, from), to).map((h) => h.level).sort((a, b) => a - b);
    return levels[Math.floor(levels.length / 10)];
  };
  /** How loud the room is at one moment. Looking both ways, a fan that has just started is still the room. */
  const roomAt = (i: number) => Math.max(calm(i - 30, i + 1), heard.length - i >= 8 ? calm(i, i + 15) : 0);
  const isVoice = (i: number) => heard[i].level > Math.max(0.012, roomAt(i) * 2.5);

  return () => {
    if (done) return;
    const t = now();
    const level = loudness();
    // Some phones report exact zero while the mic warms up. Never stop on that.
    if (level > 0) micWorks = true;
    if (!micWorks) {
      ready = t;
      return;
    }
    if (t - started < 300) return; // skip the sound of the tap itself
    heard.push({ t, level });

    // Look at every moment again, because what came after it shows whether it was only the room
    const voices = heard.filter((_, i) => isVoice(i));
    // About a third of a second of sound within one second, so not a cough or a click
    const spoke = voices.some((v, i) => i >= 2 && v.t - voices[i - 2].t <= 1000);
    const quiet = t - (voices.at(-1)?.t ?? ready);

    if (!spoke && !noisy && t - ready >= 2000 && roomAt(heard.length - 1) > NOISY) {
      noisy = true;
      on.onNoisy?.();
    }
    const shouldFade = spoke && quiet >= SILENCE_MS - WARN_MS;
    if (shouldFade !== fading) on.onFading((fading = shouldFade));
    if (quiet >= (spoke ? SILENCE_MS : noisy ? NOISY_PATIENCE_MS : patience)) {
      done = true;
      on.onQuiet(spoke);
    }
  };
}

async function toWav(blob: Blob): Promise<{ wav: Blob; peak: number }> {
  const rate = 16000;
  const decoded = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await blob.arrayBuffer());
  const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * rate)), rate);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  const samples = (await offline.startRendering()).getChannelData(0);

  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let peak = 0;
  samples.forEach((s, i) => {
    const v = Math.max(-1, Math.min(1, s));
    peak = Math.max(peak, Math.abs(v));
    view.setInt16(44 + i * 2, v * 0x7fff, true);
  });
  return { wav: new Blob([view], { type: "audio/wav" }), peak };
}
