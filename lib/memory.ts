// What Chiku remembers during one chat. The browser holds it and sends it back
// with each answer, so nothing is stored on the server.
import type { Lesson } from "../lessons/types.ts";

// "answer" is the lesson's own text, which he reads out when they are stuck.
// Saying it back doesn't count.
export type Turn = { who: "chiku" | "student" | "answer"; text: string };
export type Status = "clear" | "shaky" | "notyet";
export type Mark = {
  id: string;
  status: Status;
  quote: string; // the student's own words
  mistaken: boolean;
  asked: boolean; // he has asked about this idea
  nudged: boolean; // he has asked for the missing bit once
  help: number; // 0 none, 1 and 2 are hints, 3 is the answer
  left: boolean; // left open, with a "?" in his notebook
};
export type Memory = {
  turns: Turn[];
  marks: Mark[]; // one for each idea, in lesson order
  now: string; // the idea he is on
  page: string[]; // ideas in his notebook, in the order they appeared
  offTopic: number; // off-topic answers in a row
  leftInRow: number; // ideas left open in a row
};

export const HINTS = 2; // for each idea, before he looks up the answer
const MAX_TURNS = 80;

export function newMemory(lesson: Lesson): Memory {
  return {
    turns: [{ who: "chiku", text: lesson.opening.show }],
    marks: lesson.ideas.map(({ id }) => ({
      id,
      status: "notyet",
      quote: "",
      mistaken: false,
      asked: false,
      nudged: false,
      help: 0,
      left: false,
    })),
    now: lesson.ideas[0].id,
    page: [lesson.ideas[0].id],
    offTopic: 0,
    leftInRow: 0,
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
      const said = (m.status === "clear" || m.status === "shaky") && typeof m.quote === "string" && m.quote.trim();
      return {
        id: blank.id,
        status: said ? (m.status as Status) : "notyet",
        quote: said ? said.slice(0, 300) : "",
        mistaken: !!said && m.mistaken === true,
        asked: m.asked === true,
        nudged: m.nudged === true,
        help: count(m.help, HINTS + 1),
        left: m.left === true,
      };
    }),
    now,
    page: page.includes(now) ? page : [...page, now],
    offTopic: count(v.offTopic, 50),
    leftInRow: count(v.leftInRow, 50),
  };
}

export const tooLong = (memory: Memory) => memory.turns.length >= MAX_TURNS - 5;

/** Hints left for the idea he is on, or null once he has read out the answer. */
export function hintsLeft(memory: Memory | null): number | null {
  const help = memory?.marks.find((m) => m.id === memory.now)?.help ?? 0;
  return help > HINTS ? null : HINTS - help;
}
