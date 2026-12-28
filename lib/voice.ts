import type { Line } from "../lessons/types.ts";
import type { Language } from "./languages.ts";
import { SarvamError, speak, speakLive } from "./sarvam.ts";

// Lines that never change are only voiced once per server, so they start at once.
const kept = new Map<string, Promise<Buffer | null>>();

const nameOf = (text: string, language: Language) => `${language} ${text}`;

const setupProblem = (e: unknown) => e instanceof SarvamError && (e.code === "no_key" || e.code === "bad_key");

/** A whole line, without keeping it. Null if it fails: the words still reach the student. */
export async function voiceOnce(text: string, language: Language): Promise<Buffer | null> {
  try {
    const audio = await speak(text, language);
    return audio ? Buffer.from(audio, "base64") : null;
  } catch (e) {
    // A missing or wrong key is a setup problem, so that one is shown.
    if (setupProblem(e)) throw e;
    console.error("Voice failed:", e instanceof Error ? e.message : "");
    return null;
  }
}

/** Voice a line that never changes, and keep it. */
export function keepVoice(text: string, language: Language): Promise<Buffer | null> {
  const name = nameOf(text, language);
  let audio = kept.get(name);
  if (!audio) {
    audio = voiceOnce(text, language);
    kept.set(name, audio);
    const forget = () => kept.delete(name); // try again next time
    audio.then((a) => a ?? forget(), forget);
  }
  return audio;
}

/** Chiku's voice, piece by piece, so that he can start before it is finished. */
export async function* voice({ speak: text }: Line, language: Language, keep: boolean): AsyncGenerator<Buffer> {
  const name = nameOf(text, language);
  const ready = kept.get(name);
  if (ready) {
    const audio = await ready;
    if (audio) yield audio;
    return;
  }
  const parts: Buffer[] = [];
  try {
    for await (const part of speakLive(text, language)) {
      parts.push(Buffer.from(part));
      yield parts.at(-1)!;
    }
    if (keep && parts.length) kept.set(name, Promise.resolve(Buffer.concat(parts)));
  } catch (e) {
    if (setupProblem(e)) throw e;
    console.error("Live voice failed:", e instanceof Error ? e.message : "");
    if (parts.length) return; // he has started talking, so don't start again
    const audio = await voiceOnce(text, language);
    if (audio) yield audio;
  }
}
