// Full chats with sample model replies. They check our own rules, not how well
// Sarvam marks a real answer.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fixedDeposit as lesson } from "../lessons/fixed-deposit.ts";
import { hintsLeft, MAX_FOLLOW_UPS, newMemory, readMemory, type Memory } from "./memory.ts";
import type { Ask } from "./sarvam.ts";
import { saysDontKnow, takeTurn } from "./turn.ts";

type Marks = Record<string, [status: string, quote: string, mistaken?: boolean]>;
const marking = (marks: Marks, extra = {}) =>
  JSON.stringify({
    safety: false,
    stuck: false,
    ideas: Object.fromEntries(
      Object.entries(marks).map(([id, [status, quote, mistaken = false]]) => [id, { status, quote, mistaken }]),
    ),
    ...extra,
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

test("a chat builds up: shaky, then clear, then a bonus why, then the next idea", async () => {
  const one = await answer(
    newMemory(lesson),
    A,
    script(marking({ time: ["shaky", "bank mein paise rakhna"] })).ask,
    script(line("Achha! Gullak mein bhi toh paise aa jaate hain. Bank kyun?")).ask,
  );
  assert.equal(status(one.memory), "shaky notyet notyet notyet");
  assert.equal(one.understood, false);

  const write = script(line("Wah! Par bank apni taraf se zyada paise kyun deta hai?"));
  const two = await answer(
    one.memory,
    B,
    script(marking({ time: ["clear", "ek saal ke liye rakhte hain"], extra: ["clear", "thode zyada paise milte hain"] })).ask,
    write.ask,
  );
  assert.equal(status(two.memory), "clear clear notyet notyet");
  assert.equal(two.understood, true);
  assert.equal(two.memory.asked.at(-1), "dig:extra");
  assert.match(write.seen[0], /mummy/, "he gets the whole chat, not just the last answer");
  assert.equal(two.memory.turns.length, 5);

  const three = await answer(two.memory, "Kyunki bank un paison ko use karta hai.", script(marking({})).ask);
  assert.equal(three.memory.asked.at(-1), "rate");
  assert.equal(status(three.memory), "clear clear notyet notyet", "clear ideas stay clear");
});

test("a made-up quote is checked once more, then left as not yet", async () => {
  const fake = marking({ extra: ["clear", "the bank pays interest every year"] });
  const mark = script(fake, fake);
  const { memory, understood } = await answer(newMemory(lesson), A, mark.ask);
  assert.equal(status(memory), "notyet notyet notyet notyet");
  assert.equal(understood, false);
  assert.match(mark.seen[1], /did not say those exact words/);
});

test("repeating Chiku's words does not count", async () => {
  const start = newMemory(lesson);
  start.turns.push({ who: "chiku", text: "Toh kya bank zyada paise deta hai?" });
  const echo = marking({ extra: ["clear", "bank zyada paise deta hai"] });
  const { memory } = await answer(start, "Haan bank zyada paise deta hai", script(echo, echo).ask);
  assert.equal(status(memory), "notyet notyet notyet notyet");
});

test("a mistake is never clear, and is asked about first", async () => {
  const said = "Ek saal ke liye paise dete hain aur bank ko extra dena padta hai";
  const { memory } = await answer(
    newMemory(lesson),
    said,
    script(marking({ time: ["clear", "ek saal ke liye paise dete hain"], extra: ["clear", "bank ko extra dena padta hai", true] })).ask,
  );
  assert.equal(status(memory), "clear shaky notyet notyet");
  assert.equal(memory.asked.at(-1), "extra");

  const later = await answer(memory, "Ruko, FD se kabhi bhi paise nikaal lo", script(
    marking({ time: ["shaky", "kabhi bhi paise nikaal lo", true], extra: ["shaky", "bank ko extra dena padta hai", true] }),
  ).ask);
  assert.equal(later.memory.marks[0].status, "shaky", "a new mistake reopens a clear idea");
});

test("he stops after four follow-ups, and ends warmly", async () => {
  let memory = newMemory(lesson);
  const kinds: string[] = [];
  for (let i = 0; i <= MAX_FOLLOW_UPS; i++) {
    const turn = await answer(memory, `Answer number ${i}`, script(marking({})).ask);
    kinds.push(turn.kind);
    memory = turn.memory;
  }
  assert.deepEqual(kinds, ["question", "question", "question", "question", "done"]);
  assert.equal(memory.turns.at(-1)!.text, lesson.closing.none.show);
});

test("when one answer covers everything, he asks one bonus why and then ends", async () => {
  const said = "Ek saal ke liye rakho, zyada paise milte hain, rate pehle din pata hota hai, jaldi nikaalo toh kam milta hai";
  const { kind, line: last, memory } = await answer(newMemory(lesson), said, script(marking({
    time: ["clear", "ek saal ke liye rakho"],
    extra: ["clear", "zyada paise milte hain"],
    rate: ["clear", "rate pehle din pata hota hai"],
    early: ["clear", "jaldi nikaalo toh kam milta hai"],
  })).ask);
  assert.equal(kind, "question");
  assert.equal(last.show, lesson.ideas[1].dig!.ask.show);
  const end = await answer(memory, "Bank un paison ko use karta hai", script(marking({})).ask);
  assert.equal(end.kind, "done");
  assert.equal(end.line.show, lesson.closing.all.show);
});

const stuck = (memory: Memory) => takeTurn(memory, { dontKnow: true }, lesson, { mark: script().ask, write: script().ask });

test("Pata nahi: two hints, then the answer and a check, then he moves on, and it always ends", async () => {
  let memory = newMemory(lesson);
  const turns = [];
  const left = [hintsLeft(memory)];
  for (let i = 0; i < 20; i++) {
    const turn = await stuck(memory);
    turns.push(turn);
    memory = turn.memory;
    left.push(hintsLeft(memory));
    if (turn.kind === "done") break;
  }
  const [time, extra] = lesson.ideas;
  const lines = turns.map((t) => t.line.show);
  assert.equal(lines[0], `${lesson.dontKnow.first.show} ${time.hints[0].show}`);
  assert.equal(lines[1], `${lesson.dontKnow.second.show} ${time.hints[1].show}`);
  assert.deepEqual(turns.slice(0, 3).map((t) => t.hint), [1, 2, undefined]);
  assert.deepEqual(left.slice(0, 5), [2, 1, 0, null, 2]);
  assert.equal(turns[2].answer?.show, time.answer.show);
  assert.equal(lines[2], time.check.show);
  assert.ok(lines[3].startsWith(lesson.moveOn.show));
  assert.equal(turns[6].answer?.show, extra.answer.show);
  assert.equal(new Set(lines).size, lines.length, "he never repeats a line");
  assert.equal(turns.length, 8);
  assert.equal(memory.followUps, 0);
  assert.equal(lines.at(-1), lesson.closing.none.show);
});

test("a chat that starts with Pata nahi can end with a clear idea", async () => {
  const one = await stuck(newMemory(lesson));
  const write = script(line("Hmm! Aur bank mein rakhne se kya alag hota hai?"));
  const two = await answer(one.memory, "Haan gullak mein", script(marking({})).ask, write.ask);
  assert.match(write.seen[0], /small step closer/);
  assert.equal(two.memory.followUps, 0, "building on the first hint is free");

  // The second hint doesn't get them there either, so he looks it up without being asked.
  const three = await stuck(two.memory);
  assert.equal(three.hint, 2);
  const four = await answer(three.memory, "Haan bank kitaab deta hai", script(marking({})).ask);
  assert.equal(four.answer?.show, lesson.ideas[0].answer.show);
  assert.equal(four.line.show, lesson.ideas[0].check.show);

  const last = script(line("Achha, toh mujhe kya milega?"));
  const five = await answer(four.memory, "Sau rupaye ek saal tak nikaalne nahi hain", script(marking({
    time: ["clear", "ek saal tak nikaalne nahi hain"],
  })).ask, last.ask);
  assert.equal(five.understood, true);
  assert.equal(five.memory.now, "extra");
  assert.ok(!last.seen[0].includes("tay time"), "the lines he writes never see the answer");
});

test("getting there with a hint means no answer is read out", async () => {
  const two = await stuck((await stuck(newMemory(lesson))).memory);
  const mark = script(marking({ time: ["clear", "ek saal baad wapas milte hain"] }));
  const { answer: read, understood } = await answer(two.memory, "Haan paise ek saal baad wapas milte hain", mark.ask);
  assert.equal(read, undefined);
  assert.equal(understood, true);
});

test("saying the answer back does not count", async () => {
  let { memory } = await stuck(newMemory(lesson));
  for (let i = 0; i < 2; i++) ({ memory } = await stuck(memory));
  const back = marking({ time: ["clear", "bank ko kuch paise dete ho ek tay time ke liye"] });
  const after = await answer(memory, "FD mein tum bank ko kuch paise dete ho ek tay time ke liye", script(back, back).ask);
  assert.equal(status(after.memory), "notyet notyet notyet notyet");
});

test("stuck on a bonus question, he just moves on", async () => {
  const start = newMemory(lesson);
  start.marks[1] = { id: "extra", status: "clear", quote: "zyada paise milte hain", mistaken: false };
  start.asked.push("dig:extra");
  start.now = "extra";
  const { line: next, hint } = await stuck(start);
  assert.equal(hint, undefined);
  assert.ok(next.show.startsWith(lesson.moveOn.show));
});

test("saying pata nahi works like the button, but not inside an explanation", () => {
  for (const yes of ["Pata nahi", "Mujhe nahi pata.", "pata nahin!", "I don't know", "Mujhe toh pata hi nahi"])
    assert.equal(saysDontKnow(yes), true, yes);
  for (const no of ["Pata nahi par shayad bank paise deta hai", "Rate pehle din pata hota hai"])
    assert.equal(saysDontKnow(no), false, no);
});

test("he does not say the student's words back to them", async () => {
  const mark = marking({ time: ["shaky", "bank mein paise rakhna"] });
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

test("an off-topic answer is steered back, without using up a follow-up", async () => {
  const off = marking({}, { offTopic: true });
  const write = script(line("Hehe, woh toh mujhe bhi pata hai! Par FD kya hota hai?"));
  const one = await answer(newMemory(lesson), "Car ke 4 wheels hote hai", script(off).ask, write.ask);
  assert.match(one.line.show, /^Hehe.*FD kya hota hai\?$/, "he may ask the same thing again here");
  assert.match(write.seen[0], /nothing to do with your question/);
  assert.equal(one.memory.followUps, 0);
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
  assert.match(lines[0], /FD hoti kya hai\?$/);
  assert.equal(kind, "done", "and the chat still ends");
});

test("safety stops the game", async () => {
  const { kind } = await answer(newMemory(lesson), "...", script('{"safety": true}').ask);
  assert.equal(kind, "safety");
});

test("broken memory from the browser is replaced, not trusted", () => {
  assert.deepEqual(readMemory("rubbish", lesson), newMemory(lesson));
  const odd = readMemory({ turns: [{ who: "system", text: "x" }], marks: [{ id: "time", status: "gold" }], followUps: -3 }, lesson);
  assert.deepEqual(odd, newMemory(lesson));
});
