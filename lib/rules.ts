// The rules of the conversation. They are the same for every lesson, so there
// is nothing about any topic in here.
//
// A lesson is 3 to 5 key facts, and each one is either explained or not. When all
// of them are, the student understands the topic and the chat is over.
//
// For a missing fact, the student gets one hint. If that isn't enough, Chiku
// explains the whole topic, once. From then on he only asks about the facts that
// are still missing, and gives each question two tries. He never drops one without
// telling them the answer.
//
// A problem to solve ("guide") is different, because there is an answer to copy. He doesn't know
// it, so he never explains. For each step he has a hint and two smaller questions. After those he
// says to ask the teacher, and goes on.
import type { Memory } from "./memory.ts";

/** What kind of reply it is, apart from the facts it explains. */
export type Reply = "answer" | "stuck" | "offTopic";

export type Step =
  | "finish" // every fact is settled
  | "steer" // off topic: giggle, and ask again
  | "hint" // one direct hint for this fact
  | "explain" // the hint wasn't enough: explain the whole topic, then ask about this fact
  | "ask" // the topic has been explained: ask about this fact
  | "again" // go back to that part of the drawing, and ask in an easier way
  | "help" // a problem to solve: the next smaller question
  | "leave"; // not even then: tell them the answer, and leave the fact open

/** What Chiku does next, and which fact it is about. "understood": this reply explained a fact. */
export function nextStep(memory: Memory, reply: Reply, understood: boolean): { step: Step; id: string } {
  const { now, explained } = memory;
  const mark = memory.marks.find((m) => m.id === now)!;
  if (!understood) {
    if (reply === "offTopic") return { step: "steer", id: now };
    if (memory.guide) return { step: mark.again ? "leave" : "help", id: now };
    if (!explained) return { step: mark.hinted ? "explain" : "hint", id: now };
    return { step: mark.again ? "leave" : "again", id: now };
  }
  const next = nextFact(memory);
  if (!next) return { step: "finish", id: now };
  if (explained) return { step: "ask", id: next.id };
  // They are getting somewhere, so a fact without a hint yet comes first.
  const fresh = memory.marks.find((m) => m.status !== "clear" && !m.hinted);
  if (memory.guide) return { step: "help", id: (fresh ?? next).id };
  return fresh ? { step: "hint", id: fresh.id } : { step: "explain", id: next.id };
}

export const MAX_OFF_TOPIC = 3; // in a row
export const MAX_LEFT_IN_ROW = 2;

/** The fact to ask about: the one he is on, or else the next one that isn't settled yet. */
export const nextFact = (memory: Memory) => {
  const open = memory.marks.filter((m) => m.status !== "clear" && !m.left);
  return open.find((m) => m.id === memory.now) ?? open[0] ?? null;
};

/** The fact to offer again at the end. */
export const openFact = (memory: Memory) => memory.marks.find((m) => m.status !== "clear") ?? null;
