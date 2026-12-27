import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange, drawingProblem } from "./layouts.ts";
import { EXAMPLE, flat, lessonFrom, readIdea, type PageLesson } from "./pageLesson.ts";
import { onPage, pageText } from "./pageTools.ts";
import type { Ask, Message } from "./sarvam.ts";

// Written for this test, not copied from any book
const PAGE = `How plants make food. Green leaves catch sunlight with a green substance called chlorophyll.
The roots take in water from the soil and send it up to the leaves. Tiny holes in the leaves let in a gas called carbon dioxide from the air.
The leaf uses sunlight to turn water and carbon dioxide into sugar, which is the food of the plant. It gives out oxygen.`;
const same = (text: string) => ({ show: text, speak: text });

const fact = (quote: string, term: string, giveaways: string[]) => ({
  quote, fact: "One plain claim.", counts: "Says it.", not: "Does not say it.", curious: "how a plant eats", term, giveaways,
});
const plan = {
  kind: "idea",
  has_problem: false,
  why_not: "",
  title: { show: "Plant food", speak: "Plant food" },
  layout: "steps",
  facts: [
    fact("Green leaves catch sunlight with a green substance called chlorophyll", "chlorophyll", ["sunlight", "dhoop", "धूप"]),
    fact("The roots take in water from the soil", "", ["water", "paani", "पानी"]),
    fact("The leaf uses sunlight to turn water and carbon dioxide into sugar", "", ["sugar", "plant food"]),
  ],
};
const lines = {
  label: { show: "patte kya karte hain?", speak: "पत्ते क्या करते हैं?" },
  hint: { show: "Solar panel chhat par kyun lagate hain? Patte mein?", speak: "Solar panel छत पर क्यों लगाते हैं?" },
  tell: { show: "Patte dhoop pakadte hain.", speak: "पत्ते धूप पकड़ते हैं।" },
  check: { show: "Paudha andhere kamre mein rakha. Kya hoga?", speak: "पौधा अँधेरे कमरे में रखा। क्या होगा?" },
  easy: { show: "Drawing mein patte ke upar kya hai?", speak: "Drawing में पत्ते के ऊपर क्या है?" },
  answer: { show: "Woh murjha jayega.", speak: "वह मुरझा जाएगा।" },
  term_line: { show: "Ise chlorophyll kehte hain.", speak: "इसे chlorophyll कहते हैं।" },
  sketch: [{ icon: "sun", words: "", arrow: false, red: true }, { icon: "", words: "", arrow: true, red: false }, { icon: "plant", words: "Patta", arrow: false, red: false }],
};
const good = { ...lines, hint: { show: "Solar panel chhat par kyun lagate hain?", speak: "Solar panel छत पर क्यों लगाते हैं?" } };

/** The same lines for every fact that was asked for. */
const parts = (messages: Message[], made: unknown) =>
  JSON.stringify({ parts: JSON.parse(messages[1].content).write_for.map(({ id }: { id: string }) => ({ ...(made as object), id })) });

/** Answers in order: first the plans, then the lines. */
function fake(plans: unknown[], written: unknown[]) {
  const asked: string[] = [];
  const ask: Ask = async (messages, { job }) => {
    asked.push(job!);
    const isPlan = job!.startsWith("plan");
    const from = isPlan ? plans : written;
    const next = from.length > 1 ? from.shift() : from[0];
    return isPlan ? JSON.stringify(next) : parts(messages, next);
  };
  return { ask, asked };
}
/** A second reader that finds nothing. */
const fine: Ask = async () => JSON.stringify({ problems: [] });
const soon = () => Date.now() + 60_000;

test("a page becomes a lesson that the chat can use", async () => {
  const { ask, asked } = fake([plan], [good]);
  const { lesson, quotes, retried } = (await lessonFrom(PAGE, "hi-IN", ask, fine, soon())) as PageLesson;
  assert.deepEqual(asked, ["plan-page", "parts"]);
  assert.equal(lesson.ideas.length, 3);
  assert.equal(lesson.opening.show, "Plant food! Yeh kya hota hai? Samjhao na!");
  assert.equal(lesson.ideas[0].term?.name, "Chlorophyll");
  assert.equal(lesson.ideas[1].term, undefined);
  assert.equal(lesson.ideas[0].label.show, "patte kya karte hain"); // the notebook adds the "?"
  assert.ok(!lesson.giveaways[2].includes("plant food")); // he says the title himself
  assert.ok(lesson.giveaways[0].includes("chlorophyll"));
  assert.ok(!lesson.listenFor.includes("chlorophyll"));
  assert.match(quotes.f2, /roots/);
  assert.deepEqual(retried, []);
  assert.equal(drawingProblem(arrange(lesson)), null);
});

test("a fact that isn't on the page is sent back, and then refused", async () => {
  const made = structuredClone(plan);
  made.facts[1].quote = "Plants sleep at night and dream about the monsoon rain";
  const fixed = fake([made, plan], [good]);
  const result = await lessonFrom(PAGE, "hi-IN", fixed.ask, fine, soon());
  assert.ok("lesson" in result && result.retried[0].includes("not on the page"));
  // The fourth fact is never right, so the lesson goes on without it
  const four = { ...plan, facts: [...plan.facts, made.facts[1]] };
  const three = await lessonFrom(PAGE, "hi-IN", fake([four], [good]).ask, fine, soon());
  assert.ok("lesson" in three && three.lesson.ideas.length === 3 && three.leftOut[0].startsWith("f4"));
  // With too few such facts, he starts again from the concept instead of asking for another page
  const most = structuredClone(made);
  most.facts[2].quote = made.facts[1].quote;
  const concept = await lessonFrom(PAGE, "hi-IN", fake([most], [good]).ask, fine, soon());
  assert.ok("lesson" in concept && concept.from === "concept" && !concept.quotes.f2 && concept.quotes.f1);
});

test("lines that break Chiku's rules are refused", async () => {
  const broken: [object, RegExp][] = [
    [{ hint: lines.hint }, /only question/],
    [{ tell: same("speak") }, /"tell": it is empty/],
  ];
  for (const [change, why] of broken) {
    const result = await lessonFrom(PAGE, "hi-IN", fake([plan], [{ ...good, ...change }]).ask, fine, soon());
    assert.ok("problem" in result && result.details.some((d) => why.test(d)), `${why}: ${JSON.stringify(result).slice(0, 300)}`);
  }
});

test("anything else that breaks a rule gets a simple line in its place", async () => {
  const broken: [object, RegExp][] = [
    [{ check: { show: "Yeh galat hai kya?", speak: "यह गलत है क्या?" } }, /wrong/],
    [{ check: { show: "पौधा कहाँ है?", speak: "पौधा कहाँ है?" } }, /English letters/],
    [{ easy: { show: `${"ek ".repeat(20)}kya?`, speak: "एक क्या?" } }, /at most 14 words/],
    [{ sketch: [{ icon: "dragon", words: "", arrow: false, red: false }] }, /"sketch": it is empty/],
    [{ sketch: Array(5).fill(lines.sketch[0]) }, /at most 4 pieces/],
    [{ sketch: [lines.sketch[1]] }, /needs an icon or words/],
    [{ sketch: [{ icon: "sun", words: "A very long label that never fits", arrow: false, red: true }] }, /too long|doesn't fit/],
    [{ easy: same("speak"), answer: same(""), term_line: same("speak") }, /"answer": it is empty/],
  ];
  for (const [change, why] of broken) {
    const result = await lessonFrom(PAGE, "hi-IN", fake([plan], [{ ...good, ...change }]).ask, fine, soon());
    assert.ok("lesson" in result && result.lesson.ideas.length === 3 && result.letThrough.some((d) => why.test(d)), `${why}: ${JSON.stringify(result).slice(0, 300)}`);
    assert.equal(drawingProblem(arrange(result.lesson)), null);
    for (const i of result.lesson.ideas) {
      for (const l of [i.label, i.hint, i.tell, i.check, i.easy, i.answer]) assert.ok(l.show && l.speak && !/galat|speak$/.test(l.show), JSON.stringify(i));
      assert.notEqual(i.check.show, i.easy.show);
    }
  }
});

test("a blank to fill in is an answer too, even if the page is taught as an idea", async () => {
  const BLANKS = "Rani draws one small line for every bird she sees. Every group of 5 gets a bar across it. Crows _______ Parrots _______";
  const own = { ...plan, facts: plan.facts.map((f) => ({ ...f, quote: "Rani draws one small line for every bird she sees" })) };
  const leak = { ...good, tell: { show: "Rani ne 13 crows dekhe.", speak: "रानी ने तेरह crows देखे।" } };
  const result = await lessonFrom(BLANKS, "hi-IN", fake([{ kind: "question", has_problem: true }, own], [leak]).ask, fine, soon());
  assert.ok("problem" in result && result.details.some((d) => d.includes("could be the answer")));
});

test("a flat answer is read the same way, and an empty form is asked for afresh", async () => {
  const form = Object.fromEntries(Object.keys(flat(good, "hi-IN")).map((k) => [k, k === "sketch" ? [] : "speak"]));
  const lengths: number[] = [];
  const ask: Ask = async (messages, { job }) => {
    if (job!.startsWith("plan")) return JSON.stringify(plan);
    lengths.push(messages.length);
    return parts(messages, lengths.length === 1 ? form : flat(good, "hi-IN"));
  };
  const result = await lessonFrom(PAGE, "hi-IN", ask, fine, soon());
  assert.ok("lesson" in result && result.letThrough.length === 0);
  assert.equal(result.lesson.ideas[0].hint.speak, good.hint.speak);
  assert.deepEqual(lengths, [2, 2]);
});

test("if writing it again goes wrong, the first one stays", async () => {
  const two = { ...plan, facts: plan.facts.slice(0, 2) };
  let written = 0;
  const ask: Ask = async (messages, { job }) => (job!.startsWith("plan") ? JSON.stringify(two) : parts(messages, ++written === 1 ? good : names));
  const result = await lessonFrom(PAGE, "hi-IN", ask, reader([{ id: "f2", line: "hint", why: "It doesn't help." }]), soon());
  assert.ok("lesson" in result && result.lesson.ideas.length === 2 && result.letThrough.some((l) => l.includes("doesn't help")));
});

test("a fact whose hint gives it away is left out", async () => {
  const hint = { show: "Patte dhoop mein kya karte hain?", speak: "पत्ते धूप में क्या करते हैं?" };
  const result = await lessonFrom(PAGE, "hi-IN", fake([plan], [{ ...good, hint }]).ask, fine, soon());
  assert.ok("lesson" in result && result.leftOut.some((d) => /^f1 .*"dhoop" gives the answer away/.test(d)));
  assert.deepEqual(result.lesson.ideas.map((i) => i.id), ["f2", "f3"]);
  // After he has explained it all, the same slip in his question is no reason to lose the fact
  const check = await lessonFrom(PAGE, "hi-IN", fake([plan], [{ ...good, check: hint }]).ask, fine, soon());
  assert.ok("lesson" in check && check.lesson.ideas.length === 3 && check.letThrough.length === 1);
});

test("a short page, such as a definition, is enough with two facts", async () => {
  const two = { ...plan, facts: plan.facts.slice(0, 2) };
  const result = await lessonFrom(PAGE, "hi-IN", fake([two], [good]).ask, fine, soon());
  assert.ok("lesson" in result && result.from === "page" && result.lesson.ideas.length === 2);
  assert.equal(drawingProblem(arrange(result.lesson)), null);
  const one = await lessonFrom(PAGE, "hi-IN", fake([{ ...plan, facts: plan.facts.slice(0, 1) }], [good]).ask, fine, soon());
  assert.ok("problem" in one && one.details.some((d) => d.includes("2 to 4")));
});

// What the second real page came back with, in three tries: English lines that are a little too long,
// then only the word "speak", then lines with other slips
const english = { ...good, hint: same("Hint: Think of walking around your garden. What do you do to find the length of the whole path?"), check: same("If you have a shape with five straight sides, how would you find its perimeter?") };
const names = Object.fromEntries(Object.keys(lines).map((k) => [k, k === "sketch" ? [] : same("speak")]));

test("good lines from every try are put together", async () => {
  const two = { ...plan, facts: plan.facts.slice(0, 2) };
  let tries = 0;
  const ask: Ask = async (messages, { job }) => {
    if (job!.startsWith("plan")) return JSON.stringify(two);
    return parts(messages, [{ ...english, tell: same("speak") }, names, { ...names, hint: good.hint, tell: good.tell, check: good.check, answer: good.answer }][tries++]);
  };
  const result = await lessonFrom(PAGE, "hi-IN", ask, fine, soon());
  assert.equal(tries, 3);
  assert.ok("lesson" in result && result.from === "page" && result.lesson.ideas.length === 2, JSON.stringify(result).slice(0, 400));
  assert.deepEqual(result.letThrough, []);
  assert.equal(result.lesson.ideas[0].hint.show, good.hint.show);
  assert.equal(result.lesson.ideas[0].tell.show, lines.tell.show);
});

test("a line that is only a little too long, or in English, doesn't cost the lesson", async () => {
  const result = await lessonFrom(PAGE, "hi-IN", fake([{ ...plan, facts: plan.facts.slice(0, 2) }], [english]).ask, fine, soon());
  assert.ok("lesson" in result && result.letThrough.length > 0 && result.retried.length > 0);
  assert.ok(result.lesson.ideas[0].hint.show.startsWith("Think of"));
  const empty = await lessonFrom(PAGE, "hi-IN", fake([plan], [names]).ask, fine, soon());
  assert.ok("problem" in empty && empty.problem === "failed_checks");
});

test("the examples we give Sarvam pass our own checks", () => {
  for (const language of ["hi-IN", "en-IN"] as const) {
    const title = { show: "Evaporation", speak: "Evaporation" };
    const one = { ...plan.facts[0], id: "f1", term: "vapour", giveaways: ["vapour", "bhaap", "भाप"] };
    const read = readIdea(JSON.stringify(EXAMPLE[language]), one, { hasProblem: false, title, layout: "steps", facts: [one] }, language);
    // The only thing wrong with it is that it is the example
    assert.deepEqual([read?.problems.filter((p) => !p.includes("this is the example")), read?.small], [[], []]);
    assert.equal(read?.problems.length, 7);
  }
});

test("a short page is not lost over a question that the second reader doesn't like", async () => {
  const two = { ...plan, facts: plan.facts.slice(0, 2) };
  const dull = { id: "f1", line: "hint", why: "It is dull." };
  const kept = await lessonFrom(PAGE, "hi-IN", fake([two], [good]).ask, reader([dull], [dull]), soon());
  assert.ok("lesson" in kept && kept.lesson.ideas.length === 2 && kept.letThrough.some((l) => l.includes("It is dull")));
  const untrue = { id: "f1", line: "tell", why: "Not true." };
  const lost = await lessonFrom(PAGE, "hi-IN", fake([two], [good]).ask, reader([untrue], [untrue], [untrue], [untrue]), soon());
  assert.ok("problem" in lost);
});

test("small slips don't cost the lesson", async () => {
  // What stopped the first real page: what he wonders about held the answer
  const curious = structuredClone(plan);
  curious.facts[1].curious = "where the water comes from";
  const result = await lessonFrom(PAGE, "hi-IN", fake([curious], [good]).ask, fine, soon());
  assert.ok("lesson" in result);
  assert.match(result.lesson.ideas[1].curious, /patte kya karte hain\?/);
  assert.equal(result.lesson.ideas[0].curious, "how a plant eats");

  // A hint with a word from another fact is sent back, and then let through. Its own fact's word never is.
  const hint = { show: "Kya paani bhi chahiye?", speak: "क्या पानी भी चाहिए?" };
  const other = await lessonFrom(PAGE, "hi-IN", fake([{ ...plan, facts: [plan.facts[0], plan.facts[2], plan.facts[1]] }], [{ ...good, hint }]).ask, fine, soon());
  assert.ok("lesson" in other && other.lesson.ideas.length === 2 && other.leftOut.every((d) => d.startsWith("f3")));
  const twoWater = structuredClone(plan);
  twoWater.facts.push({ ...plan.facts[1], giveaways: ["soil", "mitti"] });
  const kept = await lessonFrom(PAGE, "hi-IN", fake([twoWater], [{ ...good, hint }]).ask, fine, soon());
  assert.ok("lesson" in kept && kept.lesson.ideas.length === 3 && kept.letThrough.length === 3 && kept.leftOut.length === 1);
});

test("the best try is kept if there is no time for another", async () => {
  let asked = 0;
  const ask: Ask = async (messages, { job }) => {
    if (job!.startsWith("plan")) return JSON.stringify(plan);
    if (++asked > 1) throw new Error("busy");
    return parts(messages, { ...good, hint: { show: "Kya soil bhi chahiye?", speak: "क्या soil भी चाहिए?" } });
  };
  const result = await lessonFrom(PAGE, "hi-IN", ask, fine, soon());
  assert.ok("lesson" in result);
});

test("a page with nothing to explain gets no lesson", async () => {
  const few = await lessonFrom("4", "hi-IN", fake([plan], [good]).ask, fine, soon());
  assert.ok("problem" in few && few.problem === "few_words");
  const poem = await lessonFrom(PAGE, "hi-IN", fake([{ kind: "none", why_not: "a poem" }], [good]).ask, fine, soon());
  assert.ok("problem" in poem && poem.problem === "not_a_lesson" && poem.details[0] === "a poem");
  const odd = await lessonFrom(PAGE, "hi-IN", fake(["not a plan"], [good]).ask, fine, soon());
  assert.ok("problem" in odd && odd.problem === "failed_checks");
});

test("a quote may differ a little from what the machine read, but not much", () => {
  assert.ok(onPage("the roots take in water, from the soil", PAGE));
  assert.ok(onPage("The roots take in water from the soil and send it to the leaves", PAGE));
  assert.ok(!onPage("The roots give out water to the soil when it rains", PAGE));
  assert.ok(!onPage("the roots", PAGE));
});

test("only the page's own words are used", () => {
  const blocks = [
    { text: "Science 104", layout_tag: "header" },
    { text: "Plants <b>eat</b>", layout_tag: "paragraph" },
    { text: "A photo of a girl", layout_tag: "image" },
    { text: "12", layout_tag: "page-number" },
  ];
  assert.equal(pageText(blocks), "Plants eat");
});

/** A second reader that gives these answers in order, and then finds nothing. */
const reader = (...answers: object[][]): Ask => async () => JSON.stringify({ problems: answers.shift() ?? [] });

test("what the second reader finds is written again, or left out", async () => {
  const leak = { id: "f1", line: "hint", why: "The hint gives it away." };
  const fixed = await lessonFrom(PAGE, "hi-IN", fake([plan], [good]).ask, reader([leak]), soon());
  assert.ok("lesson" in fixed && fixed.lesson.ideas.length === 3 && fixed.second?.length === 1);
  const never = await lessonFrom(PAGE, "hi-IN", fake([plan], [good]).ask, reader([leak], [leak]), soon());
  assert.ok("lesson" in never && never.lesson.ideas.length === 2 && never.leftOut.some((d) => d.includes("gives it away")));
  const untrue = await lessonFrom(PAGE, "hi-IN", fake([plan], [good]).ask, reader([{ id: "f2", line: "fact", why: "Not true." }], [{ id: "f2", line: "fact", why: "Not true." }]), soon());
  assert.ok("lesson" in untrue && !untrue.lesson.ideas.some((i) => i.id === "f2") && untrue.leftOut.some((d) => d.startsWith("f2")));
  // It must point at something real
  const odd = await lessonFrom(PAGE, "hi-IN", fake([plan], [good]).ask, reader([{ id: "f9", line: "hint", why: "?" }]), soon());
  assert.ok("lesson" in odd && odd.second?.length === 0);
  // If it can't be asked, that is said
  const away = await lessonFrom(PAGE, "hi-IN", fake([plan], [good]).ask, async () => Promise.reject(new Error("busy")), soon());
  assert.ok("lesson" in away && away.second === null);
});

test("a page that only asks a question is enough for a lesson", async () => {
  const QUESTION = "Why do plants need sunlight?";
  const ask = { ...plan, kind: "question" };
  const own = { ...ask, facts: plan.facts.map((f) => ({ ...f, quote: "Why do plants need sunlight?" })) };
  const { ask: send, asked } = fake([ask, own], [good]);
  const result = await lessonFrom(QUESTION, "hi-IN", send, fine, soon());
  assert.ok("lesson" in result && result.from === "concept");
  assert.deepEqual(asked.slice(0, 2), ["plan-page", "plan-concept"]);
  assert.equal(result.quotes.f1, QUESTION);

  // Nothing on the page backs these facts, so without the second reader there is no lesson
  const alone = await lessonFrom(QUESTION, "hi-IN", fake([ask, own], [good]).ask, async () => Promise.reject(new Error("busy")), soon());
  assert.ok("problem" in alone && alone.details.some((d) => d.includes("second reader could not be asked")));
  // They must start from something on the page
  const else_ = { ...own, facts: own.facts.map((f) => ({ ...f, quote: "How do rockets fly to the moon?" })) };
  const other = await lessonFrom(QUESTION, "hi-IN", fake([ask, else_], [good]).ask, fine, soon());
  assert.ok("problem" in other && other.problem === "failed_checks");
});

test("a part that is missing is asked for again, and the others are kept", async () => {
  let asked = 0;
  const ask: Ask = async (messages, { job }) => {
    if (job!.startsWith("plan")) return JSON.stringify(plan);
    const all = JSON.parse(parts(messages, good)).parts;
    return JSON.stringify({ parts: ++asked === 1 ? all.slice(0, 2) : all.slice(2) });
  };
  const result = await lessonFrom(PAGE, "hi-IN", ask, fine, soon());
  assert.ok("lesson" in result && result.lesson.ideas.length === 3 && asked === 2);
  assert.ok(result.retried[0].startsWith("f3 is missing"));
});

test("if Sarvam is busy, it is asked again after a short wait, but not without credits", async () => {
  const busy = (status: number) => Object.assign(new Error("busy"), { code: "busy", status });
  let asked = 0;
  const { ask } = fake([plan], [good]);
  const result = await lessonFrom(PAGE, "hi-IN", async (...x) => (++asked === 1 ? Promise.reject(busy(429)) : ask(...x)), fine, soon());
  assert.ok("lesson" in result && asked === 3);
  asked = 0;
  await assert.rejects(lessonFrom(PAGE, "hi-IN", async () => (asked++, Promise.reject(busy(402))), fine, soon()));
  assert.equal(asked, 1);
});

test("if an answer is cut off, the finished parts are kept", async () => {
  let asked = 0;
  const ask: Ask = async (messages, { job }) => {
    if (job!.startsWith("plan")) return JSON.stringify(plan);
    const all = parts(messages, good);
    return ++asked === 1 ? all.slice(0, -40) : all;
  };
  const result = await lessonFrom(PAGE, "hi-IN", ask, fine, soon());
  assert.ok("lesson" in result && result.lesson.ideas.length === 3 && asked === 2);
  assert.equal(result.retried.length, 1);
  assert.ok(result.retried[0].startsWith("f3 is missing"));
});
