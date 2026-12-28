// Everything Chiku says and shows, in the chosen language. Hinglish and English come straight
// from our own files. For any other language, his English lines are looked up in translations/.
// A line that isn't there yet is translated live by Sarvam and kept, so that a new lesson works
// in every language before anyone has saved its lines.
import { lessons } from "../lessons/index.ts";
import { TOPICS } from "../lessons/syllabus.ts";
import type { Lesson, Line } from "../lessons/types.ts";
import { SAVED } from "../translations/index.ts";
import { COVERS } from "./covers.ts";
import { HOME_LINES, type HomeLine } from "./homeLines.ts";
import { isWritten, type Language, type Translated } from "./languages.ts";
import { LINES, type Lines } from "./lines.ts";
import { newMemory, type Memory } from "./memory.ts";
import { translate } from "./sarvam.ts";
import { translateAll, type Source, type Translator } from "./translate.ts";
import { WORDS, type Words } from "./words.ts";

const say = (text: string): Line => ({ show: text, speak: text });
const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

type Made<T> = { value: T; complete: boolean };
const kept = new Map<string, Promise<Made<unknown>>>();
const partial = new Set<string>(); // what still has some English in it, because Sarvam couldn't be reached

// Vercel stops a request after 60 seconds. So we stop earlier, with what we have, and the
// browser asks again. What Sarvam has translated by then isn't asked for twice.
const TIME_MS = 40_000;
const found = new Map<string, Record<string, string>>(); // by language: the lines this server has translated

const live = (language: Translated, until = Date.now() + TIME_MS): Translator => ({
  translate,
  saved: SAVED[language],
  until,
  found: (english, line) => found.set(language, { ...found.get(language), [english]: line }),
});

/** Make something once per server. If part of it failed, make it again next time. */
async function once<T>(name: string, make: () => Promise<Made<T>>): Promise<T> {
  let made = kept.get(name) as Promise<Made<T>> | undefined;
  if (!made) {
    made = make();
    kept.set(name, made);
    const forget = () => kept.delete(name);
    made.then(({ complete }) => {
      if (complete) return void partial.delete(name);
      partial.add(name);
      forget();
    }, forget);
  }
  return (await made).value;
}

/** Translate the values of an object, and keep its keys. */
async function translateObject<K extends string>(sources: Record<K, Source>, language: Translated, by: Translator): Promise<Made<Record<K, string>>> {
  const keys = Object.keys(sources) as K[];
  const { lines, complete } = await translateAll(keys.map((k) => sources[k]), language, by);
  return { value: Object.fromEntries(keys.map((k, i) => [k, lines[i]])) as Record<K, string>, complete };
}

const asSources = <K extends string>(lines: Record<K, string>) =>
  Object.fromEntries(Object.entries<string>(lines).map(([k, text]) => [k, { text }])) as Record<K, Source>;

// ---- His lines in every lesson

export async function translateLines(language: Translated, by: Translator): Promise<Made<Lines>> {
  const { steer, ...rest } = LINES["en-IN"];
  const { value: t, complete } = await translateObject(
    asSources({
      ...(Object.fromEntries(Object.entries(rest).map(([k, l]) => [k, (l as Line).show])) as Record<keyof typeof rest, string>),
      steer0: steer[0].show,
      steer1: steer[1].show,
      // These stand on their own, because no language puts a sentence together in the same way
      all: "Now I get all of it! You explained it so well. I'm telling everyone!",
      none: "We thought so hard today! Let's take a break. Next time, we start here.",
      some: "Now I get a lot more! But one thing is still left.",
      once: "Shall we try it once more?",
      later: "Shall we try it after a break?",
      term: "There is a special word for this.",
    }),
    language,
    by,
  );
  const { steer0, steer1, all, none, some, once: again, later, term, ...lines } = t;
  const value = {
    ...Object.fromEntries(Object.entries(lines).map(([k, text]) => [k, say(text)])),
    steer: [say(steer0), say(steer1)],
    close: { all, none, some, once: again, later },
    term,
  } as Lines;
  return { value, complete };
}

// ---- A lesson

const DRAWN = 24; // the most letters that fit in his drawing

export async function translateLesson(lesson: Lesson, lines: Lines, language: Translated, by: Translator): Promise<Made<Lesson>> {
  const sources: Record<string, Source> = { invite: { text: lesson.invite }, opening: { text: lesson.opening.show } };
  const never = [...new Set([...lesson.giveaways.flat(), ...lesson.ideas.flatMap((i) => i.term?.words ?? [])])];
  for (const idea of lesson.ideas) {
    // Until he explains, nothing may give the answer away. After that, he can use the words.
    for (const part of ["label", "hint", "check", "easy"] as const) sources[`${idea.id} ${part}`] = { text: idea[part].show, never };
    for (const part of ["tell", "answer"] as const) sources[`${idea.id} ${part}`] = { text: idea[part].show };
    idea.sketch.forEach((piece, i) => {
      const text = "text" in piece ? piece.text : "label" in piece ? piece.label : undefined;
      if (text) sources[`${idea.id} drawing ${i}`] = { text, max: DRAWN };
    });
  }
  const { value: t, complete } = await translateObject(sources, language, by);
  const value: Lesson = {
    ...lesson,
    language,
    lines,
    invite: t.invite,
    opening: say(t.opening),
    ideas: lesson.ideas.map((idea) => {
      const of = (part: string) => t[`${idea.id} ${part}`];
      // School-book words stay in English, as in the notebook. If the translation lost one, he adds it.
      const name = idea.term?.name;
      const lost = name && !of("tell").toLowerCase().includes(name.toLowerCase());
      return {
        ...idea,
        label: say(of("label")),
        hint: say(of("hint")),
        check: say(of("check")),
        easy: say(of("easy")),
        tell: say(lost ? `${of("tell")} ${upper(name)}!` : of("tell")),
        answer: say(of("answer")),
        term: idea.term && { ...idea.term, line: say(`${lines.term} ${upper(idea.term.name)}!`) },
        sketch: idea.sketch.map((piece, i) =>
          "text" in piece ? { ...piece, text: of(`drawing ${i}`) } : "label" in piece && piece.label ? { ...piece, label: of(`drawing ${i}`) } : piece,
        ),
      };
    }),
  };
  return { value, complete };
}

export async function lessonIn(language: Language, name: string): Promise<Lesson> {
  if (isWritten(language)) return lessons[language][name];
  const by = live(language); // the same time limit for both steps
  const lines = await once(`${language} lines`, () => translateLines(language, by));
  return once(`${language} ${name}`, async () => {
    const { value, complete } = await translateLesson(lessons["en-IN"][name], lines, language, by);
    return { value, complete: complete && isComplete(language, ["lines"]) }; // it has some of those lines in it
  });
}

// ---- The home screen, and the words on the buttons

/** On its own, a short English word can mean many things. These are easier to translate. */
const CLEARER = {
  close: "Close this",
  understood: "I understood this",
};

export async function homeIn(language: Language): Promise<Record<HomeLine, Line>> {
  if (isWritten(language)) return HOME_LINES[language];
  return once(`${language} home`, async () => {
    const { value, complete } = await translateObject(asSources(shown(HOME_LINES["en-IN"])), language, live(language));
    return { value: Object.fromEntries(Object.entries(value).map(([k, text]) => [k, say(text)])) as Record<HomeLine, Line>, complete };
  });
}

async function wordsIn(language: Language): Promise<Words> {
  if (isWritten(language)) return WORDS[language];
  return once(`${language} words`, async () => {
    const ours = COVERS[language].words;
    const { problems, ...all } = WORDS["en-IN"];
    const rest = Object.fromEntries(Object.entries(all).filter(([k]) => !(k in ours))) as Omit<typeof all, keyof typeof ours>;
    const { no_key, bad_key, ...forStudents } = problems; // the other two are for whoever sets up the app
    const [r, p] = await Promise.all([
      translateObject(asSources({ ...rest, ...CLEARER }), language, live(language)),
      translateObject(asSources(forStudents), language, live(language)),
    ]);
    return {
      value: { ...r.value, ...ours, problems: { ...p.value, no_key, bad_key } },
      complete: r.complete && p.complete,
    };
  });
}

/** What he says once a topic is chosen, by the name of its lesson. */
export async function asksIn(language: Language): Promise<Record<string, Line>> {
  if (isWritten(language)) return Object.fromEntries(TOPICS.map((t) => [t.lesson, t.ask[language]]));
  return once(`${language} asks`, async () => {
    const english = Object.fromEntries(TOPICS.map((t) => [t.lesson, t.ask["en-IN"].show]));
    const { value, complete } = await translateObject(asSources(english), language, live(language));
    return { value: Object.fromEntries(Object.entries(value).map(([k, text]) => [k, say(text)])), complete };
  });
}

const shown = <K extends string>(lines: Record<K, Line>) => Object.fromEntries(Object.entries<Line>(lines).map(([k, l]) => [k, l.show])) as Record<K, string>;

/** The parts of a lesson that the browser needs. The answers stay on the server. */
export type Talk = {
  language: Language;
  lesson: string; // its name in the link
  words: Words;
  topic: string;
  invite: string; // what he says he wants to learn, before the chat starts
  opening: string;
  labels: Record<string, string>; // the open questions in his notebook
  terms: Record<string, string | undefined>; // and the school-book words
  school?: Record<string, string[]>; // for each fact, what gets a highlight when the student says it
  fresh: Memory; // a chat that hasn't started
};

export async function talkIn(language: Language, name: string): Promise<Talk> {
  const [lesson, words] = await Promise.all([lessonIn(language, name), wordsIn(language)]);
  return talkAbout(lesson, name, words);
}

export function talkAbout(lesson: Lesson, name: string, words: Words): Talk {
  return {
    language: lesson.language,
    lesson: name,
    words,
    topic: lesson.title,
    invite: lesson.invite,
    opening: lesson.opening.show,
    labels: Object.fromEntries(lesson.ideas.map((i) => [i.id, i.label.show])),
    terms: Object.fromEntries(lesson.ideas.map((i) => [i.id, i.term?.name])),
    school: isWritten(lesson.language) ? Object.fromEntries(lesson.ideas.flatMap(({ id, term }) => (term?.heard ? [[id, [...term.words, ...term.heard]]] : []))) : {},
    fresh: newMemory(lesson),
  };
}

/** Whether everything that was asked for so far is there, for these parts. */
const isComplete = (language: Language, parts: string[]) => !parts.some((part) => partial.has(`${language} ${part}`));

export async function talkPart(language: Language, name: string): Promise<{ talk: Talk; complete: boolean }> {
  return { talk: await talkIn(language, name), complete: isComplete(language, ["lines", "words", name]) };
}

/** Every line this server has in a language, to save in translations/. */
export async function linesToSave(language: Translated, part: string): Promise<{ lines: Record<string, string>; complete: boolean }> {
  const { complete } = part === "screen" ? await screenIn(language) : await talkPart(language, part);
  return { lines: { ...SAVED[language], ...found.get(language) }, complete };
}

/** What the browser needs to show the home screen in one language, and the lessons too if we wrote them. */
export type Screen = {
  words: Words;
  home: Record<HomeLine, string>;
  asks: Record<string, string>; // what he says once a topic is chosen, by the name of its lesson
  talks: Record<string, Talk>; // the lessons. In a translated language, each one comes on its own
  complete: boolean; // false if some lines are still in English and are worth asking for again
};

export async function screenIn(language: Language): Promise<Screen> {
  const names = isWritten(language) ? Object.keys(lessons[language]) : [];
  const [words, home, asks, talks] = await Promise.all([
    wordsIn(language),
    homeIn(language),
    asksIn(language),
    Promise.all(names.map((name) => talkIn(language, name))),
  ]);
  return {
    words,
    home: shown(home),
    asks: shown(asks),
    talks: Object.fromEntries(names.map((name, i) => [name, talks[i]])),
    complete: isComplete(language, ["words", "home", "asks"]),
  };
}
