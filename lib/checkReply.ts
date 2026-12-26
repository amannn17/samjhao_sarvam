import type { Lesson, Line } from "../lessons/types.ts";
import { MAX_WORDS } from "./chiku.ts";
import type { Turn } from "./memory.ts";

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

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const lastQuestion = (text: string) => text.split(/(?<=[?!.…])\s+/).findLast((s) => s.endsWith("?")) ?? "";

// Small words that most questions share, so they don't show that two are the same.
const COMMON = new Set(
  "kya kyun kyu kaise kab hai hain ho hota hoti hote toh to par aur mein me ka ke ki ko se na bhi hi yeh woh main mujhe".split(" "),
);
function topic(line: string): Set<string> {
  const all = words(lastQuestion(line));
  const main = all.filter((w) => !COMMON.has(w));
  return new Set(main.length ? main : all);
}

/** Two questions count as the same if most of their main words match. */
function sameQuestion(a: string, b: string): boolean {
  const one = topic(a);
  const two = topic(b);
  if (!one.size || !two.size) return false;
  const shared = [...one].filter((w) => two.has(w)).length;
  return shared / Math.min(one.size, two.size) >= 0.75 && shared / Math.max(one.size, two.size) >= 0.6;
}

/** Whole words only, so "rate" is not found inside "karate". */
function mentions(text: string, phrase: string): boolean {
  return ` ${words(text).join(" ")} `.includes(` ${words(phrase).join(" ")} `);
}

/** Return the rule that Chiku broke, or null if the line is fine to say. */
export function brokenRule(reply: Line, turns: Turn[], lesson: Lesson): string | null {
  const show = reply.show.toLowerCase();
  const said = turns.filter((t) => t.who === "student").map((t) => t.text).join(" . ");
  const his = turns.filter((t) => t.who === "chiku").map((t) => t.text);

  if (!show || !reply.speak) return "The line was empty.";
  if (/[\u0900-\u097F]/.test(reply.show)) return '"show" must use English letters only.';
  if (!/[\u0900-\u097F]/.test(reply.speak)) return '"speak" must write Hindi words in Devanagari.';
  if (!show.endsWith("?")) return "The line must end with your question.";
  // A one-word echo such as "Roz?" before the real question is allowed.
  const questions = show.split(/(?<=[?!.])\s+/).filter((s) => s.endsWith("?") && s.split(/\s+/).length > 2);
  if (questions.length > 1) return "Ask only one question.";
  if (show.split(/\s+/).length > MAX_WORDS) return `Use fewer than ${MAX_WORDS} words.`;
  if (/\b(galat|wrong|incorrect)\b/.test(show)) return "Never say the student is wrong.";
  if (/^o+h{2,}/.test(show)) return 'Do not start with "Ohhh".';
  if (his.some((line) => sameQuestion(line, show))) return "You already asked that. Ask it in a new way.";

  for (const group of lesson.giveaways) {
    const saysIt = group.some((w) => mentions(reply.show, w) || mentions(reply.speak, w));
    if (saysIt && !group.some((w) => mentions(said, w)))
      return `Do not mention "${group[0]}". It gives the answer away.`;
  }
  return null;
}
