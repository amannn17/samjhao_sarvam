// Plays Chiku's voice and picks a mouth shape to match how loud it is.
import type { Mouth } from "@/components/Chiku";
import type { Sound } from "./sound";

const SILENCE =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";

const STEP = 0.09; // seconds between mouth changes
const LOOP: Mouth[] = ["small", "open", "small", "round", "closed", "open"];

class Player {
  private audio: HTMLAudioElement | null = null;
  private finish: ((played: boolean) => void) | null = null;

  /** Phones only allow sound after a tap, so call this inside every tap. */
  unlock() {
    this.audio ??= new Audio();
    this.audio.src = SILENCE;
    this.audio.play().catch(() => {});
  }

  /** Resolves true once the voice has finished, or false if it could not play. */
  async play(sound: Sound, onMouth: (m: Mouth) => void, onStart?: () => void): Promise<boolean> {
    this.stop();
    const audio = (this.audio ??= new Audio());
    let shapes: Mouth[] | null = null;
    sound
      .whole()
      .then((blob) => blob.arrayBuffer())
      .then(mouthShapes)
      .then((s) => (shapes = s), () => {});

    let moving = false;
    const timer = setInterval(() => {
      if (!moving) return;
      const i = Math.floor(audio.currentTime / STEP);
      onMouth(shapes ? (shapes[i] ?? "closed") : LOOP[i % LOOP.length]);
    }, STEP * 1000);

    const urls: string[] = [];
    const load = (source: Blob | MediaSource) => {
      // Only now, so that the end of an earlier sound doesn't count as this one's
      audio.onended = () => ended();
      audio.onplaying = () => {
        if (!moving) onStart?.();
        moving = true;
      };
      urls.push(URL.createObjectURL(source));
      audio.src = urls.at(-1)!;
    };
    let stopped = false;
    let ended = () => {};

    const played = await new Promise<boolean>((resolve) => {
      this.finish = (ok) => {
        stopped = true;
        resolve(ok);
      };
      const playWhole = async () => {
        const blob = await sound.whole();
        if (stopped) return;
        if (sound.empty) return resolve(false);
        audio.onerror = () => resolve(false);
        load(blob);
        audio.play().catch(() => resolve(false));
      };
      ended = () => resolve(true);

      // Chrome can start on the first piece. Other browsers wait for all of it.
      if (sound.over || !canStartEarly()) return void playWhole();
      let early = true;
      const giveUp = () => {
        if (!early || stopped) return;
        early = false;
        if (moving) resolve(true); // most of it was heard, so carry on
        else playWhole();
      };
      const source = new MediaSource();
      source.addEventListener("sourceopen", () => feed(source, sound, () => stopped).catch(giveUp), { once: true });
      audio.onerror = giveUp;
      load(source);
      audio.play().catch((e: Error) => (e.name === "NotAllowedError" ? resolve(false) : giveUp()));
    });

    audio.onended = audio.onerror = audio.onplaying = null;
    this.finish = null;
    clearInterval(timer);
    onMouth("closed");
    urls.forEach((url) => URL.revokeObjectURL(url));
    return played;
  }

  stop() {
    this.audio?.pause();
    this.finish?.(false);
  }
}

const canStartEarly = () => typeof MediaSource !== "undefined" && MediaSource.isTypeSupported("audio/mpeg");

/** Hand the browser each piece of the voice as it arrives. */
async function feed(source: MediaSource, sound: Sound, stopped: () => boolean) {
  const buffer = source.addSourceBuffer("audio/mpeg");
  for (let i = 0; ; i++) {
    const part = await sound.part(i);
    if (stopped()) return;
    if (!part) break;
    await new Promise<void>((done, fail) => {
      buffer.onupdateend = () => done();
      buffer.onerror = () => fail(new Error("sound"));
      buffer.appendBuffer(part as BufferSource);
    });
  }
  if (sound.empty) throw new Error("no sound");
  source.endOfStream();
}

async function mouthShapes(data: ArrayBuffer): Promise<Mouth[]> {
  const buffer = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(data);
  const samples = buffer.getChannelData(0);
  const size = Math.floor(buffer.sampleRate * STEP);
  const loud: number[] = [];
  for (let i = 0; i < samples.length; i += size) {
    let sum = 0;
    const end = Math.min(i + size, samples.length);
    for (let j = i; j < end; j++) sum += samples[j] ** 2;
    loud.push(Math.sqrt(sum / (end - i)));
  }
  const max = Math.max(...loud, 0.001);
  return loud.map((v, i) => {
    const r = v / max;
    if (r < 0.12) return "closed";
    if (r > 0.6) return "open";
    return i % 3 === 0 ? "round" : "small";
  });
}

/** One player for the whole visit. Phones let it play later because a tap has unlocked it. */
export const player = new Player();
