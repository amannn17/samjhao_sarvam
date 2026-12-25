// Plays Chiku's voice and picks a mouth shape to match how loud it is.
import type { Mouth } from "@/components/Chiku";

const SILENCE =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";

const STEP = 0.09; // seconds between mouth changes
const LOOP: Mouth[] = ["small", "open", "small", "round", "closed", "open"];

export class Player {
  private audio: HTMLAudioElement | null = null;
  private finish: ((played: boolean) => void) | null = null;

  /** Phones only allow sound after a tap, so call this inside every tap. */
  unlock() {
    this.audio ??= new Audio();
    this.audio.src = SILENCE;
    this.audio.play().catch(() => {});
  }

  /** Resolves true once the voice has finished, or false if it could not play. */
  async play(base64: string, onMouth: (m: Mouth) => void): Promise<boolean> {
    this.stop();
    const audio = (this.audio ??= new Audio());
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
    let shapes: Mouth[] | null = null;
    mouthShapes(bytes.buffer.slice(0)).then((s) => (shapes = s), () => {});

    const timer = setInterval(() => {
      const i = Math.floor(audio.currentTime / STEP);
      onMouth(shapes ? (shapes[i] ?? "closed") : LOOP[i % LOOP.length]);
    }, STEP * 1000);

    const played = await new Promise<boolean>((resolve) => {
      this.finish = resolve;
      audio.onended = () => resolve(true);
      audio.onerror = () => resolve(false);
      audio.src = url;
      audio.play().catch(() => resolve(false));
    });

    audio.onended = audio.onerror = null;
    this.finish = null;
    clearInterval(timer);
    onMouth("closed");
    URL.revokeObjectURL(url);
    return played;
  }

  stop() {
    this.audio?.pause();
    this.finish?.(false);
  }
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
