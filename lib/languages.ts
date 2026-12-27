// The languages that Chiku speaks. To add one: list it here, then fill in what
// TypeScript asks for (his lines, the screen text, his voice) and translate the lessons.
// Only list a language once a fluent speaker has tried a whole chat in it.
export type Language = "hi-IN" | "en-IN"; // Sarvam's codes

export const LANGUAGES: { id: Language; name: string; onCover: string; html: string }[] = [
  { id: "hi-IN", name: "Hindi / Hinglish", onCover: "Hinglish", html: "hi-Latn" },
  { id: "en-IN", name: "English", onCover: "English", html: "en-IN" },
];

export const DEFAULT_LANGUAGE: Language = "hi-IN";

export const isLanguage = (x: unknown): x is Language => LANGUAGES.some((l) => l.id === x);
export const htmlLang = (id: Language) => LANGUAGES.find((l) => l.id === id)!.html;
