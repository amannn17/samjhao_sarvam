// What this phone remembers, so that the next visit goes straight to the topics.
// There is no account, and our server stores none of it.
import { CLASSES, SUBJECTS, type Subject } from "../lessons/syllabus.ts";
import { isLanguage, type Language } from "./languages.ts";
import type { Screen } from "./local.ts";

export type Profile = { language?: Language; cls?: number; subject?: Subject };

const KEY = "samjhao";
const LEARNED = "samjhao-learned";
const SCREEN = "samjhao-screen-2"; // raise the number when Screen changes

export function readProfile(): Profile {
  try {
    const { language, cls, subject } = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      language: isLanguage(language) ? language : undefined,
      cls: CLASSES.includes(cls) ? cls : undefined,
      subject: SUBJECTS.includes(subject) ? subject : undefined,
    };
  } catch {
    return {}; // nothing saved, or saving is off
  }
}

export function saveProfile(profile: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // Private browsing: he just asks again next time
  }
}

/** The app in their language from last time, so that it opens in it at once. */
export function savedScreen(language: Language): Screen | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(SCREEN) ?? "null");
    return saved?.language === language ? saved.screen : undefined;
  } catch {
    return undefined;
  }
}

export function saveScreen(language: Language, screen: Screen) {
  try {
    localStorage.setItem(SCREEN, JSON.stringify({ language, screen }));
  } catch {
    // Then it is fetched again next time
  }
}

/** The lessons that Chiku understood completely, for the stickers in his notebook. Never what was said. */
export function readLearned(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(LEARNED) ?? "[]");
    return Array.isArray(saved) ? saved.filter((l) => typeof l === "string") : [];
  } catch {
    return [];
  }
}

export function saveLearned(lesson: string) {
  try {
    localStorage.setItem(LEARNED, JSON.stringify([...new Set([...readLearned(), lesson])]));
  } catch {
    // Then the sticker is only on the last page
  }
}
