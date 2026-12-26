import { SarvamError, speak } from "./sarvam.ts";

// Lines that never change are only voiced once per server, so they start faster.
const kept = new Map<string, string>();

/**
 * Chiku's voice for a line, or null if it fails: the words still reach the student.
 * A missing or wrong key is a setup problem, so that one is shown.
 */
export async function voice(text: string, language: string, keep: boolean): Promise<string | null> {
  const ready = kept.get(text);
  if (ready) return ready;
  try {
    const audio = await speak(text, language);
    if (keep && audio) kept.set(text, audio);
    return audio;
  } catch (e) {
    if (e instanceof SarvamError && (e.code === "no_key" || e.code === "bad_key")) throw e;
    console.error("Voice failed:", e instanceof Error ? e.message : "");
    return null;
  }
}
