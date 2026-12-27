// Finds the answer in what a student says on the home screen. Simple word checks, so
// there is no wait. If nothing matches, they choose with a tap.
import { CLASSES, SUBJECTS, type Subject, type Topic } from "../lessons/syllabus.ts";
import type { Language, Translated } from "./languages.ts";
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

const LANGUAGE_WORDS: Record<Translated, RegExp> = {
  "mr-IN": /mara+th?[iy]|मराठी/,
  "bn-IN": /bengali|ban?ga+li|bangla|বাংলা|बंगाली|बांग्ला/,
  "gu-IN": /gu?jr?a?ra+t[iy]|ગુજરાતી|गुजराती/,
  "pa-IN": /p[au]n?ja+b[iy]|ਪੰਜਾਬੀ|पंजाबी/,
  "ta-IN": /tami[lz]h?|தமிழ்|तमिल/,
  "te-IN": /telu?gu|తెలుగు|तेलुगु|तेलुगू/,
  "kn-IN": /kann?ada|ಕನ್ನಡ|कन्नड़|कन्नड/,
  "ml-IN": /mala?ya+la+m|മലയാളം|मलयालम/,
  "od-IN": /od[iy]+a|oriya|u[dr]iya|ଓଡ଼ିଆ|ओड़िया|उड़िया/,
};

export const hearLanguage = (said: string): Language | null => {
  const text = plain(said);
  const other = last(text, Object.entries(LANGUAGE_WORDS).map(([id, r]): [RegExp, Language] => [r, id as Language]));
  if (other) return other;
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

// The other languages, in the order of LANGUAGES. A * means that any ending will do, because
// "seventh" is often one word with an ending.
const CLASS_WORDS_LOCAL: [string, number][] = [
  ["सहा* ছয় ষষ্ঠ છ છઠ્ઠ* ਛੇ ਛੇਵ* ஆறு ஆறா* ఆరు ఆరవ* ఆరో* ಆರು ಆರನ* ആറ* ଛଅ ଷଷ୍ଠ*", 6],
  ["सात* সাত সপ্তম સાત* ਸੱਤ* ஏழு ஏழா* ఏడు ఏడవ* ఏడో* ಏಳು ಏಳನ* ഏഴ* ସାତ ସପ୍ତମ*", 7],
  ["आठ* আট অষ্টম આઠ* ਅੱਠ* எட்டு எட்டா* ఎనిమిద* ಎಂಟ* എട്ട* ଆଠ ଅଷ୍ଟମ*", 8],
  ["नऊ नवव* নয় নবম નવ નવમ* ਨੌ ਨੌਵ* ஒன்பது ஒன்பதா* తొమ్మిద* ಒಂಬತ್ತ* ഒമ്പത* ഒൻപത* ନଅ ନବମ*", 9],
  ["दहा* দশ দশম દસ દસમ* ਦਸ ਦਸਵ* பத்து பத்தா* పది పదవ* పదో* ಹತ್ತು ಹತ್ತನ* പത്ത് പത്താ* ଦଶ ଦଶମ*", 10],
  ["अकरा* এগারো এগার একাদশ અગિયાર* ਗਿਆਰ* பதினொ* பதினோ* పదకొండ* ಹನ್ನೊಂದ* പതിനൊന്ന* ଏଗାର* ଏକାଦଶ*", 11],
  ["बारा* বারো বার দ্বাদশ બાર* ਬਾਰ* பன்னிர* పన్నెండ* ಹನ್ನೆರಡ* പന്ത്രണ്ട* ବାର* ଦ୍ୱାଦଶ*", 12],
];
const local = (words: string) => words.replaceAll("*", "[\\p{L}\\p{M}]*").split(" ").join("|");

export function hearClass(said: string): number | null {
  const text = plain(said)
    .replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g, (d) => String((d.charCodeAt(0) & 15) - 6)) // each script has its own digits
    .replace(/\S+ (saal|sal|years?|yrs|साल)\b/g, " "); // their age, not their class
  const word = (pattern: string) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(${pattern})(?![\\p{L}\\p{M}\\p{N}])`, "u");
  return last(text, [
    ...CLASSES.map((c): [RegExp, number] => [word(`${c}(th|vi|vin|[a-f])?`), c]),
    ...CLASS_WORDS.map(([pattern, c]): [RegExp, number] => [word(pattern), c]),
    ...CLASS_WORDS_LOCAL.map(([words, c]): [RegExp, number] => [word(local(words)), c]),
  ]);
}

const SUBJECT_WORDS: Record<Subject, RegExp> = {
  "Social Science": /social( sciences?| studies)?|sama+jik( vigya+n)?|\bs ?s ?t\b|history|itiha+s|geography|bhugol|civics|सोशल( साइंस)?|सामाजिक( विज्ञान)?|समाजशास्त्र|(সমাজ|সামাজিক|સામાજિક|સમાજ|ਸਮਾਜਿਕ|சமூக|సాంఘిక|సామాజిక|ಸಮಾಜ|ಸಾಮಾಜಿಕ|സാമൂഹ|ସାମାଜିକ)[\p{L}\p{M}]*( (বিজ্ঞান|વિજ્ઞાન|ਵਿਗਿਆਨ|அறிவியல்|విజ్ఞాన|శాస్త్ర|ವಿಜ್ಞಾನ|ശാസ്ത്ര|ବିଜ୍ଞାନ))?/u,
  Science: /sciences?|vigya+n|physics|chemistry|biology|साइंस|विज्ञान|বিজ্ঞান|વિજ્ઞાન|ਵਿਗਿਆਨ|அறிவியல்|విజ్ఞాన|సైన్స్|ವಿಜ್ಞಾನ|ശാസ്ത്ര|ବିଜ୍ଞାନ/,
  Maths: /\bmaths?\b|mathematics|ganit|मैथ|गणित|গণিত|অঙ্ক|ગણિત|ਗਣਿਤ|கணித|கணக்கு|గణిత|లెక్కలు|ಗಣಿತ|ഗണിത|ଗଣିତ/,
  English: /english|angre[zj]i|इंग्लिश|अंग्रेज|इंग्रजी|ইংরেজি|ইংরাজি|અંગ્રેજી|ਅੰਗਰੇਜ਼ੀ|ஆங்கில|ఇంగ్లీష్|ఆంగ్ల|ಇಂಗ್ಲಿಷ್|ആംഗല|ഇംഗ്ലീഷ്|ଇଂରାଜୀ/,
  Hindi: /hindi|हिंदी|हिन्दी|হিন্দি|હિન્દી|ਹਿੰਦੀ|இந்தி|ஹிந்தி|హిందీ|ಹಿಂದಿ|ഹിന്ദി|ହିନ୍ଦୀ/,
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
  /\b(suicide|kill myself|want to die|hurt(s|ing)? me|hit(s|ting)? me|beat(s|ing)? me|marna cha\w+|mar ja(na|una|u|oon|un)|jeena nahi|(mujhe|mujhko|mereko) (\w+ )?(maa?rt[aei]|peett?[aei]|pitt[aei])|khud ?kushi)\b|मरना चाह|आत्महत्या|मरायचं|मरायचे|আত্মহত্যা|মরতে চাই|આત્મહત્યા|મરવું છે|ਖੁਦਕੁਸ਼ੀ|ਖ਼ੁਦਕੁਸ਼ੀ|ਮਰਨਾ ਚਾਹੁੰ|தற்கொலை|சாகணும்|சாக வேண்டும்|ఆత్మహత్య|చచ్చిపోవాలని|చావాలని|ಆತ್ಮಹತ್ಯೆ|ಸಾಯಬೇಕು|ആത്മഹത്യ|മരിക്കണം|ଆତ୍ମହତ୍ୟା|ମରିବାକୁ ଚାହ/.test(
    plain(said),
  );
