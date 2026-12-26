// The rules of the conversation. They are the same for every lesson, so there
// is nothing about any topic in here.
//
// Chiku stays on one idea until it is settled: ticked, or left open with a "?".
// What he does next depends only on the student's reply.
//
// The student explains first. If one hint isn't enough, Chiku explains the whole
// topic, once. From then on he only asks about what he has explained, and gives
// each question two tries. He never drops one without telling them the answer.
import type { Mark, Memory } from "./memory.ts";

/** How the latest reply answers what he asked. */
export type Reply = "clear" | "partly" | "wrong" | "stuck" | "offTopic";

export type Step =
  | "next" // the idea is clear, so go to the next one
  | "ask" // they explained another idea instead, so ask about this one
  | "hint" // not there yet: one direct hint
  | "explain" // still not there: explain the whole topic, then start asking about it
  | "again" // not there after that: go back to that part, and ask in an easier way
  | "leave" // not even then: tell them the answer, and leave the idea open
  | "steer"; // off topic: giggle, and ask again

export function nextStep(mark: Mark, reply: Reply, explained: boolean, somethingElseIsClear = false): Step {
  if (mark.status === "clear") return "next";
  if (somethingElseIsClear) return "ask";
  if (reply === "offTopic") return "steer";
  if (!explained) return mark.hinted ? "explain" : "hint";
  return mark.again ? "leave" : "again";
}

export const MAX_OFF_TOPIC = 3; // in a row
export const MAX_LEFT_IN_ROW = 2;

/** The next idea that isn't settled yet, in lesson order. */
export const nextIdea = (memory: Memory) => memory.marks.find((m) => m.status !== "clear" && !m.left) ?? null;

/** The idea to offer again at the end. */
export const openIdea = (memory: Memory) => memory.marks.find((m) => m.status !== "clear") ?? null;
