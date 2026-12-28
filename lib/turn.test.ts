// Full chats with sample model replies. They check our own rules, not how well
// Sarvam marks a real answer.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fixedDeposit as lesson } from "../lessons/fixed-deposit.ts";
import type { Lesson } from "../lessons/types.ts";
import { fixedDepositEnglish } from "../lessons/english.ts";
import { fractions } from "../lessons/fractions.ts";
import { waterCycle } from "../lessons/water-cycle.ts";
import { LINES } from "./lines.ts";
import { askMarker, markingPrompt, quoteProblem, rightAnswer } from "./marking.ts";
import { helpLeft, newMemory, questionIn, readMemory, type Memory } from "./memory.ts";
import { MAX_LEFT_IN_ROW, nextStep, type Reply } from "./rules.ts";
import type { Ask, Decide } from "./sarvam.ts";
import { saysDontKnow, takeTurn, upNext } from "./turn.ts";

type Marks = Record<string, string>; // the facts that 105B says are explained, with its quotes
const marking = (marks: Marks, reply: Reply = "answer") =>
  JSON.stringify({
    safety: false,
    reply,
    facts: Object.fromEntries(Object.entries(marks).map(([id, quote]) => [id, { quote, verdict: "yes" }])),
  });
const line = (show: string) => JSON.stringify({ show, speak: "अच्छा, क्यों?", safety: false });

/** Hands out the replies in order, and keeps what it was asked. */
function script(...replies: string[]) {
  const seen: string[] = [];
  const ask: Ask = async (messages) => {
    seen.push(messages.at(-1)!.content);
    return replies.shift() ?? "";
  };
  return { ask, seen };
}
const answer = (memory: Memory, said: string, mark: Ask, write: Ask = script().ask) =>
  takeTurn(memory, { said }, lesson, { mark, write });
const status = (m: Memory) => m.marks.map((x) => x.status).join(" ");

const A = "FD matlab bank mein paise rakhna, jaise meri mummy rakhti hain.";
const B = "Bank mein ek saal ke liye rakhte hain, phir thode zyada paise milte hain.";
const [time, extra, early] = lesson.ideas;
const OPEN = "notyet notyet notyet";

test("the rules: every reply has one next step, whatever the lesson", () => {
  const at = (mark: object, explained = false): Memory => {
    const memory = newMemory(lesson);
    Object.assign(memory.marks[0], mark);
    return { ...memory, explained };
  };
  const steps = (reply: Reply) =>
    [at({}), at({ hinted: true }), at({ hinted: true }, true), at({ hinted: true, again: true }, true)]
      .map((m) => nextStep(m, reply, false).step)
      .join(" ");
  assert.equal(steps("answer"), "hint explain again leave");
  assert.equal(steps("stuck"), steps("answer"), "a wrong answer gets the same help as pata nahi");
  assert.equal(steps("offTopic"), "steer steer steer steer");

  const clear = { status: "clear" };
  assert.deepEqual(nextStep(at(clear), "answer", true), { step: "hint", id: "extra" }, "straight to a hint for the next one");
  assert.deepEqual(nextStep(at(clear, true), "answer", true), { step: "ask", id: "extra" });
  const two = at({ hinted: true });
  Object.assign(two.marks[1], clear);
  assert.deepEqual(nextStep(two, "answer", true), { step: "hint", id: "early" }, "a fact without a hint comes first");
  two.marks[2].hinted = true;
  assert.deepEqual(nextStep(two, "answer", true), { step: "explain", id: "time" });
  const all = at(clear);
  for (const m of all.marks) m.status = "clear";
  assert.equal(nextStep(all, "answer", true).step, "finish");
});

test("explaining every fact at once ends the chat, with the words for them", async () => {
  const all = "Bank mein ek saal ke liye rakhte hain, thode zyada paise milte hain, aur jaldi nikaala toh kam milta hai";
  const mark = script(marking({ time: "ek saal ke liye rakhte hain", extra: "thode zyada paise milte hain", early: "jaldi nikaala toh kam milta hai" }));
  const { memory, kind, line: said, terms } = await answer(newMemory(lesson), all, mark.ask);
  assert.equal(status(memory), "clear clear clear");
  assert.equal(kind, "done");
  assert.deepEqual(terms, lesson.ideas.map((i) => i.term!.line));
  assert.match(said.show, /sab samajh aa gaya/);
});

test("some facts missing: a hint for one of them, and then the next", async () => {
  const one = await answer(newMemory(lesson), A, script(marking({})).ask);
  assert.equal(status(one.memory), OPEN);
  assert.equal(one.memory.now, "time");
  assert.equal(one.hint, true);
  assert.ok(one.line.show.startsWith(LINES["hi-IN"].tried.show));

  let shown = "";
  const mark = script(marking({ time: "ek saal ke liye rakhte hain", extra: "thode zyada paise milte hain" }));
  const two = await takeTurn(one.memory, { said: B }, lesson, { mark: mark.ask, write: script().ask }, (m) => (shown = status(m)));
  assert.equal(shown, "clear clear notyet", "he reacts first");
  assert.equal(two.memory.now, "early", "he skips what is already clear");
  assert.ok(two.line.show.endsWith(early.hint.show));
  assert.deepEqual(two.memory.page, ["time", "extra", "early"], "the notebook only shows what has come up");
});

test("the right idea without its term counts, and he says the term once", async () => {
  const start = newMemory(lesson);
  start.now = "extra";
  const plainWords = await answer(start, "Baad mein thode zyada paise dete hain", script(marking({ extra: "thode zyada paise dete hain" })).ask);
  assert.deepEqual(plainWords.terms, [extra.term!.line]);

  const withTerm = await answer(start, "Bank byaj deta hai, matlab zyada paise", script(marking({ extra: "matlab zyada paise" })).ask);
  assert.deepEqual(withTerm.terms, [], "they already know a word for it");

  const later = await answer(plainWords.memory, "Ek saal tak rakhna hai", script(marking({ time: "Ek saal tak rakhna hai" })).ask);
  assert.deepEqual(later.terms, [time.term!.line]);
});

test("a made-up quote is checked once more, then it is a no", async () => {
  const fake = marking({ extra: "the bank pays interest every year" });
  const mark = script(fake, fake);
  const { memory } = await answer(newMemory(lesson), A, mark.ask);
  assert.equal(status(memory), OPEN);
  assert.match(mark.seen[1], /did not say those exact words/);
});

test("repeating Chiku's words does not count, whoever marks it", async () => {
  const start = newMemory(lesson);
  start.turns.push({ who: "chiku", text: "Toh kya bank zyada paise deta hai?" });
  const echo = marking({ extra: "bank zyada paise deta hai" });
  const said = "Haan bank zyada paise deta hai";
  assert.equal(status((await answer(start, said, script(echo, echo).ask)).memory), OPEN);
  const turn = await takeTurn(start, { said }, lesson, { mark: script(echo, echo).ask, decide: prism({ extra: 0.99 }), write: script().ask });
  assert.equal(status(turn.memory), OPEN);
});

test("marking that can't be read is our problem: no hint is used, and the answer can be sent again", async () => {
  await assert.rejects(answer(newMemory(lesson), B, script("oops", "oops").ask), /could not be read/);
});

/** Prism, with how sure it is of each fact. Anything left out is a clear no. */
const prism =
  (yes: Record<string, number>, reply: Reply = "answer", safety = 0.01): Decide =>
  async (_, questions) =>
    Object.fromEntries(
      Object.keys(questions).map((q) => [
        q,
        q === "reply"
          ? { choice: reply, probabilities: { [reply]: 0.9 } }
          : { noul: q === "safety" ? safety : (yes[q.replace("fact_", "")] ?? 0.02) },
      ]),
    );
const never: Ask = () => new Promise(() => {});
const both = (said: string, decide: Decide, mark: Ask) => takeTurn(newMemory(lesson), { said }, lesson, { mark, decide, write: script().ask });

test("when Prism is sure, nobody waits for 105B", async () => {
  const no = await both(A, prism({}), never);
  assert.equal(status(no.memory), OPEN);
  const yes = await both("Ek saal tak rakhna hai", prism({ time: 0.95 }), never);
  assert.equal(yes.memory.marks[0].quote, "Ek saal tak rakhna hai");
});

test("when Prism is unsure, 105B decides", async () => {
  const quote = "ek saal ke liye rakhte hain";
  assert.equal(status((await both(B, prism({ time: 0.5 }), script(marking({ time: quote })).ask)).memory), "clear notyet notyet");
  assert.equal(status((await both(B, prism({ time: 0.5 }), script(marking({})).ask)).memory), OPEN);
  // In a long answer, 105B also finds the words for the notebook
  assert.equal((await both(B, prism({ time: 0.95 }), script(marking({ time: quote })).ask)).memory.marks[0].quote, quote);
  assert.equal((await both(B, prism({ time: 0.95 }), script("oops", "oops").ask)).memory.marks[0].quote, B);
});

test("when Prism fails or answers oddly, 105B decides", async () => {
  const mark = () => script(marking({ time: "ek saal ke liye rakhte hain" })).ask;
  const broken: Decide = async () => {
    throw new Error("503");
  };
  for (const decide of [broken, async () => ({}), prism({ time: 7 })])
    assert.equal(status((await both(B, decide, mark())).memory), "clear notyet notyet");
});

test("Prism is only asked about facts that are still missing", async () => {
  const start = newMemory(lesson);
  Object.assign(start.marks[0], { status: "clear", quote: "ek saal" });
  let asked: string[] = [];
  const spy: Decide = (state, questions) => ((asked = Object.keys(questions)), prism({})(state, questions));
  await takeTurn(start, { said: A }, lesson, { mark: never, decide: spy, write: script().ask });
  assert.deepEqual(asked, ["reply", "safety", "fact_extra", "fact_early"]);
});

/** Answers the same way each time until the chat ends. */
async function until(memory: Memory, reply: () => Promise<Awaited<ReturnType<typeof takeTurn>>>, max = 40) {
  const turns = [];
  let kind = "";
  while (kind !== "done" && turns.length < max) {
    const turn = await reply();
    turns.push(turn);
    kind = turn.kind;
    Object.assign(memory, turn.memory);
  }
  return turns;
}

const said = (t: Awaited<ReturnType<typeof takeTurn>>) => t.explain?.steps.map((s) => s.line.show).join(" ") ?? "";

test("still wrong after the hint: the whole topic, then every question gets a second look and an answer", async () => {
  const memory = newMemory(lesson);
  let i = 0;
  const turns = await until(memory, () => answer(memory, `Galat jawab number ${i++}`, script(marking({})).ask));
  assert.equal(turns[0].hint, true);

  assert.equal(turns[1].explain?.whole, true);
  for (const { tell } of lesson.ideas) assert.ok(said(turns[1]).includes(tell.show), "he explains all of it");
  assert.equal(turns[1].line.show, time.check.show);
  assert.equal(turns[1].memory.question, time.check.show);

  assert.deepEqual(turns[2].explain?.steps.map((s) => s.part), ["time"], "he goes back to the part that matters");
  assert.ok(said(turns[2]).includes(time.tell.show));
  assert.equal(turns[2].line.show, time.easy.show);

  assert.ok(said(turns[3]).includes(time.answer.show), "he never drops a question without the answer");
  assert.equal(turns[3].line.show, extra.check.show);
  assert.equal(turns.filter((t) => t.explain?.whole).length, 1, "the whole topic is explained once");

  const last = turns.at(-1)!;
  assert.ok(said(last).includes(extra.answer.show));
  assert.match(last.line.show, /break/);
  assert.doesNotMatch(last.line.show, /samajh aa gay/, "he doesn't claim to understand");
  assert.equal(memory.marks.filter((m) => m.left).length, MAX_LEFT_IN_ROW);
  const lines = turns.map((t) => t.line.show);
  assert.equal(new Set(lines).size, lines.length, "he never repeats a question");

  // Then the student tries the open fact again
  const again = await takeTurn(memory, { retry: true }, lesson, { mark: script().ask, write: script().ask });
  assert.equal(again.memory.now, "time");
  assert.deepEqual(again.explain?.steps.map((s) => s.part), ["time"]);
});

test("trying an open idea again: never the same question twice in a row", async () => {
  let memory = newMemory(lesson);
  let kind = "";
  let before = "";
  for (let i = 0; i < 40; i++) {
    const turn = await takeTurn(memory, kind === "done" ? { retry: true } : { said: `Galat jawab ${i}` }, lesson, { mark: script(marking({})).ask, write: script().ask });
    ({ memory, kind } = turn);
    if (kind === "done") continue;
    assert.notEqual(memory.question, before);
    before = memory.question;
  }
});

test("the notebook only shows a question that he has just asked aloud", async () => {
  assert.equal(newMemory(waterCycle).question, "Water cycle kya hota hai?");
  assert.equal(questionIn(waterCycle.ideas[2].hint.show), waterCycle.ideas[2].hint.show, "two words mean nothing alone");
  for (const l of [lesson, waterCycle, fractions, fixedDepositEnglish]) {
    let memory = newMemory(l);
    assert.ok(l.opening.show.includes(memory.question));
    for (let i = 0; i < 20; i++) {
      const turn = await takeTurn(memory, { dontKnow: true }, l, { mark: never, write: never });
      memory = turn.memory;
      if (turn.kind === "done") break;
      assert.ok(memory.question.endsWith("?") && turn.line.show.includes(memory.question), memory.question);
    }
  }
});

test("the marking knows what a right answer to his last question says", async () => {
  const memory = newMemory(lesson);
  assert.equal(rightAnswer(memory, lesson), null, "his opening has no single answer");
  const { memory: hinted, bubble } = await stuck(memory);
  assert.equal(bubble, time.hint.show, "the bubble has only the hint");
  assert.deepEqual(rightAnswer(hinted, lesson), { fact: "time", says: time.tell.show });
  const { memory: asked } = await stuck(hinted);
  assert.deepEqual(rightAnswer(asked, lesson), { fact: "time", says: time.answer.show });
  // It is our note, so its words are never the student's
  asked.turns.push({ who: "student", text: "Haan" });
  const fake = marking({ time: time.answer.show });
  assert.deepEqual((await askMarker(asked, lesson, script(fake, fake).ask)).explained, {});
});

test("after the explanation, short answers count and reciting does not", async () => {
  let { memory } = await stuck(newMemory(lesson));
  ({ memory } = await stuck(memory));

  // It explains another part of the drawing: that gets its tick, then he comes back.
  const other = await answer(memory, "Mujhe zyada paise milenge", script(marking({ extra: "zyada paise milenge" })).ask);
  assert.equal(status(other.memory), "notyet clear notyet");
  assert.equal(other.memory.now, "time");
  assert.equal(other.line.show, time.easy.show, "not the question he has only just asked");
  assert.deepEqual(other.terms, [], "he has already said the word interest");

  const short = await answer(memory, "Jaise 1 saal", script(marking({ time: "1 saal" })).ask);
  assert.equal(short.memory.marks[0].status, "clear");
  assert.equal(short.line.show, extra.check.show, "then he asks about the next missing fact");

  const back = marking({ time: "bank ko paise dete ho ek fixed period ke liye" });
  const recited = await answer(memory, "FD mein tum bank ko paise dete ho ek fixed period ke liye", script(back, back).ask);
  assert.equal(status(recited.memory), OPEN);
});

test("one right word is enough", async () => {
  let { memory } = await takeTurn(newMemory(waterCycle), { dontKnow: true }, waterCycle, { mark: never, write: never });
  for (let i = 0; i < 2; i++) ({ memory } = await takeTurn(memory, { dontKnow: true }, waterCycle, { mark: never, write: never }));
  const { memory: after } = await takeTurn(memory, { said: "Bhaap" }, waterCycle, { mark: script(marking({ up: "Bhaap" })).ask, write: never });
  assert.equal(after.marks[0].status, "clear");
});

test("picking one of the numbers in his question is an answer, saying them all back is not", async () => {
  const { check } = fractions.ideas[1]; // 8 pieces, 1 eaten
  const chat = (said: string) => [{ who: "chiku" as const, text: check.show }, { who: "student" as const, text: said }];
  assert.equal(quoteProblem("8", chat("8")), null);
  assert.equal(quoteProblem("Neeche 8", chat("Neeche 8")), null);
  assert.ok(quoteProblem("Chocolate ke 8 tukde, 1 khaya", chat("Chocolate ke 8 tukde, 1 khaya")));
  assert.ok(quoteProblem("Neeche likhun", chat("Neeche likhun")));
});

test("the end names what is clear and what is still open", async () => {
  const start = newMemory(lesson);
  for (const i of [0, 1]) Object.assign(start.marks[i], { status: "clear", quote: "apne words mein" });
  Object.assign(start.marks[2], { hinted: true, again: true });
  start.explained = true;
  start.now = "early";
  const open = await answer(start, "Kuch bhi", script(marking({})).ask);
  assert.equal(open.kind, "done");
  assert.match(open.line.show, /^Do cheezein, samajh aa gaya! Par beech mein nikaala toh kya hota hai/);
});

test("another topic works with only its own lesson file", async () => {
  const l = (show: string) => ({ show, speak: show });
  const plants: Lesson = {
    ...lesson,
    title: "Plants",
    opening: l("Paudhe kya khaate hain?"),
    giveaways: [],
    ideas: ["light", "water"].map((id) => ({
      ...lesson.ideas[0],
      id,
      term: undefined,
      label: l(`${id} label`),
      hint: l(`${id} hint?`),
      tell: l(`${id} tell`),
      check: l(`${id} check?`),
      easy: l(`${id} easy?`),
      answer: l(`${id} answer`),
    })),
  };
  let memory = newMemory(plants);
  const said: string[] = [];
  for (let i = 0; i < 6; i++) {
    const turn = await takeTurn(memory, { dontKnow: true }, plants, { mark: script().ask, write: script().ask });
    memory = turn.memory;
    said.push(...(turn.explain?.steps ?? []).map((s) => s.line.show), turn.line.show);
  }
  assert.doesNotMatch(said.join(" "), /FD|bank|paise/i);
  assert.match(said.at(-1)!, /light label/);
});

const stuck = (memory: Memory) => takeTurn(memory, { dontKnow: true }, lesson, { mark: script().ask, write: script().ask });

test("Pata nahi: every line he may need is known in advance, so its voice is ready", async () => {
  const memory = newMemory(lesson);
  const help = [helpLeft(memory)];
  let ready = upNext(memory, lesson);
  await until(memory, async () => {
    const turn = await stuck(memory);
    const lines = [...(turn.explain?.steps ?? []).map((s) => s.line), ...(turn.kind === "done" ? [] : [turn.line])];
    for (const { speak } of lines) assert.ok(ready.some((l) => l.speak === speak), speak);
    ready = upNext(turn.memory, lesson);
    help.push(helpLeft(turn.memory));
    return turn;
  });
  assert.deepEqual(help.slice(0, 4), ["hint", "explain", null, null]);
});

test("getting there with the hint: the term and the next hint are ready too", async () => {
  const one = await stuck(newMemory(lesson));
  const ready = upNext(one.memory, lesson);
  const mark = script(marking({ time: "ek saal baad wapas milte hain" }));
  const { explain, memory, terms = [], line: next } = await answer(one.memory, "Haan paise ek saal baad wapas milte hain", mark.ask);
  assert.equal(explain, undefined);
  assert.equal(memory.marks[0].status, "clear");
  assert.equal(terms.length, 1);
  for (const { speak } of [...terms, next]) assert.ok(ready.some((l) => l.speak === speak), speak);
});

test("saying pata nahi works like the button, but not inside an explanation", () => {
  for (const yes of ["Pata nahi", "Mujhe nahi pata.", "pata nahin!", "I don't know", "Mujhe toh pata hi nahi"])
    assert.equal(saysDontKnow(yes), true, yes);
  for (const no of ["Pata nahi par shayad bank paise deta hai", "Rate pehle din pata hota hai"])
    assert.equal(saysDontKnow(no), false, no);
});

test("an off-topic answer is steered back, without using up a hint", async () => {
  const off = marking({}, "offTopic");
  const write = script(line("Hehe, woh toh mujhe bhi pata hai! Par FD kya hota hai?"));
  const one = await answer(newMemory(lesson), "Car ke 4 wheels hote hai", script(off).ask, write.ask);
  assert.match(one.line.show, /^Hehe.*FD kya hota hai\?$/);
  assert.match(write.seen[0], /nothing to do with your question/);
  assert.equal(helpLeft(one.memory), "hint");
  assert.equal(status(one.memory), OPEN);

  // With no usable line from the model, he still steers back.
  let { memory } = one;
  const lines: string[] = [];
  let kind = "";
  for (let i = 0; i < 12 && kind !== "done"; i++) {
    const turn = await answer(memory, "Mera phone blue hai", script(off).ask);
    ({ memory, kind } = turn);
    lines.push(turn.line.show);
  }
  assert.match(lines[0], /FD kya hota hai\? Samjhao na!$/);
  assert.equal(kind, "done", "and the chat still ends");
});

test("he does not say the student's words back to them", async () => {
  const off = marking({}, "offTopic");
  const said = "Mummy bank mein paise rakhti hain aur chai peeti hain";
  // Only the opening repeats them, so he keeps just the question.
  const reply = JSON.stringify({ show: "Mummy chai peeti hain! Par gullak kyun nahi?", speak: "मम्मी चाय पीती हैं! पर गुल्लक क्यों नहीं?", safety: false });
  const trimmed = await answer(newMemory(lesson), said, script(off).ask, script(reply).ask);
  assert.equal(trimmed.line.show, "Par gullak kyun nahi?");
  // The question itself repeats them, so he has to try again.
  const write = script(line("Bank mein paise rakhti hain kyun?"), line("Achha, aur gullak kyun nahi?"));
  const again = await answer(newMemory(lesson), said, script(off).ask, write.ask);
  assert.match(write.seen[1], /repeated what the student said/);
  assert.equal(again.line.show, "Achha, aur gullak kyun nahi?");
});

test("safety stops the game, whoever notices it", async () => {
  assert.equal((await answer(newMemory(lesson), "...", script('{"safety": true}').ask)).kind, "safety");
  assert.equal((await both("...", prism({}, "answer", 0.9), never)).kind, "safety");
  assert.equal((await both("...", prism({}, "answer", 0.4), script('{"safety": true}').ask)).kind, "safety");
});

test("broken memory from the browser is replaced, not trusted", () => {
  assert.deepEqual(readMemory("rubbish", lesson), newMemory(lesson));
  const odd = readMemory({ turns: [{ who: "system", text: "x" }], marks: [{ id: "time", status: "gold" }], offTopic: -3 }, lesson);
  assert.deepEqual(odd, newMemory(lesson));
});

test("the marking request shows no example verdict that could be copied, and says why a yes was refused", async () => {
  const memory = newMemory(lesson);
  assert.doesNotMatch(markingPrompt(lesson, lesson.ideas), /"verdict": "(yes|no)"}/);
  memory.turns.push({ who: "student", text: A });
  const fake = marking({ extra: "zyada milta hai" });
  const { explained, refused } = await askMarker(memory, lesson, script(fake, fake).ask);
  assert.deepEqual(explained, {});
  assert.match(refused.extra, /did not say/);
});

test("an English chat stays in English, from the first hint to the end", async () => {
  const english = fixedDepositEnglish;
  const hindi = /[\u0900-\u097F]|\b(hai|nahi|kya|toh|aur|paise|mein)\b/;
  const { ask } = script();
  const lines: string[] = [];
  let memory = newMemory(english);
  for (let i = 0; i < 12; i++) {
    const turn = await takeTurn(memory, { said: "I don't know" }, english, { mark: ask, write: ask });
    for (const l of [...(turn.explain?.steps.map((s) => s.line) ?? []), turn.line, ...upNext(turn.memory, english)]) lines.push(l.show, l.speak);
    memory = turn.memory;
    if (turn.kind === "done") break;
  }
  assert.match(lines.at(-1) + lines.join(" "), /break/);
  for (const l of lines) assert.doesNotMatch(l, hindi);
  // The marking looks for the same facts in both languages
  assert.deepEqual(english.ideas.map((i) => [i.id, i.fact, i.counts, i.not]), lesson.ideas.map((i) => [i.id, i.fact, i.counts, i.not]));

  const all = script(marking({ time: "one year", extra: "more money back", early: "you get less" }));
  const said = "One year, then more money back, and if you break it you get less";
  const end = await takeTurn(newMemory(english), { said }, english, { mark: all.ask, write: all.ask });
  assert.equal(end.kind, "done");
  assert.deepEqual(end.terms!.map((t) => t.show).length, 3);
  assert.match(end.line.show, /^Now I get all of it/);
});
