// The languages that Chiku speaks. We wrote Hinglish and English ourselves. In the others,
// Sarvam translates his English lines the first time they are needed: see lib/local.ts.
// To hide a language, take its line out of LANGUAGES.
export type Written = "hi-IN" | "en-IN"; // Sarvam's codes
export type Translated = "mr-IN" | "bn-IN" | "gu-IN" | "pa-IN" | "ta-IN" | "te-IN" | "kn-IN" | "ml-IN" | "od-IN";
export type Language = Written | Translated;

type Entry = {
  id: Language;
  name: string; // on its button
  onCover: string; // in Chiku's notebook
  html: string;
};

export const LANGUAGES: Entry[] = [
  { id: "hi-IN", name: "Hindi / Hinglish", onCover: "Hinglish", html: "hi-Latn" },
  { id: "en-IN", name: "English", onCover: "English", html: "en-IN" },
  { id: "mr-IN", name: "मराठी", onCover: "मराठी", html: "mr" },
  { id: "bn-IN", name: "বাংলা", onCover: "বাংলা", html: "bn" },
  { id: "gu-IN", name: "ગુજરાતી", onCover: "ગુજરાતી", html: "gu" },
  { id: "pa-IN", name: "ਪੰਜਾਬੀ", onCover: "ਪੰਜਾਬੀ", html: "pa" },
  { id: "ta-IN", name: "தமிழ்", onCover: "தமிழ்", html: "ta" },
  { id: "te-IN", name: "తెలుగు", onCover: "తెలుగు", html: "te" },
  { id: "kn-IN", name: "ಕನ್ನಡ", onCover: "ಕನ್ನಡ", html: "kn" },
  { id: "ml-IN", name: "മലയാളം", onCover: "മലയാളം", html: "ml" },
  { id: "od-IN", name: "ଓଡ଼ିଆ", onCover: "ଓଡ଼ିଆ", html: "or" },
];

/** In English, for the models. */
export const IN_ENGLISH: Record<Translated, string> = {
  "mr-IN": "Marathi",
  "bn-IN": "Bengali",
  "gu-IN": "Gujarati",
  "pa-IN": "Punjabi",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "od-IN": "Odia",
};

export const DEFAULT_LANGUAGE: Language = "hi-IN";

export const isLanguage = (x: unknown): x is Language => LANGUAGES.some((l) => l.id === x);
export const isWritten = (id: Language): id is Written => id === "hi-IN" || id === "en-IN";
export const htmlLang = (id: Language) => LANGUAGES.find((l) => l.id === id)!.html;
/** The student's words while they speak. In Hinglish and English chats, Hindi comes in its own script. */
export const liveLang = (id: Language) => (isWritten(id) ? "hi" : htmlLang(id));
