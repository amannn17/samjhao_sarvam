// Translates Chiku's English lines with Sarvam's Mayura, and checks every line before a
// student sees it. A line that fails twice stays in English, so there is always something to say.
import type { Translated } from "./languages.ts";

/** "never": words that would give the answer away. "max": the most letters that fit. */
export type Source = { text: string; never?: string[]; max?: number };
export type Mode = "classic-colloquial" | "modern-colloquial"; // the second mixes in more English
export type Translate = (text: string, language: Translated, mode: Mode, until?: number) => Promise<string>;
export type Translator = {
  translate: Translate;
  saved?: Record<string, string>; // lines we already have
  until?: number; // when to stop, and leave the rest for the next request
  found?: (english: string, line: string) => void; // told about every line that is fine to use
};

const MAX_LETTERS = 900; // Mayura takes 1,000 in one request
const SCRIPTS: Record<Translated, string> = {
  "mr-IN": "Devanagari",
  "bn-IN": "Bengali",
  "gu-IN": "Gujarati",
  "pa-IN": "Gurmukhi",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "od-IN": "Oriya",
};
const count = (text: string, pattern: string) => text.match(new RegExp(pattern, "gu"))?.length ?? 0;
const words = (text: string) => ` ${(text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).join(" ")} `;

/** Return what is wrong with a translated line, or null if it is fine to use. */
export function lineProblem(line: string, { text, never = [], max }: Source, language: Translated): string | null {
  const own = count(line, `\\p{Script=${SCRIPTS[language]}}`);
  const latin = count(line, "\\p{Script=Latin}");
  const letters = count(line, "\\p{L}|\\p{M}");
  if (!own || own < latin / 2) return "not in the right script";
  if (own + latin < letters * 0.9) return "mixed with another script";
  if (line.length > (max ?? text.length * 1.6 + 15)) return "too long";
  const gives = never.find((w) => words(line).includes(words(w)) && !words(text).includes(words(w)));
  return gives ? `gives away "${gives}"` : null;
}

/** Mayura sometimes ends a question with a full stop. */
const tidy = (line: string, { text }: Source) => {
  const clean = line.trim();
  return text.endsWith("?") && !clean.endsWith("?") ? `${clean.replace(/[.।!]+$/u, "")}?` : clean;
};

/** Lines that go in one request, one on each row. */
function batches(texts: string[]): string[][] {
  const all: string[][] = [];
  let size = Infinity;
  for (const text of texts) {
    if (size + text.length + 1 > MAX_LETTERS) {
      all.push([]);
      size = 0;
    }
    all.at(-1)!.push(text);
    size += text.length + 1;
  }
  return all;
}

/** One request for many lines. If the rows don't come back as they went, send them in halves. */
async function together(rows: string[], language: Translated, mode: Mode, by: Translator): Promise<string[]> {
  const back = (await by.translate(rows.join("\n"), language, mode, by.until)).split("\n").map((r) => r.trim()).filter(Boolean);
  if (back.length === rows.length) return back;
  if (rows.length === 1) return [back.join(" ")];
  const half = Math.ceil(rows.length / 2);
  const halves = await Promise.all([rows.slice(0, half), rows.slice(half)].map((r) => together(r, language, mode, by)));
  return halves.flat();
}

/** "complete" is false if some lines couldn't be translated in time, so that they are tried again later. */
export async function translateAll(sources: Source[], language: Translated, by: Translator): Promise<{ lines: string[]; complete: boolean }> {
  const saved = sources.map((s) => {
    const line = by.saved?.[s.text];
    return line && !lineProblem(line, s, language) ? line : undefined; // the same words can have less room elsewhere
  });
  const lines = sources.map((s, i) => saved[i] ?? s.text);
  let complete = true;
  // Something like "+" has nothing to translate
  let left = sources.map((_, i) => i).filter((i) => /\p{L}/u.test(sources[i].text) && !saved[i]);
  for (const mode of ["classic-colloquial", "modern-colloquial"] as const) {
    const failed: number[] = [];
    let at = 0;
    const jobs = batches(left.map((i) => sources[i].text)).map((rows) => {
      const which = left.slice(at, (at += rows.length));
      return together(rows, language, mode, by).then(
        (back) =>
          which.forEach((i, row) => {
            const line = tidy(back[row], sources[i]);
            const problem = lineProblem(line, sources[i], language);
            if (!problem) {
              lines[i] = line;
              return by.found?.(sources[i].text, line);
            }
            failed.push(i);
            console.warn(`${language}, ${mode}: "${sources[i].text}" is ${problem}.`);
          }),
        (e) => {
          // If Sarvam won't take these lines in this style, the other one may work
          if ([400, 422].includes(e?.status) && mode === "classic-colloquial") failed.push(...which);
          else complete = false;
          console.error("Translation failed:", e instanceof Error ? e.message : "");
        },
      );
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<true>((stop) => {
      if (by.until) timer = setTimeout(() => stop(true), Math.max(0, by.until - Date.now()));
    });
    const stopped = await Promise.race([Promise.all(jobs).then(() => false), late]);
    clearTimeout(timer);
    if (stopped) return { lines: [...lines], complete: false };
    if (!failed.length) break;
    left = failed.sort((a, b) => a - b);
  }
  return { lines, complete };
}
