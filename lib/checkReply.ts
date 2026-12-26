import type { Lesson, Line } from "../lessons/types.ts";
import { MAX_WORDS } from "./chiku.ts";
import type { Turn } from "./memory.ts";

export const ECHO = "You repeated what the student said. Leave that out, and only move the chat forward.";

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

// Little sounds and words that are fine at the start of any line.
const REACTIONS = new Set(
  "achha accha acha arre are haan han hmm hm wah wow oho hehe haha ruko sach sachi pakka theek ek do bas phir ab".split(" "),
);

/** The line without its opening reaction, if it has one. */
export function onlyQuestion(line: Line): Line | null {
  const split = (text: string) => text.split(/(?<=[?!.…।])\s+/);
  const [show, speak] = [split(line.show), split(line.speak)];
  if (show.length < 2 || show.length !== speak.length) return null;
  return { show: show.at(-1)!, speak: speak.at(-1)! };
}

/** Is he only saying the student's own words back to them? */
export function echoes(show: string, answer: string): boolean {
  const line = words(show);
  const said = ` ${words(answer).join(" ")} `;
  // Three of their words in a row, anywhere in the line.
  for (let i = 0; i + 3 <= line.length; i++) {
    const three = line.slice(i, i + 3);
    if (three.some((w) => !COMMON.has(w)) && said.includes(` ${three.join(" ")} `)) return true;
  }
  // Or an opening made mostly of their words, such as "Mummy wale paise!"
  const question = lastQuestion(show.toLowerCase());
  const opening = words(show.slice(0, show.length - question.length)).filter((w) => !COMMON.has(w) && !REACTIONS.has(w));
  const theirs = opening.filter((w) => said.includes(` ${w} `));
  return theirs.length > 0 && theirs.length >= opening.length / 2;
}

/** Return the rule that Chiku broke, or null if the line is fine to say. */
export function brokenRule(reply: Line, turns: Turn[], lesson: Lesson, askAgain = false): string | null {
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
  if (!askAgain && his.some((line) => sameQuestion(line, show))) return "You already asked that. Ask it in a new way.";

  if (turns.at(-1)?.who === "student" && echoes(reply.show, turns.at(-1)!.text)) return ECHO;

  for (const group of lesson.giveaways) {
    const saysIt = group.some((w) => mentions(reply.show, w) || mentions(reply.speak, w));
    if (saysIt && !group.some((w) => mentions(said, w)))
      return `Do not mention "${group[0]}". It gives the answer away.`;
  }
  return null;
}
