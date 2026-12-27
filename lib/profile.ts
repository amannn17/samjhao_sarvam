// What this phone remembers, so that the next visit goes straight to the topics.
// There is no account, and our server stores none of it.
import { CLASSES, SUBJECTS, type Subject } from "../lessons/syllabus.ts";
import { isLanguage, type Language } from "./languages.ts";

export type Profile = { language?: Language; cls?: number; subject?: Subject };

const KEY = "samjhao";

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
