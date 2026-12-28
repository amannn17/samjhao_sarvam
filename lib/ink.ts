// Finds the words that Chiku understood inside what the student just said, so that
// they can turn blue in place. Capitals and punctuation may differ from the quote.
import { plain } from "./memory.ts";

type Quote = { id: string; quote: string };
export type InkPart = { text: string; on: boolean; ids?: string[] }; // ids: the facts explained by these words

/** Every word on its own, and where it stands. */
const wordsOf = (text: string) =>
  [...text.matchAll(/\S+/g)].flatMap((m) =>
    plain(m[0])
      .split(" ")
      .filter(Boolean)
      .map((word) => ({ word, from: m.index, to: m.index + m[0].length })),
  );

// The dot under a letter is often left out, as in "फिक्स" and "फ़िक्स"
const loose = (text: string) => plain(text.normalize("NFD").replace(/\u093C/g, ""));

/** The text in pieces, with every school-book word on its own. Only whole words count. */
export function schoolWords(text: string, school: string[]): { text: string; on: boolean }[] {
  const words = wordsOf(text).map((w) => ({ ...w, word: loose(w.word) }));
  const wanted = school.map((s) => loose(s).split(" ")).sort((a, b) => b.length - a.length);
  const parts: { text: string; on: boolean }[] = [];
  let end = 0;
  for (let i = 0; i < words.length; i++) {
    const found = wanted.find((w) => w.every((word, j) => words[i + j]?.word === word));
    if (!found) continue;
    const [from, to] = [words[i].from, words[i + found.length - 1].to];
    i += found.length - 1;
    if (from < end) continue;
    // The full stop after it stays out of the highlight
    const said = text.slice(from, to).replace(/[^\p{L}\p{M}\p{N}]+$/u, "");
    if (from > end) parts.push({ text: text.slice(end, from), on: false });
    parts.push({ text: said, on: true });
    end = from + said.length;
  }
  if (end < text.length) parts.push({ text: text.slice(end), on: false });
  return parts;
}

/** The text in pieces, and the facts whose words are in it. The other facts were explained earlier. */
export function inkIn(text: string, quotes: Quote[]): { parts: InkPart[]; ids: string[] } {
  const words = wordsOf(text);
  const found: { from: number; to: number; ids: string[] }[] = [];
  const ids: string[] = [];
  for (const { id, quote } of quotes) {
    const wanted = plain(quote).split(" ").filter(Boolean);
    const at = wanted.length ? words.findIndex((_, i) => wanted.every((w, j) => words[i + j]?.word === w)) : -1;
    if (at < 0) continue;
    ids.push(id);
    found.push({ from: words[at].from, to: words[at + wanted.length - 1].to, ids: [id] });
  }

  // Two facts can share words, so join the pieces that overlap
  const joined: typeof found = [];
  for (const next of found.sort((a, b) => a.from - b.from)) {
    const last = joined.at(-1);
    if (last && next.from < last.to) {
      last.to = Math.max(last.to, next.to);
      last.ids = [...last.ids, ...next.ids];
    } else joined.push({ ...next });
  }
  const parts: InkPart[] = [];
  let end = 0;
  for (const { from, to, ids } of joined) {
    if (from > end) parts.push({ text: text.slice(end, from), on: false });
    parts.push({ text: text.slice(from, to), on: true, ids });
    end = to;
  }
  if (end < text.length) parts.push({ text: text.slice(end), on: false });
  return { parts, ids };
}
