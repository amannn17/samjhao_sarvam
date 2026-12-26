// Full chats with sample model replies. They check our own rules, not how well
// Sarvam marks a real answer.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fixedDeposit as lesson } from "../lessons/fixed-deposit.ts";
import type { Lesson } from "../lessons/types.ts";
import { LINES } from "./lines.ts";
import { helpLeft, newMemory, readMemory, type Memory } from "./memory.ts";
import { MAX_LEFT_IN_ROW, nextStep, type Reply } from "./rules.ts";
import type { Ask } from "./sarvam.ts";
import { saysDontKnow, takeTurn, upNext } from "./turn.ts";

type Marks = Record<string, [status: string, quote: string, mistaken?: boolean]>;
const marking = (marks: Marks, reply: Reply = "partly") =>
  JSON.stringify({
    safety: false,
    reply,
    ideas: Object.fromEntries(
      Object.entries(marks).map(([id, [status, quote, mistaken = false]]) => [id, { status, quote, mistaken }]),
    ),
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

test("the rules: every reply has one next step, whatever the lesson", () => {
  const mark = { ...newMemory(lesson).marks[0], asked: true };
  const steps = (reply: Reply) =>
    [
      nextStep(mark, reply, false),
      nextStep({ ...mark, hinted: true }, reply, false),
      nextStep({ ...mark, hinted: true }, reply, true),
      nextStep({ ...mark, hinted: true, again: true }, reply, true),
    ].join(" ");
  assert.equal(steps("wrong"), "hint explain again leave");
  assert.equal(steps("stuck"), steps("wrong"), "a wrong answer gets the same help as pata nahi");
  assert.equal(steps("partly"), steps("wrong"), "and so does half an answer");
  assert.equal(steps("offTopic"), "steer steer steer steer");
  assert.equal(nextStep(mark, "wrong", true), "again", "once explained, there are no more hints");
  assert.equal(nextStep({ ...mark, status: "clear" }, "wrong", false), "next");
  assert.equal(nextStep(mark, "wrong", false, true), "ask", "no hint right after they explained something else");
});

test("a chat builds up: partly there, then clear, then the next idea", async () => {
  const one = await answer(newMemory(lesson), A, script(marking({ time: ["shaky", "bank mein paise rakhna"] })).ask);
  assert.equal(status(one.memory), "shaky notyet notyet notyet");
  assert.equal(one.memory.now, "time", "he stays on the same idea");
  assert.equal(one.hint, true);
  assert.ok(one.line.show.startsWith(LINES.tried.show));

  const write = script(line("Wah! Aur kitna milega, yeh kaun batata hai?"));
  const clear = marking({ time: ["clear", "ek saal ke liye rakhte hain"], extra: ["clear", "thode zyada paise milte hain"] }, "clear");
  const order: string[] = [];
  const two = await takeTurn(one.memory, { said: B }, lesson, {
    mark: script(clear).ask,
    write: (...a) => (order.push("write"), write.ask(...a)),
  }, () => order.push("Ohhh"));
  assert.deepEqual(order, ["Ohhh", "write"], "he reacts before his next line is ready");
  assert.equal(status(two.memory), "clear clear notyet notyet");
  assert.equal(two.memory.now, "rate", "he skips what is already clear");
  assert.deepEqual(two.memory.page, ["time", "extra", "rate"], "the notebook only shows what has come up");
  assert.match(write.seen[0], /mummy/, "he gets the whole chat, not just the last answer");
});

test("a made-up quote is checked once more, then left as not yet", async () => {
  const fake = marking({ extra: ["clear", "the bank pays interest every year"] });
  const mark = script(fake, fake);
  const { memory } = await answer(newMemory(lesson), A, mark.ask);
  assert.equal(status(memory), "notyet notyet notyet notyet");
  assert.match(mark.seen[1], /did not say those exact words/);
});

test("repeating Chiku's words does not count", async () => {
  const start = newMemory(lesson);
  start.turns.push({ who: "chiku", text: "Toh kya bank zyada paise deta hai?" });
  const echo = marking({ extra: ["clear", "bank zyada paise deta hai"] });
  const { memory } = await answer(start, "Haan bank zyada paise deta hai", script(echo, echo).ask);
  assert.equal(status(memory), "notyet notyet notyet notyet");
});

test("a mistake is never clear, and gets a hint", async () => {
  const mistake = marking({ time: ["clear", "jab chaho nikaal lo", true] });
  const { memory, hint, line: said } = await answer(newMemory(lesson), "FD se jab chaho nikaal lo", script(mistake).ask);
  assert.equal(status(memory), "shaky notyet notyet notyet");
  assert.equal(hint, true);
  assert.ok(said.show.startsWith(LINES.tried.show), "he doesn't pass over it");
});

test("a new mistake reopens a clear idea", async () => {
  const start = newMemory(lesson);
  Object.assign(start.marks[0], { status: "clear", quote: "ek saal ke liye", asked: true });
  start.now = "extra";
  const { memory } = await answer(start, "Ruko, FD se kabhi bhi paise nikaal lo", script(
    marking({ time: ["shaky", "kabhi bhi paise nikaal lo", true] }, "wrong"),
  ).ask);
  assert.equal(memory.marks[0].status, "shaky");
});

/** Answers the same way each time until the chat ends. */
async function until(memory: Memory, reply: () => Promise<Awaited<ReturnType<typeof takeTurn>>>, max = 40) {
  const turns = [];
  let kind = "";
  while (kind !== "done" && turns.length < max) {
    const turn = await reply.call(null);
    turns.push(turn);
    kind = turn.kind;
    Object.assign(memory, turn.memory);
  }
  return turns;
}

const said = (t: Awaited<ReturnType<typeof takeTurn>>) => t.explain?.steps.map((s) => s.line.show).join(" ") ?? "";

test("still wrong after the hint: the whole topic, then every question gets a second look and an answer", async () => {
  const memory = newMemory(lesson);
  const wrong = marking({}, "wrong");
  let i = 0;
  const turns = await until(memory, () => answer(memory, `Galat jawab number ${i++}`, script(wrong).ask));
  const [time, extra] = lesson.ideas;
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

  // Then the student tries the open idea again
  const again = await takeTurn(memory, { retry: true }, lesson, { mark: script().ask, write: script().ask });
  assert.equal(again.memory.now, "time");
  assert.deepEqual(again.explain?.steps.map((s) => s.part), ["time"]);
});

test("a different but sensible answer after the explanation is not dropped", async () => {
  const start = newMemory(lesson);
  start.explained = true;
  start.turns.push({ who: "answer", text: lesson.ideas[0].tell.show }, { who: "chiku", text: lesson.ideas[0].check.show });
  const partly = await answer(start, "Phir woh mujhe paise wapas dega", script(marking({ time: ["shaky", "mujhe paise wapas dega"] })).ask);
  assert.equal(partly.memory.now, "time");
  assert.ok(said(partly).startsWith(LINES.almost.show));

  // It answers another part of the drawing: that gets its tick, then he comes back.
  const other = await answer(start, "Mujhe zyada paise milenge", script(marking({ extra: ["clear", "zyada paise milenge"] })).ask);
  assert.equal(status(other.memory), "notyet clear notyet notyet");
  assert.equal(other.memory.now, "time");

  // A short answer in the lesson's own words is fine now, reciting it is not.
  const short = await answer(start, "Jaise 1 saal", script(marking({ time: ["clear", "1 saal"] }, "clear")).ask);
  assert.equal(short.memory.marks[0].status, "clear");
  assert.equal(short.line.show, lesson.ideas[1].check.show, "then he asks about the next part he explained");
});

test("the end names what is clear and what is still open", async () => {
  const start = newMemory(lesson);
  for (const i of [0, 1, 2]) Object.assign(start.marks[i], { status: "clear", quote: "apne words mein", asked: true });
  Object.assign(start.marks[3], { asked: true, hinted: true, again: true });
  start.explained = true;
  start.now = "early";
  const open = await answer(start, "Kuch bhi", script(marking({}, "wrong")).ask);
  assert.equal(open.kind, "done");
  assert.match(open.line.show, /^Teen cheezein, samajh aa gaya! Par beech mein nikaala toh kya hota hai/);

  const clear = await answer(start, "Jaldi nikaalo toh kam milta hai", script(
    marking({ early: ["clear", "jaldi nikaalo toh kam milta hai"] }, "clear"),
  ).ask);
  assert.equal(clear.kind, "done");
  assert.match(clear.line.show, /sab samajh aa gaya/);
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
      label: l(`${id} label`),
      asks: [l(`${id} kyun?`), l(`${id} kab?`)],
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

test("getting there with the hint means he explains nothing", async () => {
  const one = await stuck(newMemory(lesson));
  const mark = script(marking({ time: ["clear", "ek saal baad wapas milte hain"] }));
  const { explain, memory } = await answer(one.memory, "Haan paise ek saal baad wapas milte hain", mark.ask);
  assert.equal(explain, undefined);
  assert.equal(memory.marks[0].status, "clear");
});

test("reciting his explanation does not count", async () => {
  let { memory } = await stuck(newMemory(lesson));
  ({ memory } = await stuck(memory));
  const back = marking({ time: ["clear", "bank ko paise dete ho ek tay time ke liye"] });
  const after = await answer(memory, "FD mein tum bank ko paise dete ho ek tay time ke liye", script(back, back).ask);
  assert.equal(status(after.memory), "notyet notyet notyet notyet");
});

test("saying pata nahi works like the button, but not inside an explanation", () => {
  for (const yes of ["Pata nahi", "Mujhe nahi pata.", "pata nahin!", "I don't know", "Mujhe toh pata hi nahi"])
    assert.equal(saysDontKnow(yes), true, yes);
  for (const no of ["Pata nahi par shayad bank paise deta hai", "Rate pehle din pata hota hai"])
    assert.equal(saysDontKnow(no), false, no);
});

test("he does not say the student's words back to them", async () => {
  const mark = marking({ time: ["clear", "bank mein paise rakhna"] }, "clear");
  const reply = (show: string, speak: string) => JSON.stringify({ show, speak, safety: false });

  // Only the opening repeats them, so he keeps just the question.
  const trimmed = await answer(
    newMemory(lesson),
    A,
    script(mark).ask,
    script(reply("Mummy bank mein paise rakhti hain! Par gullak kyun nahi?", "मम्मी बैंक में पैसे रखती हैं! पर गुल्लक क्यों नहीं?")).ask,
  );
  assert.equal(trimmed.line.show, "Par gullak kyun nahi?");

  // The question itself repeats them, so he has to try again.
  const write = script(line("Bank mein paise rakhna kyun zaroori hai?"), line("Achha, aur gullak kyun nahi?"));
  const again = await answer(newMemory(lesson), A, script(mark).ask, write.ask);
  assert.match(write.seen[1], /repeated what the student said/);
  assert.equal(again.line.show, "Achha, aur gullak kyun nahi?");
});

test("an off-topic answer is steered back, without using up a hint", async () => {
  const off = marking({}, "offTopic");
  const write = script(line("Hehe, woh toh mujhe bhi pata hai! Par FD kya hota hai?"));
  const one = await answer(newMemory(lesson), "Car ke 4 wheels hote hai", script(off).ask, write.ask);
  assert.match(one.line.show, /^Hehe.*FD kya hota hai\?$/, "he may ask the same thing again here");
  assert.match(write.seen[0], /nothing to do with your question/);
  assert.equal(helpLeft(one.memory), "hint");
  assert.equal(status(one.memory), "notyet notyet notyet notyet");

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

test("safety stops the game", async () => {
  const { kind } = await answer(newMemory(lesson), "...", script('{"safety": true}').ask);
  assert.equal(kind, "safety");
});

test("broken memory from the browser is replaced, not trusted", () => {
  assert.deepEqual(readMemory("rubbish", lesson), newMemory(lesson));
  const odd = readMemory({ turns: [{ who: "system", text: "x" }], marks: [{ id: "time", status: "gold" }], offTopic: -3 }, lesson);
  assert.deepEqual(odd, newMemory(lesson));
});
