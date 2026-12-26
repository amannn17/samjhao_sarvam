// The rules of the conversation. They are the same for every lesson, so there
// is nothing about any topic in here.
//
// Chiku stays on one idea until it is settled: ticked, or left open with a "?".
// What he does next depends only on the student's reply. One idea never takes
// more than three answers: his question, one hint, then the answer and a check.
import type { Mark, Memory } from "./memory.ts";

/** How the latest reply answers what he asked. */
export type Reply = "clear" | "partly" | "wrong" | "stuck" | "offTopic";

export type Step =
  | "next" // the idea is clear, so go to the next one
  | "ask" // they explained another idea instead, so ask about this one
  | "hint" // not there yet: one direct hint
  | "answer" // still not there: explain the answer, and ask a question to check it
  | "leave" // not even then: leave it open, kindly
  | "steer"; // off topic: giggle, and ask again

export function nextStep(mark: Mark, reply: Reply, somethingElseIsClear = false): Step {
  if (mark.status === "clear") return "next";
  if (somethingElseIsClear) return "ask";
  if (reply === "offTopic") return "steer";
  return mark.help === 0 ? "hint" : mark.help === 1 ? "answer" : "leave";
}

export const MAX_OFF_TOPIC = 3; // in a row
export const MAX_LEFT_IN_ROW = 2;

/** The next idea that isn't settled yet, in lesson order. */
export const nextIdea = (memory: Memory) => memory.marks.find((m) => m.status !== "clear" && !m.left) ?? null;

/** The idea to offer again at the end. */
export const openIdea = (memory: Memory) => memory.marks.find((m) => m.status !== "clear") ?? null;
