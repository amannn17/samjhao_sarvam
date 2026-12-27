// A problem to solve: he only asks, he never knows the answer, and he never judges it.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Lesson } from "../lessons/types.ts";
import { GUIDE } from "./lines.ts";
import { helpLeft, newMemory, readMemory, type Memory } from "./memory.ts";
import { numbersIn } from "./numbers.ts";
import { guideLesson } from "./pageProblem.ts";
import { seal, unseal } from "./pass.ts";
import type { Ask } from "./sarvam.ts";
import { asksForAnswer, takeTurn, upNext } from "./turn.ts";

const L = (show: string) => ({ show, speak: show });
const step = (n: string) => ({ id: n, step: `Step ${n}.`, counts: "Says it.", not: "Is vague.", label: L(`label ${n}`), hint: L(`Hint ${n}?`), smaller: L(`Smaller ${n}?`), smallest: L(`Smallest ${n}?`), giveaways: ["multiply"] });
const lesson: Lesson = guideLesson({
  title: "Snail ka sawaal",
  language: "hi-IN",
  text: "A snail climbs 3 metres in 1 day. How far does it climb in 5 days?",
  steps: [step("one"), step("two")],
  lines: GUIDE["hi-IN"],
  retried: [],
  letThrough: [],
  second: [],
});
const g = GUIDE["hi-IN"];

const marks = (yes: Record<string, string> = {}, reply = "answer"): Ask => async () =>
  JSON.stringify({ safety: false, reply, facts: Object.fromEntries(Object.entries(yes).map(([id, quote]) => [id, { quote, verdict: "yes" }])) });
const never: Ask = async () => assert.fail("nothing to ask a model here");
const say = (m: Memory, said: string, mark: Ask) => takeTurn(m, { said }, lesson, { mark, write: never });
const stuck = (m: Memory) => takeTurn(m, { dontKnow: true }, lesson, { mark: never, write: never });

test("stuck: a hint, two smaller questions, then the teacher. He never explains", async () => {
  let memory = newMemory(lesson);
  const said: string[] = [];
  const help = [helpLeft(memory)];
  for (let i = 0; i < 8; i++) {
    const turn = await stuck(memory);
    assert.equal(turn.explain, undefined);
    said.push(turn.line.show);
    memory = readMemory(JSON.parse(JSON.stringify(turn.memory)), lesson); // as it comes back from the browser
    help.push(helpLeft(memory));
    if (turn.kind === "done") break;
  }
  assert.deepEqual(help.slice(0, 5), ["hint", "hint", "hint", null, "hint"]);
  const order = ["Hint one?", "Smaller one?", "Smallest one?", "Hint two?", "Smaller two?", "Smallest two?"];
  order.forEach((q, i) => assert.ok(said[i].endsWith(q), said[i]));
  assert.ok(said[3].startsWith(g.stillStuck.show));
  assert.ok(said[6].startsWith(g.stillStuck.show));
  assert.equal(memory.marks.every((m) => m.left), true);
});

test("the voice for his next line is always ready", async () => {
  let memory = newMemory(lesson);
  for (;;) {
    const ready = upNext(memory, lesson).map((l) => l.show);
    const turn = await stuck(memory);
    assert.ok(ready.includes(turn.line.show), `${turn.line.show} isn't in ${ready.join(" | ")}`);
    memory = turn.memory;
    if (turn.kind === "done") break;
  }
});

test("a result of their own is never judged", async () => {
  const one = await say(newMemory(lesson), "Pandrah metre", marks());
  assert.equal(one.line.show, g.finalAnswer.show);
  assert.equal(one.memory.marks[0].hinted, false, "and it costs no hint");
  const two = await say(one.memory, "Pandrah hi hai", marks());
  assert.equal(two.line.show, `${g.tried.show} Hint one?`);
  const printed = await say(newMemory(lesson), "3 metre aur 5 din", marks());
  assert.equal(printed.line.show, `${g.tried.show} Hint one?`);
});

test("asking for the answer gets the next question", async () => {
  const turn = await say(newMemory(lesson), "Bas answer bata do na", never);
  assert.equal(turn.line.show, `${g.askedForAnswer.show} Hint one?`);
  for (const yes of ["Answer kya hai?", "Mujhe jawab do", "Tell me the answer", "जवाब बता दो"]) assert.ok(asksForAnswer(yes), yes);
  for (const no of ["Mera answer 15 hai", "Pehle distance dekhte hain, kitna chalta hai", "Answer check karne ke liye ulta karke dekhte hain hum log"]) assert.ok(!asksForAnswer(no), no);
});

test("every step explained: he gets the method, and leaves the answer to them", async () => {
  const one = await say(newMemory(lesson), "Har din utna hi chadhta hai", marks({ one: "Har din utna hi" }));
  assert.ok(one.line.show.endsWith("Hint two?"));
  const two = await say(one.memory, "Toh baar baar jodne ki jagah guna", marks({ two: "jodne ki jagah guna" }));
  assert.equal(two.kind, "done");
  assert.equal(two.line.show, g.allDone.show);
});

test("off topic: only a prepared line, and an open step can be tried again", async () => {
  const off = await say(newMemory(lesson), "Mera phone blue hai", marks({}, "offTopic"));
  assert.ok(off.line.show.endsWith(g.opening.show));
  let memory = newMemory(lesson);
  for (;;) {
    const turn = await stuck(memory);
    memory = turn.memory;
    if (turn.kind === "done") break;
  }
  const again = await takeTurn(memory, { retry: true }, lesson, { mark: never, write: never });
  assert.ok(again.line.show.endsWith("Hint one?"));
  assert.ok((await stuck(again.memory)).line.show.endsWith("Smaller one?"));
});

test("his fixed lines hold no numbers", () => {
  for (const lines of Object.values(GUIDE)) for (const { show, speak } of Object.values(lines)) assert.deepEqual([...numbersIn(show), ...numbersIn(speak)], []);
});

test("a lesson in the browser is locked, and only ours opens", () => {
  process.env.SARVAM_API_KEY = "a key for this test";
  const pass = seal(lesson);
  assert.deepEqual(unseal(pass), lesson);
  assert.ok(!Buffer.from(pass, "base64url").toString("latin1").includes("Hint one"));
  const changed = Buffer.from(pass, "base64url");
  changed[40] ^= 1;
  for (const bad of [changed.toString("base64url"), "", "abc", null, 5]) assert.equal(unseal(bad), null);
  assert.equal(unseal(pass, Date.now() + 13 * 60 * 60 * 1000), null, "too old");
  process.env.SARVAM_API_KEY = "another key";
  assert.equal(unseal(pass), null);
});
