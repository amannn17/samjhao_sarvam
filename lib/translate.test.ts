// Checks our own rules for translated lines, with made-up translations.
import assert from "node:assert/strict";
import { test } from "node:test";
import { lessons } from "../lessons/index.ts";
import { TOPICS } from "../lessons/syllabus.ts";
import { SAVED } from "../translations/index.ts";
import { SAFETY, SOUNDS } from "./chiku.ts";
import { isWritten, LANGUAGES, type Translated } from "./languages.ts";
import { COVERS } from "./covers.ts";
import { HOME_LINES } from "./homeLines.ts";
import { closing } from "./lines.ts";
import { translateLesson, translateLines } from "./local.ts";
import { arrange, PAGE } from "./layouts.ts";
import { quoteProblem } from "./marking.ts";
import { newMemory } from "./memory.ts";
import { saysDontKnow, takeTurn } from "./turn.ts";
import { lineProblem, translateAll, type Translate } from "./translate.ts";
import { WORDS } from "./words.ts";

const others = LANGUAGES.map((l) => l.id).filter((id) => !isWritten(id)) as Translated[];
/** Stands in for Mayura: the same number of words, all Tamil. Ends its questions with a full stop, as it might. */
const tamil: Translate = async (text) => text.replace(/[\p{L}\p{N}'’]+/gu, "தமிழ்").replaceAll("?", ".");

test("only fitting lines are used", () => {
  const check = (line: string, source: object = {}) => lineProblem(line, { text: "What do you get back?", ...source }, "ta-IN");
  assert.equal(check("உனக்கு என்ன கிடைக்கும்?"), null);
  assert.equal(check("FD என்றால் என்ன?"), null);
  assert.match(check("What do you get?")!, /script/);
  assert.match(check("तुम्हें क्या मिलेगा?")!, /script/);
  assert.match(check("உனக்கு என்ன கிடைக்கும்? ".repeat(5))!, /long/);
  assert.match(check("உனக்கு Interest கிடைக்குமா?", { never: ["interest"] })!, /gives away/);
});

test("many lines go in few requests, and rows that come back merged are sent again", async () => {
  let calls = 0;
  const merges: Translate = async (text, ...rest) => {
    calls++;
    const back = await tamil(text, ...rest);
    return text.split("\n").length > 2 ? back.replaceAll("\n", " ") : back;
  };
  const sources = ["One thing.", "Two of them?", "+", "Three here.", "Four now."].map((text) => ({ text }));
  const good = await translateAll(sources, "ta-IN", { translate: tamil });
  assert.deepEqual(good.lines, ["தமிழ் தமிழ்.", "தமிழ் தமிழ் தமிழ்?", "+", "தமிழ் தமிழ்.", "தமிழ் தமிழ்."]);
  assert.deepEqual((await translateAll(sources, "ta-IN", { translate: merges })).lines, good.lines);
  assert.equal(calls, 3);
});

test("a line that fails gets a second try, then stays in English", async () => {
  const modes: string[] = [];
  const poor: Translate = async (text, _, mode) => {
    modes.push(mode);
    return text === "Hello there." && mode === "modern-colloquial" ? "வணக்கம்." : "Sorry";
  };
  const { lines, complete } = await translateAll([{ text: "Hello there." }], "ta-IN", { translate: poor });
  assert.deepEqual([lines, complete, modes], [["வணக்கம்."], true, ["classic-colloquial", "modern-colloquial"]]);
  assert.deepEqual((await translateAll([{ text: "Bye." }], "ta-IN", { translate: poor })).lines, ["Bye."]);
  const down = await translateAll([{ text: "Bye." }], "ta-IN", { translate: async () => Promise.reject(new Error("busy")) });
  assert.deepEqual(down, { lines: ["Bye."], complete: false }, "so that it is tried again later");
  const picky: Translate = async (_, __, mode) => (mode === "modern-colloquial" ? "வணக்கம்." : Promise.reject(Object.assign(new Error("no"), { status: 400 })));
  assert.deepEqual(await translateAll([{ text: "Bye." }], "ta-IN", { translate: picky }), { lines: ["வணக்கம்."], complete: true }, "a style that is refused");
});

test("saved lines come first, and a slow answer doesn't hold up the rest", async () => {
  const asked: string[] = [];
  const found: string[] = [];
  const slow: Translate = async (text, ...rest) => {
    asked.push(text);
    if (text.length > 800) await new Promise((done) => setTimeout(done, 300));
    return tamil(text, ...rest);
  };
  const sources = ["Saved line.", "New line.", `${"Long words here ".repeat(56)}.`].map((text) => ({ text }));
  const { lines, complete } = await translateAll(sources, "ta-IN", {
    translate: slow,
    saved: { "Saved line.": "சேமித்த வரி." },
    until: Date.now() + 100,
    found: (english) => found.push(english),
  });
  assert.deepEqual(lines.slice(0, 2), ["சேமித்த வரி.", "தமிழ் தமிழ்."]);
  assert.ok(!complete && lines[2] === sources[2].text, "the slow one is left for the next request");
  assert.ok(!asked.some((text) => text.includes("Saved")));
  assert.deepEqual(found, ["New line."]);
});

test("every saved line belongs to its language", () => {
  for (const id of others)
    for (const [english, line] of Object.entries(SAVED[id])) assert.doesNotMatch(lineProblem(line, { text: english }, id) ?? "", /script/, `${id}: ${line}`);
});

test("a whole chat in a translated lesson", async () => {
  const { value: lines } = await translateLines("ta-IN", { translate: tamil });
  for (const english of Object.values(lessons["en-IN"])) {
    const { value: lesson, complete } = await translateLesson(english, lines, "ta-IN", { translate: tamil });
    assert.ok(complete);
    for (const idea of lesson.ideas) {
      for (const part of ["label", "hint", "tell", "check", "easy", "answer"] as const) assert.match(idea[part].speak, /தமிழ்/);
      // The school-book word stays in English
      if (idea.term) for (const line of [idea.term.line, idea.tell]) assert.ok(line.show.toLowerCase().includes(idea.term.name.toLowerCase()), line.show);
    }
    for (const part of arrange(lesson).flat())
      if ("text" in part) assert.ok(part.x > 0 && part.x < PAGE.w && (part.size ?? 1) >= 0.6);

    // "Pata nahi" to everything, and one joke, still ends well
    let memory = newMemory(lesson);
    const never = async () => assert.fail("no model writes his lines here");
    const joke = async () => JSON.stringify({ safety: false, reply: "offTopic", facts: {} });
    const steered = await takeTurn(memory, { said: "என் கார் சிவப்பு" }, lesson, { mark: joke, write: never });
    assert.ok(steered.prepared && steered.line.show.endsWith(lesson.opening.show));
    memory = steered.memory;
    let kind = "";
    for (let i = 0; i < 40 && kind !== "done"; i++) {
      const turn = await takeTurn(memory, { said: "தெரியாது" }, lesson, { mark: never, write: never });
      assert.doesNotMatch(turn.line.show, /undefined/);
      ({ memory, kind } = turn);
    }
    assert.equal(kind, "done");
    assert.ok(closing(memory, lesson, true).show.includes("?"));
  }
});

test("the opening is there in every language, without a wait", () => {
  const lines = [
    ...Object.values(HOME_LINES["en-IN"]).map((l) => l.show),
    ...TOPICS.map((t) => t.ask["en-IN"].show),
    ...(["turn", "orTap", "yourName", "notNow", "goOn", "listen", "changeName", "changeLanguage", "nextTopic"] as const).map((k) => WORDS["en-IN"][k]),
  ];
  for (const id of others) for (const english of lines) assert.equal(lineProblem(SAVED[id][english] ?? "", { text: english }, id), null, `${id}: ${english}`);
});

test("what we wrote for every language", () => {
  for (const id of others) {
    const { words, wait } = COVERS[id];
    const cover = [wait, ...Object.values(words)];
    for (const line of [SAFETY[id].show, SOUNDS[id].wow, SOUNDS[id].thinking, ...cover]) assert.equal(lineProblem(line, { text: line }, id), null, `${id}: ${line}`);
  }
  for (const said of ["தெரியாது.", "আমি জানি না", "ਪਤਾ ਨਹੀਂ!", "എനിക്കറിയില്ല"]) assert.ok(saysDontKnow(said), said);
  assert.ok(!saysDontKnow("ব্যাংকে টাকা রাখা"));
  // A quote must be the student's own words in any script, and only saying yes to him isn't one
  const chat = [{ who: "chiku", text: "பணம் திரும்ப வருமா?" }, { who: "student", text: "ஒரு வருஷம் கழிச்சு கொஞ்சம் அதிகமா கிடைக்கும்" }] as const;
  assert.equal(quoteProblem("கொஞ்சம் அதிகமா கிடைக்கும்", [...chat]), null);
  assert.ok(quoteProblem("வட்டி கிடைக்கும்", [...chat]));
  assert.ok(quoteProblem("ஆமா பணம் திரும்ப", [chat[0], { who: "student", text: "ஆமா பணம் திரும்ப" }]));
});
