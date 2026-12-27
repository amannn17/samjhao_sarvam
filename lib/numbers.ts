// Finds the numbers in some words, however they are written.
import { tidyMaths } from "./pageTools.ts";

// Numbers that are written as words. "Ek" is also "a", and "do" is also "give", so those two are left out.
const NUMBER_WORDS: [number, string][] = [
  [2, "two"],
  [3, "teen three तीन"],
  [4, "chaar char four चार"],
  [5, "paanch panch five पाँच पांच"],
  [6, "chhe chhah chheh six छह छः छे"],
  [7, "saat seven सात"],
  [8, "aath eight आठ"],
  [9, "nau nine नौ"],
  [10, "das dus ten दस"],
  [11, "gyarah gyaarah eleven ग्यारह"],
  [12, "barah baarah twelve बारह"],
  [15, "pandrah fifteen पंद्रह पन्द्रह"],
  [20, "bees twenty बीस"],
  [25, "pachees twentyfive पच्चीस"],
  [50, "pachaas pachas fifty पचास"],
  [100, "sau hundred सौ"],
];
const FRACTION_WORDS: [number, string][] = [
  [2, "aadha aadhe aadhi half halves आधा आधे आधी"],
  [3, "tihai tihaai third thirds तिहाई"],
  [4, "chauthai chauthaai quarter quarters fourth fourths चौथाई"],
  [5, "fifth fifths पाँचवाँ"],
  [8, "eighth eighths"],
];
const wordsOf = (list: [number, string][]) => new Map(list.flatMap(([n, words]) => words.split(" ").map((w): [string, number] => [w, n])));
const WHOLE = new Map([...wordsOf(NUMBER_WORDS), ["ek", 1], ["one", 1], ["एक", 1], ["do", 2], ["दो", 2]] as [string, number][]);
const PLAIN = wordsOf(NUMBER_WORDS);
const FRACTION = wordsOf(FRACTION_WORDS);
const OVER = new Set("by upon over bata batta बटा बटे".split(" "));

/** Every number in some words, written the same way: "teen chauthai" and "3 upon 4" are both "3/4". */
export function numbersIn(s: string): string[] {
  const tokens =
    tidyMaths(s)
      .toLowerCase()
      .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))
      .replace(/(\d),(?=\d)/g, "$1")
      .match(/\d+(?:\.\d+)?(?:\/\d+)?|[\p{L}\p{M}]+/gu) ?? [];
  const value = (t: string | undefined, from: Map<string, number>) => (t === undefined ? undefined : /^\d/.test(t) ? t : from.get(t)?.toString());
  const found: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const [t, next, after] = tokens.slice(i, i + 3);
    const top = value(t, WHOLE);
    if (top && next && FRACTION.has(next)) {
      found.push(`${top}/${FRACTION.get(next)}`);
      i++;
    } else if (top && OVER.has(next) && value(after, WHOLE)) {
      found.push(`${top}/${value(after, WHOLE)}`);
      i += 2;
    } else if (FRACTION.has(t)) found.push(`1/${FRACTION.get(t)}`);
    else if (value(t, PLAIN)) found.push(value(t, PLAIN)!);
  }
  return found;
}
