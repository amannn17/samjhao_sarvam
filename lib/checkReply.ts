import type { Lesson, Line } from "../lessons/types.ts";
import { MAX_WORDS } from "./chiku.ts";

export type ModelReply = Line & { safety: boolean };

/** Read the model's JSON, even if it wrapped it in extra text. */
export function parseReply(raw: string): ModelReply | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end < start) return null;
  try {
    const value = JSON.parse(raw.slice(start, end + 1));
    if (value?.safety === true) return { show: "", speak: "", safety: true };
    if (typeof value?.show !== "string" || typeof value?.speak !== "string") return null;
    return { show: value.show.trim(), speak: value.speak.trim(), safety: false };
  } catch {
    return null;
  }
}

/** Return the rule that Chiku broke, or null if the line is fine to say. */
export function brokenRule(reply: Line, studentSaid: string, lesson: Lesson): string | null {
  const show = reply.show.toLowerCase();
  const said = studentSaid.toLowerCase();

  if (!show || !reply.speak) return "The line was empty.";
  if (/[\u0900-\u097F]/.test(reply.show)) return '"show" must use English letters only.';
  if (!/[\u0900-\u097F]/.test(reply.speak)) return '"speak" must write Hindi words in Devanagari.';
  if (!show.endsWith("?")) return "The line must end with your question.";
  // A one-word echo such as "Roz?" before the real question is allowed.
  const questions = show.split(/(?<=[?!.])\s+/).filter((s) => s.endsWith("?") && s.split(/\s+/).length > 2);
  if (questions.length > 1) return "Ask only one question.";
  if (show.split(/\s+/).length > MAX_WORDS) return `Use fewer than ${MAX_WORDS} words.`;
  if (/\b(galat|wrong|incorrect)\b/.test(show)) return "Never say the student is wrong.";

  for (const group of lesson.giveaways) {
    const saysIt = group.some((w) => show.includes(w) || reply.speak.toLowerCase().includes(w));
    const studentSaidIt = group.some((w) => said.includes(w));
    if (saysIt && !studentSaidIt) return `Do not mention "${group[0]}". It gives the answer away.`;
  }
  return null;
}
