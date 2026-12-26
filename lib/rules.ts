// The rules of the conversation. They are the same for every lesson, so there
// is nothing about any topic in here.
//
// Chiku stays on one idea until it is settled: ticked, or left open with a "?".
// What he does next depends only on the student's reply.
import { HINTS, type Mark, type Memory } from "./memory.ts";

/** How the latest reply answers what he asked. */
export type Reply = "clear" | "partly" | "wrong" | "stuck" | "offTopic";

export type Step =
  | "next" // the idea is clear, so go to the next one
  | "ask" // they explained another idea instead, so ask about this one
  | "nudge" // partly there: ask about the missing bit, once
  | "hint" // wrong or stuck: hint 1, then hint 2
  | "answer" // still not there: read out the answer, and ask a question to check it
  | "leave" // not even then: leave it open, kindly
  | "steer"; // off topic: giggle, and ask again

export function nextStep(mark: Mark, reply: Reply, somethingElseIsClear = false): Step {
  if (mark.status === "clear") return "next";
  if (somethingElseIsClear) return "ask";
  if (reply === "offTopic") return "steer";
  if (reply === "partly" && !mark.nudged) return "nudge";
  if (mark.help < HINTS) return "hint";
  return mark.help === HINTS ? "answer" : "leave";
}

export const MAX_OFF_TOPIC = 3; // in a row
export const MAX_LEFT_IN_ROW = 2;

/** The next idea that isn't settled yet, in lesson order. */
export const nextIdea = (memory: Memory) => memory.marks.find((m) => m.status !== "clear" && !m.left) ?? null;

/** The idea to offer again at the end. */
export const openIdea = (memory: Memory) => memory.marks.find((m) => m.status !== "clear") ?? null;
