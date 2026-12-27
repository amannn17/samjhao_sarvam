// EXPERIMENT, for lessons made from a photo: what lib/pageLesson.ts, lib/pageProblem.ts and
// lib/pageChecker.ts share.
import type { Line } from "../lessons/types.ts";
import type { Written } from "./languages.ts";
import { plain } from "./memory.ts";
import type { Ask, Message, PageBlock } from "./sarvam.ts";

const LONGEST_PAGE = 7000; // characters
const TRIES = 3; // for each request
const LONGEST_WAIT_MS = 35_000;
const BUSY_WAITS_MS = [1500, 4000];

/** Books write fractions in many ways, and so do machines. Here they are all "1/4". */
export const tidyMaths = (s: string) =>
  s
    .replace(/<su[pb]>|<\/su[pb]>/g, "")
    .replace(/\\[dt]?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, " $1/$2 ")
    .replace(/\\times/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\[()[\]]|\$/g, " ")
    .replace(/(\d)?([¼½¾⅓⅔⅕⅛])/g, (_, whole, f) => `${whole ? `${whole} ` : ""}${f.normalize("NFKC")}`)
    .replace(/\u2044/g, "/")
    .replace(/(\d)\s*\/\s*(\d)/g, "$1/$2");

/** The words on the page, without page numbers, running titles and Sarvam's own descriptions of pictures. */
export function pageText(blocks: PageBlock[]): string {
  return blocks
    .filter((b) => b.text && !/^(page-?)?(header|footer|number|image|figure|picture|photo|signature|stamp|logo)$/i.test(b.layout_tag ?? ""))
    .map((b) => tidyMaths(b.text!).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .slice(0, LONGEST_PAGE);
}

export const text = { type: "string" };
export const list = (items: object) => ({ type: "array", items });
export const object = (properties: Record<string, object>) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
export const line = object({ show: text, speak: text });

export const HOW_TO_WRITE: Record<Written, string> = {
  "hi-IN": `Every line has two versions of the very same words:
- "show": simple spoken Hinglish, the way children talk at home in India. Hindi sentences in English letters only, with English words mixed in. Never a whole sentence in English.
- "speak": the same line for the voice. Hindi words in Devanagari, English words in English letters.
Such as {"show": "Paani garam karo, toh kya hota hai?", "speak": "पानी गरम करो, तो क्या होता है?"}. Always write the real line in both. Never just the word "show" or "speak".`,
  "en-IN": `Write simple spoken Indian English. "show" and "speak" are the same line, but "speak" writes numbers and symbols as words.`,
};

export const DEVANAGARI = /[\u0900-\u097F]/;
export const count = (s: string) => s.split(/\s+/).filter(Boolean).length;
export const string = (x: unknown) => (typeof x === "string" ? x.trim() : "");
/** Models sometimes copy the name of a field, such as "speak", in place of the line. That is no line. Or they put the name before it. */
const real = (x: unknown) => (/^["'<[(]*(show|speak|text|line|string|\.+|…)["'>\])]*$/i.test(string(x)) ? "" : string(x).replace(/^(hint|label|check|answer|question|हिंट)\s*:\s*/i, ""));
/** If only the words for the voice are missing, it reads the ones on the screen. */
export const readLine = (x: unknown): Line => {
  const l = (x ?? {}) as Partial<Line>;
  const show = real(l.show);
  return { show, speak: real(l.speak) || show };
};

/** In one flat list, a line has its own name, and the words for the voice are in "<name>_voice". */
export const HOW_TO_WRITE_FLAT: Record<Written, string> = {
  "hi-IN": `Write simple spoken Hinglish, the way children talk at home in India: Hindi sentences in English letters, with English words mixed in. Never a whole sentence in English.
Each line comes twice. The second one, with "_voice" at the end of its name, is the very same line with its Hindi words in Devanagari.`,
  "en-IN": "Write simple spoken Indian English.",
};

/** A line can be a little too long. That is worth another try, but not worth losing the lesson. */
export const SPARE_WORDS = 5;

export function readJson(raw: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

/** Is this sentence really on the page? A few words may differ, because models tidy up what the machine misread. */
export function onPage(quote: string, page: string): boolean {
  const q = plain(quote).split(" ").filter(Boolean);
  if (q.length < 3) return false;
  const p = plain(page).split(" ");
  if (` ${p.join(" ")} `.includes(` ${q.join(" ")} `)) return true;
  const wanted = new Set(q);
  for (let i = 0; i < p.length; i++) {
    const here = new Set(p.slice(i, i + q.length + 2));
    if ([...wanted].filter((w) => here.has(w)).length >= wanted.size * 0.85) return true;
  }
  return false;
}

export function lineProblem(l: Line, language: Written): string | null {
  if (!l.show || !l.speak) return "it is empty";
  if (DEVANAGARI.test(l.show)) return "the words on the screen must use English letters only";
  if (language === "en-IN" && DEVANAGARI.test(l.speak)) return "it must be in English";
  return null;
}

export type Checked = { problems: string[]; small?: string[] };
const faults = ({ problems, small = [] }: Checked) => problems.length * 100 + small.length;

/** Ask, check, and ask again if something breaks a rule. Gives the best answer of them all. */
export async function askUntilGood<T extends Checked | { stop: string }>(
  ask: (messages: Message[]) => Promise<string>,
  messages: Message[],
  read: (raw: string) => T | null,
  retried: string[],
): Promise<T | Checked> {
  let best: T | Checked | null = null;
  for (let left = TRIES - 1; ; left--) {
    let raw: string;
    try {
      raw = await ask(messages);
    } catch (e) {
      if (best) return best; // no time for another, or Sarvam is busy
      throw e;
    }
    const found: T | Checked = read(raw) ?? { problems: ["The JSON could not be read."] };
    if ("stop" in found) return found; // there is nothing to fix
    const checked = found as Checked;
    if (!best || faults(checked) < faults(best as Checked)) best = found;
    // Small things are worth one more try, not two
    if (!faults(checked) || !left || (!checked.problems.length && left < TRIES - 1)) return best;
    const wrong = [...checked.problems, ...(checked.small ?? [])];
    retried.push(...wrong);
    // An empty form is no use as an example, and copying it is what goes wrong next. So start fresh
    if (wrong.filter((w) => w.includes("it is empty")).length >= 3) continue;
    messages = [
      ...messages,
      { role: "assistant", content: raw || "{}" },
      { role: "user", content: `These break the rules:\n${wrong.join("\n")}\nWrite those parts again in a different way, keep the rest, and send the full JSON again.` },
    ];
  }
}

/** Sends requests to one model until "until", when the answer is no longer of use. */
export const sender = (ask: Ask, until: number) => (job: string, schema: object, maxTokens: number) => (messages: Message[]) => {
  const once = () => {
    const timeoutMs = Math.min(LONGEST_WAIT_MS, until - Date.now());
    if (timeoutMs < 1000) throw new Error("No time left for the lesson");
    return ask(messages, { schema, temperature: 0.3, job, maxTokens, timeoutMs });
  };
  // Sarvam allows only so many requests a minute, and that refills all the time
  return BUSY_WAITS_MS.reduce(
    (sent, wait) =>
      sent.catch(async (e) => {
        const { code, status } = (e ?? {}) as { code?: string; status?: number };
        if (code !== "busy" || status === 402 || Date.now() + wait > until - 5000) throw e; // 402: no credits left
        await new Promise((next) => setTimeout(next, wait));
        return once();
      }),
    (async () => once())(),
  );
};
export type Send = ReturnType<typeof sender>;
