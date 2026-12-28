// What Chiku remembers during one chat. The browser holds it and sends it back
// with each answer, so nothing is stored on the server.
import type { Lesson } from "../lessons/types.ts";

// "answer" is the lesson's own text, which he reads out when they are stuck.
// Saying it back doesn't count.
export type Turn = { who: "chiku" | "student" | "answer"; text: string };
export type Status = "clear" | "notyet"; // explained, or not yet
export type Mark = {
  id: string;
  status: Status;
  quote: string; // the student's own words
  hinted: boolean; // he has given the hint
  asked: boolean; // only for a problem to solve: he has asked the smaller question
  again: boolean; // he has gone back to this part of his explanation
  left: boolean; // left open, with a "?" in his notebook
};
export type Memory = {
  turns: Turn[];
  marks: Mark[]; // one for each key fact, in lesson order
  now: string; // the fact he is on
  explained: boolean; // he has explained the whole topic
  question: string; // what he has just asked aloud. It stands beside the "?" in his notebook
  page: string[]; // facts in his notebook, in the order they appeared
  offTopic: number; // off-topic answers in a row
  guide?: true; // a problem to solve
  leftInRow: number; // facts left open in a row
};

const MAX_TURNS = 80;

/** The question in a line, without what comes before or after it. */
export function questionIn(text: string): string {
  const parts = text.split(/(?<=[?!.…।])\s+/);
  const at = parts.findLastIndex((p) => p.endsWith("?"));
  if (at < 0) return text;
  // "Baadal mein?" means nothing alone, so then the sentence before it comes along
  const short = parts[at].split(/\s+/).length < 3;
  return parts.slice(short ? Math.max(0, at - 1) : at, at + 1).join(" ");
}

export function newMemory(lesson: Lesson): Memory {
  return {
    turns: [{ who: "chiku", text: lesson.opening.show }],
    marks: lesson.ideas.map(({ id }) => ({
      id,
      status: "notyet",
      quote: "",
      hinted: false,
      asked: false,
      again: false,
      left: false,
    })),
    now: lesson.ideas[0].id,
    explained: false,
    question: questionIn(lesson.opening.show),
    page: [lesson.ideas[0].id],
    offTopic: 0,
    leftInRow: 0,
    ...(lesson.guide && { guide: true as const }),
  };
}

/** The browser sends this, so check its shape before using it. */
export function readMemory(value: unknown, lesson: Lesson): Memory {
  const fresh = newMemory(lesson);
  if (!value || typeof value !== "object") return fresh;
  const v = value as Partial<Record<keyof Memory, unknown>>;
  const list = (x: unknown): Record<string, unknown>[] =>
    Array.isArray(x) ? x.filter((i) => i && typeof i === "object") : [];
  const count = (x: unknown, max: number) => (Number.isInteger(x) && (x as number) > 0 ? Math.min(x as number, max) : 0);
  const known = (x: unknown): x is string => lesson.ideas.some((i) => i.id === x);

  const turns = list(v.turns)
    .filter((t) => ["chiku", "student", "answer"].includes(t.who as string) && typeof t.text === "string")
    .slice(-MAX_TURNS)
    .map((t) => ({ who: t.who, text: (t.text as string).slice(0, 1500) }) as Turn);
  const marks = list(v.marks);
  const now = known(v.now) ? v.now : fresh.now;
  const page = Array.isArray(v.page) ? [...new Set(v.page.filter(known))] : [];
  return {
    turns: turns.length ? turns : fresh.turns,
    marks: fresh.marks.map((blank) => {
      const m = marks.find((x) => x.id === blank.id);
      if (!m) return blank;
      const said = m.status === "clear" && typeof m.quote === "string" && m.quote.trim();
      return {
        id: blank.id,
        status: said ? "clear" : "notyet",
        quote: said ? said.slice(0, 300) : "",
        hinted: m.hinted === true,
        asked: m.asked === true,
        again: m.again === true,
        left: m.left === true,
      };
    }),
    now,
    explained: v.explained === true,
    question: typeof v.question === "string" ? v.question.slice(0, 300) : fresh.question,
    page: page.includes(now) ? page : [...page, now],
    offTopic: count(v.offTopic, 50),
    leftInRow: count(v.leftInRow, 50),
    ...(fresh.guide && { guide: true as const }),
  };
}

export const tooLong = (memory: Memory) => memory.turns.length >= MAX_TURNS - 5;

/** What "Pata nahi" gets the student now. */
export function helpLeft(memory: Memory): "hint" | "explain" | null {
  const mark = memory.marks.find((m) => m.id === memory.now);
  if (memory.guide) return mark?.again ? null : "hint";
  if (memory.explained) return null;
  return mark?.hinted ? "explain" : "hint";
}

/** Lower case, no punctuation, single spaces. Used only to compare words. */
export function plain(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}
