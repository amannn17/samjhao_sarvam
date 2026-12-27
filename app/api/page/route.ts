import { talkAbout, type Talk } from "@/lib/local";
import type { NoLesson } from "@/lib/pageLesson";
import { guideLesson } from "@/lib/pageProblem";
import { pageStep } from "@/lib/pageSteps";
import { seal } from "@/lib/pass";
import { PHOTO } from "@/lib/photoWords";
import { WORDS } from "@/lib/words";

export const maxDuration = 60;

/** "pass" is the lesson itself, locked. The browser sends it back with each answer. */
export type PhotoLesson = { talk: Talk; pass: string; problem?: string }; // the problem he picked from the page

/** A photo of a textbook page becomes a chat. The answers stay out of the browser's reach. */
export const POST = (req: Request) =>
  pageStep(req, (made, language): PhotoLesson | { none: NoLesson["problem"] } => {
    if ("problem" in made) {
      console.warn("No lesson from a photo:", made.problem);
      return { none: made.problem };
    }
    const lesson = "steps" in made ? guideLesson(made) : made.lesson;
    return { talk: talkAbout(lesson, PHOTO, WORDS[language]), pass: seal(lesson), problem: lesson.guide?.problem };
  });
