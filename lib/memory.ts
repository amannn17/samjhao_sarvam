// What Chiku remembers during one chat. The browser holds it and sends it back
// with each answer, so nothing is stored on the server.
import type { Idea, Lesson } from "../lessons/types.ts";

// "answer" is the lesson's own text, which he reads out when they are stuck.
// Saying it back doesn't count.
export type Turn = { who: "chiku" | "student" | "answer"; text: string };
export type Status = "clear" | "shaky" | "notyet";
export type Mark = { id: string; status: Status; quote: string; mistaken: boolean };
export type Memory = {
  turns: Turn[];
  marks: Mark[]; // one for each idea, in lesson order
  asked: string[]; // the ideas he has asked about, in order. "dig:" is a bonus question.
  now: string | null; // the idea his latest question was about
  helped: string[]; // each time he helped with an idea they were stuck on
  followUps: number;
  stuck: number; // how many times the student didn't know
  offTopic: number; // how many answers had nothing to do with the topic
};

export const MAX_FOLLOW_UPS = 4;
export const FREE_OFF_TOPIC = 3; // after this, off-topic answers use up follow-ups, so the chat still ends
export const MAX_ASKS = 2; // about one idea, so nobody gets trapped

export function newMemory(lesson: Lesson): Memory {
  return {
    turns: [{ who: "chiku", text: lesson.opening.show }],
    marks: lesson.ideas.map(({ id }) => ({ id, status: "notyet", quote: "", mistaken: false })),
    asked: [],
    now: null,
    helped: [],
    followUps: 0,
    stuck: 0,
    offTopic: 0,
  };
}

/** The browser sends this, so check its shape before using it. */
export function readMemory(value: unknown, lesson: Lesson): Memory {
  const fresh = newMemory(lesson);
  if (!value || typeof value !== "object") return fresh;
  const v = value as Partial<Record<keyof Memory, unknown>>;
  const ids = (x: unknown): string[] => (Array.isArray(x) ? x.filter((a) => typeof a === "string").slice(-40) : []);
  const list = (x: unknown): Record<string, unknown>[] =>
    Array.isArray(x) ? x.filter((i) => i && typeof i === "object") : [];
  const count = (x: unknown) => (Number.isInteger(x) && (x as number) > 0 ? Math.min(x as number, 50) : 0);

  const turns = list(v.turns)
    .filter((t) => (t.who === "chiku" || t.who === "student" || t.who === "answer") && typeof t.text === "string")
    .slice(-40)
    .map((t) => ({ who: t.who, text: (t.text as string).slice(0, 1500) }) as Turn);
  const marks = list(v.marks);
  return {
    turns: turns.length ? turns : fresh.turns,
    marks: fresh.marks.map((blank) => {
      const m = marks.find((x) => x.id === blank.id);
      if (!m || (m.status !== "clear" && m.status !== "shaky") || typeof m.quote !== "string") return blank;
      return { id: blank.id, status: m.status, quote: m.quote.slice(0, 300), mistaken: m.mistaken === true };
    }),
    asked: ids(v.asked),
    now: lesson.ideas.some((i) => i.id === v.now) ? (v.now as string) : null,
    helped: ids(v.helped),
    followUps: count(v.followUps),
    stuck: count(v.stuck),
    offTopic: count(v.offTopic),
  };
}

export const HINTS = 2; // for each idea, before he looks up the answer

/** Hints left for his latest question, or null if there are none to give. */
export function hintsLeft(memory: Memory | null): number | null {
  if (!memory?.now) return HINTS;
  if (memory.marks.find((m) => m.id === memory.now)?.status === "clear") return null;
  const left = HINTS - memory.helped.filter((id) => id === memory.now).length;
  return left < 0 ? null : left;
}

export type Plan = { idea: Idea; why: "mistaken" | "missing" | "shaky" | "dig" | "bridge" };

/** What Chiku should ask about next, or null if it is time to finish. */
export function planNext(memory: Memory, lesson: Lesson, justClear: string[] = []): Plan | null {
  const left = MAX_FOLLOW_UPS - memory.followUps;
  if (left <= 0) return null;
  const times = (id: string) => memory.asked.filter((a) => a === id).length;

  const open = lesson.ideas
    .map((idea, i) => ({ idea, mark: memory.marks[i], times: times(idea.id) }))
    .filter((x) => x.mark.status !== "clear" && x.times < MAX_ASKS);

  // Mistakes first.
  const mistaken = open.find((x) => x.mark.mistaken);
  if (mistaken) return { idea: mistaken.idea, why: "mistaken" };

  // If there is a question to spare, be curious about what they just explained.
  const dig = lesson.ideas.find((i) => i.dig && justClear.includes(i.id) && !times(`dig:${i.id}`));
  if (dig && left > open.length) return { idea: dig, why: "dig" };

  // Then what is missing, in lesson order, then what is shaky. Ideas he has
  // already asked about wait until the others have had a turn.
  const order = (x: (typeof open)[number]) => x.times * 2 + (x.mark.status === "shaky" ? 1 : 0);
  const next = open.sort((a, b) => order(a) - order(b))[0]; // sort keeps lesson order for ties
  return next ? { idea: next.idea, why: next.mark.status === "shaky" ? "shaky" : "missing" } : null;
}
