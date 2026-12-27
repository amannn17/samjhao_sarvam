// Every lesson in each language, by the name in its link: /water-cycle opens the water cycle.
import { DEFAULT_LANGUAGE, isLanguage, type Language } from "../lib/languages.ts";
import { fixedDepositEnglish, waterCycleEnglish } from "./english.ts";
import { fixedDeposit } from "./fixed-deposit.ts";
import type { Lesson } from "./types.ts";
import { waterCycle } from "./water-cycle.ts";

export const lessons: Record<Language, Record<string, Lesson>> = {
  "hi-IN": { "fixed-deposit": fixedDeposit, "water-cycle": waterCycle },
  "en-IN": { "fixed-deposit": fixedDepositEnglish, "water-cycle": waterCycleEnglish },
};
const FIRST = "fixed-deposit"; // if a request names none

const params = (req: Request) => new URL(req.url).searchParams;

export function languageOf(req: Request): Language {
  const language = params(req).get("lang");
  return isLanguage(language) ? language : DEFAULT_LANGUAGE;
}

/** The lesson that a request is about. */
export function lessonOf(req: Request): Lesson {
  const all = lessons[languageOf(req)];
  const name = params(req).get("lesson") ?? FIRST;
  return Object.hasOwn(all, name) ? all[name] : all[FIRST];
}

// Words to expect on the home screen, before there is a lesson
const HOME_WORDS = ["Hinglish", "Hindi", "English", "class", "Social Science", "Science", "Maths", "FD", "water cycle", "Chiku"];

/** What Saaras should expect to hear. */
export function listeningFor(req: Request): Pick<Lesson, "language" | "listenFor"> {
  if (params(req).get("lesson") === "home") return { language: languageOf(req), listenFor: HOME_WORDS };
  return lessonOf(req);
}
