// Finds the words that Chiku understood inside what the student just said, so that
// they can turn blue in place. Capitals and punctuation may differ from the quote.
import { plain } from "./memory.ts";

type Quote = { id: string; quote: string };
export type InkPart = { text: string; on: boolean; ids?: string[] }; // ids: the facts explained by these words

/** The text in pieces, and the facts whose words are in it. The other facts were explained earlier. */
export function inkIn(text: string, quotes: Quote[]): { parts: InkPart[]; ids: string[] } {
  const words = [...text.matchAll(/\S+/g)].flatMap((m) => {
    const all = plain(m[0]).split(" ").filter(Boolean);
    return all.map((word) => ({ word, from: m.index, to: m.index + m[0].length }));
  });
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
