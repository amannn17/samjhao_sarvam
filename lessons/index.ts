// Every lesson that we wrote, by the name in its link: /water-cycle opens the water cycle.
import { DEFAULT_LANGUAGE, IN_ENGLISH, isLanguage, isWritten, type Language, type Written } from "../lib/languages.ts";
import { fixedDepositEnglish, fractionsEnglish, waterCycleEnglish } from "./english.ts";
import { fixedDeposit } from "./fixed-deposit.ts";
import { fractions } from "./fractions.ts";
import { PHOTO } from "../lib/photoWords.ts";
import type { Lesson } from "./types.ts";
import { waterCycle } from "./water-cycle.ts";

export const lessons: Record<Written, Record<string, Lesson>> = {
  "hi-IN": { "fixed-deposit": fixedDeposit, "water-cycle": waterCycle, fractions },
  "en-IN": { "fixed-deposit": fixedDepositEnglish, "water-cycle": waterCycleEnglish, fractions: fractionsEnglish },
};
const FIRST = "fixed-deposit"; // if a request names none

const params = (req: Request) => new URL(req.url).searchParams;

export function languageOf(req: Request): Language {
  const language = params(req).get("lang");
  return isLanguage(language) ? language : DEFAULT_LANGUAGE;
}

/** The name of the lesson that a request is about. */
export function lessonName(req: Request): string {
  const name = params(req).get("lesson") ?? FIRST;
  return Object.hasOwn(lessons["en-IN"], name) ? name : FIRST;
}

const LANGUAGE_NAMES = ["English", ...Object.values(IN_ENGLISH)];
// Words to expect on the home screen, before there is a lesson
const HOME_WORDS = ["Hinglish", "Hindi", ...LANGUAGE_NAMES, "class", "Social Science", "Science", "Maths", "FD", "water cycle", "fractions", "Chiku"];

/** What Saaras should expect to hear. */
export function listeningFor(req: Request): Pick<Lesson, "language" | "listenFor"> {
  const language = languageOf(req);
  if (params(req).get("lesson") === "home") return { language, listenFor: HOME_WORDS };
  // The topic is the only thing we know here about a lesson from a photo. It is just a hint for the ear
  if (params(req).get("lesson") === PHOTO) return { language, listenFor: ["Chiku", (params(req).get("topic") ?? "").slice(0, 40)].filter(Boolean) };
  return { language, listenFor: lessons[isWritten(language) ? language : "en-IN"][lessonName(req)].listenFor };
}
