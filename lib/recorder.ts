import { prepareLive } from "./live.ts";

// Records from the mic and hands back a small WAV file. Nothing is saved.

export const MAX_SECONDS = 25; // Sarvam accepts up to 30 seconds per request

// How long the student can be quiet before the mic stops itself.
// Raise this if people get cut off while they are still thinking.
export const SILENCE_MS = 2000;
// When the mic opens by itself, they get longer to start talking.
export const PATIENCE_MS = 7000;
const WARN_MS = 900; // the "about to send" cue shows for this long before that

export type Result =
  | { kind: "audio"; audio: Blob }
  | { kind: "silent" } // stopped by hand, but nothing was heard
  | { kind: "notStarted" }; // the student hasn't said anything yet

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
      source.connect(analyser);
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
  const timer = setTimeout(stop, MAX_SECONDS * 1000);
  recorder.onstop = async () => {
    clearTimeout(timer);
    release();
    if (ending === "cancel") return;
    if (ending === "notStarted") return onDone({ kind: "notStarted" });
    const original = new Blob(chunks, { type: recorder.mimeType });
    try {
      const { wav, peak } = await toWav(original);
      onDone(peak < 0.01 ? { kind: "silent" } : { kind: "audio", audio: wav });
    } catch {
      // Sarvam also reads the phone's own format, so send that instead.
      onDone(original.size ? { kind: "audio", audio: original } : { kind: "silent" });
    }
  };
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
 * Returns a function to call every 100 ms. It learns how noisy the room is, so
 * a fan isn't mistaken for a voice.
 */
export function watchForSilence(
  loudness: () => number,
  on: { onFading: (fading: boolean) => void; onQuiet: (spoke: boolean) => void },
  patience = SILENCE_MS, // how long to wait for the first word
  now: () => number = () => performance.now(),
) {
  const started = now();
  let lastVoice = started;
  let voiceChecks = 0;
  let room = 0.01; // background noise: drops at once, rises slowly
  let micWorks = false;
  let fading = false;
  let done = false;

  return () => {
    if (done) return;
    const t = now();
    const level = loudness();
    // Some phones report exact zero while the mic warms up. Never stop on that.
    if (level > 0) micWorks = true;
    if (!micWorks) {
      lastVoice = t;
      return;
    }
    if (t - started < 300) return; // skip the sound of the tap itself

    if (level > 0) room = Math.min(level, room * 1.02);
    if (level > Math.min(0.04, Math.max(0.012, room * 2.5))) {
      voiceChecks++;
      lastVoice = t;
    }
    const spoke = voiceChecks >= 3; // about a third of a second, so not a cough or a click
    const quiet = t - lastVoice;

    const shouldFade = spoke && quiet >= SILENCE_MS - WARN_MS;
    if (shouldFade !== fading) on.onFading((fading = shouldFade));
    if (quiet >= (spoke ? SILENCE_MS : patience)) {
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
