// EXPERIMENT, only used by /page-test: everything about the lesson, for us to look at.
import { arrange, type Part } from "@/lib/layouts";
import type { NoLesson, PageLesson } from "@/lib/pageLesson";
import type { PageProblem } from "@/lib/pageProblem";
import { pageStep } from "@/lib/pageSteps";

export const maxDuration = 60;

export type Written105B = { made: PageLesson; drawing: Part[][] } | { solve: PageProblem } | { none: NoLesson };

export const POST = (req: Request) =>
  pageStep(req, (made): Written105B => ("problem" in made ? { none: made } : "steps" in made ? { solve: made } : { made, drawing: arrange(made.lesson) }));
