// Records from the mic and hands back a small WAV file. Nothing is saved.

export const MAX_SECONDS = 25; // Sarvam accepts up to 30 seconds per request

export type Recording = { stop: () => void; cancel: () => void; level: () => number };

export async function startRecording(
  onDone: (audio: Blob, silent: boolean) => void,
): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined")
    throw new DOMException("No microphone support", "NotSupportedError");

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
  });

  let meter: { ctx: AudioContext; analyser: AnalyserNode; data: Uint8Array<ArrayBuffer> } | null = null;
  try {
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(analyser);
    meter = { ctx, analyser, data: new Uint8Array(analyser.fftSize) };
  } catch {
    // The moving bars are only decoration, so recording carries on without them.
  }

  const release = () => {
    stream.getTracks().forEach((t) => t.stop());
    meter?.ctx.close().catch(() => {});
    meter = null;
  };

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream);
  } catch (e) {
    release();
    throw e;
  }

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  let cancelled = false;
  const timer = setTimeout(stop, MAX_SECONDS * 1000);
  recorder.onstop = async () => {
    clearTimeout(timer);
    release();
    if (cancelled) return;
    const original = new Blob(chunks, { type: recorder.mimeType });
    try {
      const { wav, peak } = await toWav(original);
      onDone(wav, peak < 0.01);
    } catch {
      // Sarvam also reads the phone's own format, so send that instead.
      onDone(original, original.size === 0);
    }
  };
  recorder.start();

  return {
    stop,
    cancel: () => {
      cancelled = true;
      stop();
    },
    level: () => {
      if (!meter) return 0;
      meter.analyser.getByteTimeDomainData(meter.data);
      let max = 0;
      for (const v of meter.data) max = Math.max(max, Math.abs(v - 128) / 128);
      return Math.min(1, max * 2.5);
    },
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
