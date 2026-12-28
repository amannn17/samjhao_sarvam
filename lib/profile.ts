// What this phone remembers, so that the next visit goes straight to the topics.
// There is no account, and our server stores none of it.
import { isLanguage, type Language } from "./languages.ts";
import type { Screen } from "./local.ts";
import { cleanName } from "./name.ts";

/** An empty name means that they didn't want to give one, so he doesn't ask again. */
export type Profile = { language?: Language; name?: string };

const KEY = "samjhao";
const LEARNED = "samjhao-learned";
const SCREEN = "samjhao-screen-4"; // raise the number when Screen changes

export function readProfile(): Profile {
  try {
    const { language, name } = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      language: isLanguage(language) ? language : undefined,
      name: typeof name === "string" ? cleanName(name) : undefined,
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

/** They have answered his questions, so he goes straight to the topics. */
export const isKnown = (p: Profile) => p.language !== undefined && p.name !== undefined;

/** Add ?home to the link to see the homepage again. Otherwise it is only for people he doesn't know. */
export const wantsHomepage = () => new URLSearchParams(location.search).has("home");

/** Runs before the page is first drawn, so that a returning student never sees the opening for a moment.
    The same tests as in isKnown and wantsHomepage. globals.css hides the opening while "back" is there. */
export const KNOWN_ALREADY = `try{var p=JSON.parse(localStorage.getItem("${KEY}")||"{}");if(p.language&&typeof p.name=="string"&&!new URLSearchParams(location.search).has("home"))document.documentElement.dataset.back=""}catch(e){}`;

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
