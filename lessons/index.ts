// Every lesson, by the name in its link: /water-cycle opens the water cycle.
import { fixedDeposit } from "./fixed-deposit.ts";
import type { Lesson } from "./types.ts";
import { waterCycle } from "./water-cycle.ts";

export const lessons: Record<string, Lesson> = {
  "fixed-deposit": fixedDeposit,
  "water-cycle": waterCycle,
};
export const FIRST = "fixed-deposit"; // the one that opens without a name

/** The lesson that a request is about. */
export const lessonOf = (req: Request): Lesson =>
  lessons[new URL(req.url).searchParams.get("lesson") ?? FIRST] ?? lessons[FIRST];
