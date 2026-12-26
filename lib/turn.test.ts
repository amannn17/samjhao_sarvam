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
  const at = (help: number) => ({ ...newMemory(lesson).marks[0], asked: true, help });
  const steps = (reply: Reply) => [0, 1, 2].map((help) => nextStep(at(help), reply)).join(" ");
  assert.equal(steps("wrong"), "hint answer leave", "never more than three answers for one idea");
  assert.equal(steps("stuck"), steps("wrong"), "a wrong answer gets the same help as pata nahi");
  assert.equal(steps("partly"), steps("wrong"), "and so does half an answer");
  assert.equal(steps("offTopic"), "steer steer steer");
  assert.equal(nextStep({ ...at(1), status: "clear" }, "wrong"), "next");
  assert.equal(nextStep(at(1), "wrong", true), "ask", "no hint right after they explained something else");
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

test("a hint, then still wrong: the answer, a check, then left open out loud, and an honest end", async () => {
  const memory = newMemory(lesson);
  const wrong = marking({}, "wrong");
  let i = 0;
  const turns = await until(memory, () => answer(memory, `Galat jawab number ${i++}`, script(wrong).ask));
  const lines = turns.map((t) => t.line.show);
  assert.equal(turns[0].hint, true);
  assert.equal(turns[1].answer?.show, lesson.ideas[0].answer.show);
  assert.ok(lines[2].startsWith(LINES.leave.show), "he never jumps to a new idea silently");
  assert.equal(turns.length, 3 * MAX_LEFT_IN_ROW, "two in a row is enough for one sitting");
  assert.match(lines.at(-1)!, /break/);
  assert.doesNotMatch(lines.at(-1)!, /samajh aa gay/, "he doesn't claim to understand");
  assert.equal(new Set(lines).size, lines.length, "he never repeats a line");

  // Then the student tries the open idea again, with fresh hints.
  const again = await takeTurn(memory, { retry: true }, lesson, { mark: script().ask, write: script().ask });
  assert.equal(again.memory.now, "time");
  assert.equal(helpLeft(again.memory), "hint");
  assert.equal(again.kind, "question");
});

test("the end names what is clear and what is still open", async () => {
  const start = newMemory(lesson);
  for (const i of [0, 1, 2]) Object.assign(start.marks[i], { status: "clear", quote: "apne words mein", asked: true });
  Object.assign(start.marks[3], { asked: true, help: 2 });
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
      answer: l(`${id} answer`),
      check: l(`${id} check?`),
    })),
  };
  let memory = newMemory(plants);
  const said: string[] = [];
  for (let i = 0; i < 6; i++) {
    const turn = await takeTurn(memory, { dontKnow: true }, plants, { mark: script().ask, write: script().ask });
    memory = turn.memory;
    said.push(turn.answer?.show ?? "", turn.line.show);
  }
  assert.doesNotMatch(said.join(" "), /FD|bank|paise/i);
  assert.match(said.at(-1)!, /light label/);
});

const stuck = (memory: Memory) => takeTurn(memory, { dontKnow: true }, lesson, { mark: script().ask, write: script().ask });

test("Pata nahi: a hint, then the answer, with the voice ready before each", async () => {
  const memory = newMemory(lesson);
  const help = [helpLeft(memory)];
  let ready = upNext(memory, lesson);
  const turns = await until(memory, async () => {
    const turn = await stuck(memory);
    const said = turn.answer ? [turn.answer, turn.line] : turn.hint ? [turn.line] : [];
    for (const { speak } of said) assert.ok(ready.some((l) => l.speak === speak), speak);
    ready = upNext(turn.memory, lesson);
    help.push(helpLeft(turn.memory));
    return turn;
  });
  const [time] = lesson.ideas;
  const lines = turns.map((t) => t.line.show);
  assert.equal(lines[0], `${LINES.firstStuck.show} ${time.hint.show}`);
  assert.equal(lines[1], time.check.show);
  assert.deepEqual(help.slice(0, 4), ["hint", "answer", null, "hint"]);
  assert.ok(lines[3].startsWith(LINES.stuck.show));
});

test("a chat that starts with Pata nahi can end with a clear idea", async () => {
  const one = await stuck(newMemory(lesson));
  const two = await answer(one.memory, "Haan bank kitaab deta hai", script(marking({})).ask);
  assert.equal(two.answer?.show, lesson.ideas[0].answer.show);

  const last = script(line("Achha, toh mujhe kya milega?"));
  const three = await answer(two.memory, "Sau rupaye ek saal tak nikaalne nahi hain", script(marking({
    time: ["clear", "ek saal tak nikaalne nahi hain"],
  }, "clear")).ask, last.ask);
  assert.equal(three.memory.marks[0].status, "clear");
  assert.equal(three.memory.now, "extra");
  assert.ok(!last.seen[0].includes("tay time"), "the lines he writes never see the answer");
});

test("getting there with the hint means no answer is read out", async () => {
  const one = await stuck(newMemory(lesson));
  const mark = script(marking({ time: ["clear", "ek saal baad wapas milte hain"] }));
  const { answer: read, memory } = await answer(one.memory, "Haan paise ek saal baad wapas milte hain", mark.ask);
  assert.equal(read, undefined);
  assert.equal(memory.marks[0].status, "clear");
});

test("half an answer to the check is left open, but not called hard", async () => {
  const start = newMemory(lesson);
  Object.assign(start.marks[0], { asked: true, help: 2 });
  const { line: said } = await answer(start, "Bank mein paise rehte hain", script(marking({ time: ["shaky", "bank mein paise"] })).ask);
  assert.ok(said.show.startsWith(LINES.leavePartly.show));
});

test("saying the answer back does not count", async () => {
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
