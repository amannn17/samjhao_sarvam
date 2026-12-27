// Finds the answer in what a student says on the home screen. Simple word checks, so
// there is no wait. If nothing matches, they choose with a tap.
import { CLASSES, SUBJECTS, type Subject, type Topic } from "../lessons/syllabus.ts";
import type { Language } from "./languages.ts";
import { plain } from "./memory.ts";

/** The last match wins, so "saatvi, nahi, aathvi" is class 8. */
function last<T>(text: string, options: [RegExp, T][]): T | null {
  let found: T | null = null;
  let at = -1;
  for (const [pattern, value] of options)
    for (const match of text.matchAll(new RegExp(pattern, "gu")))
      if (match.index > at) [found, at] = [value, match.index];
  return found;
}

export const hearLanguage = (said: string): Language | null => {
  const text = plain(said);
  // "Hindi aur English" is a mix, and that is Hinglish
  if (/hinglish|hindi|हिंदी|हिन्दी|हिंग्लिश/.test(text)) return "hi-IN";
  return /english|angre[zj]i|अंग्रे|इंग्लिश/.test(text) ? "en-IN" : null;
};

// Endings such as "saatvi", "satwin" and "saathvin"
const TH = "(t?h?[vw](i|ee|e|a|an|in|een|ein|en)n?)?";
const CLASS_WORDS: [string, number][] = [
  [`chh?(a|e|ai|ah|ha|hah)t?h?${TH}|chh?at?t?h?(i|ee|in)|six(th)?|छह|छठी|छठवीं|छठीं`, 6],
  [`sa+t?h?${TH}|seven(th)?|सात|सातवीं|सातवी`, 7],
  [`a+t?h?${TH}|eight?(th|h)?|आठ|आठवीं|आठवी`, 8],
  [`nau${TH}|na+[vw](i|ee|in|een)|naumi|nine(th)?|नौ|नौवीं|नवीं|नवमी`, 9],
  [`das${TH}|dus${TH}|ten(th)?|दस|दसवीं|दसवी`, 10],
  [`g[iy]+a+r+a*h?${TH}|eleven(th)?|ग्यारह|ग्यारहवीं`, 11],
  [`ba+r+a*h?${TH}|twel(ve|fth)|बारह|बारहवीं`, 12],
];

export function hearClass(said: string): number | null {
  const text = plain(said)
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/\S+ (saal|sal|years?|yrs|साल)\b/g, " "); // their age, not their class
  const word = (pattern: string) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(${pattern})(?![\\p{L}\\p{M}\\p{N}])`, "u");
  return last(text, [
    ...CLASSES.map((c): [RegExp, number] => [word(`${c}(th|vi|vin|[a-f])?`), c]),
    ...CLASS_WORDS.map(([pattern, c]): [RegExp, number] => [word(pattern), c]),
  ]);
}

const SUBJECT_WORDS: Record<Subject, RegExp> = {
  "Social Science": /social( sciences?| studies)?|sama+jik( vigya+n)?|\bs ?s ?t\b|history|itiha+s|geography|bhugol|civics|सोशल( साइंस)?|सामाजिक( विज्ञान)?/,
  Science: /sciences?|vigya+n|physics|chemistry|biology|साइंस|विज्ञान/,
  Maths: /\bmaths?\b|mathematics|ganit|मैथ|गणित/,
  English: /english|angre[zj]i|इंग्लिश|अंग्रेज/,
  Hindi: /hindi|हिंदी|हिन्दी/,
};

export function hearSubject(said: string): Subject | null {
  // Take "social science" out first, so that its "science" doesn't count
  const social = new RegExp(SUBJECT_WORDS["Social Science"], "gu");
  const text = plain(said).replace(social, (match) => "#".repeat(match.length));
  return last(text, SUBJECTS.map((s): [RegExp, Subject] => [s === "Social Science" ? /#+/ : SUBJECT_WORDS[s], s]));
}

const FIRST = /\b(pehl[aie]|pahl[aie]|first|number (1|one|ek))\b|पहला|पहली/;
const SECOND = /\b(d(oo|u)sr[aie]|second|number (2|two|do))\b|दूसरा|दूसरी/;

/** Which of the topics on the page they mean. Only those with a lesson count. */
export function hearTopic<T extends Topic>(said: string, topics: T[]): T | null {
  const text = plain(said);
  const byName = last(text, topics.flatMap((t): [RegExp, T][] => (t.lesson ? [[t.lesson.heard, t]] : [])));
  const byPlace = FIRST.test(text) ? topics[0] : SECOND.test(text) ? topics[1] : null;
  return byName ?? (byPlace?.lesson ? byPlace : null);
}

/** "How are you?" got a sad or tired answer, so "Main bhi mast!" would be wrong. */
export const soundsLow = (said: string) =>
  /\b((theek|thik|achh?a|acch?a|mast) (nahi|nahin|nai)|nahi|bima+r|bukha+r|uda+s|dukhi|bura|boring|bore|tha(k|ka|ki)|pareshan|sad|sick|ill|tired|bad|upset|not (good|well|great|okay|ok|fine))\b|उदास|बीमार|नहीं/.test(
    plain(said),
  );

/** Plain signs that a student isn't safe. The full check, by the models, is in the lesson chat. */
export const needsHelp = (said: string) =>
  /\b(suicide|kill myself|want to die|hurt(s|ing)? me|hit(s|ting)? me|beat(s|ing)? me|marna cha\w+|mar ja(na|una|u|oon|un)|jeena nahi|(mujhe|mujhko|mereko) (\w+ )?(maa?rt[aei]|peett?[aei]|pitt[aei])|khud ?kushi)\b|मरना चाह|आत्महत्या/.test(
    plain(said),
  );
