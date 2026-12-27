import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange, drawingProblem } from "./layouts.ts";
import { lessonFrom, onPage, pageText, type PageLesson } from "./pageLesson.ts";
import type { Ask } from "./sarvam.ts";

// Written for this test, not copied from any book
const PAGE = `How plants make food. Green leaves catch sunlight with a green substance called chlorophyll.
The roots take in water from the soil and send it up to the leaves. Tiny holes in the leaves let in a gas called carbon dioxide from the air.
The leaf uses sunlight to turn water and carbon dioxide into sugar, which is the food of the plant. It gives out oxygen.`;
const same = (text: string) => ({ show: text, speak: text });

const fact = (quote: string, term: string, giveaways: string[]) => ({
  quote, fact: "One plain claim.", counts: "Says it.", not: "Does not say it.", curious: "how a plant eats", term, giveaways,
});
const plan = {
  usable: true,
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

/** Answers in order: first the plans, then the lines. */
function fake(plans: unknown[], written: unknown[]) {
  const asked: string[] = [];
  const ask: Ask = async (_, { job }) => {
    asked.push(job!);
    const from = job === "plan" ? plans : written;
    return JSON.stringify(from.length > 1 ? from.shift() : from[0]);
  };
  return { ask, asked };
}
const soon = () => Date.now() + 60_000;

test("a page becomes a lesson that the chat can use", async () => {
  const { ask, asked } = fake([plan], [good]);
  const { lesson, quotes, retried } = (await lessonFrom(PAGE, "hi-IN", ask, soon())) as PageLesson;
  assert.deepEqual(asked, ["plan", "lines", "lines", "lines"]);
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
  const result = await lessonFrom(PAGE, "hi-IN", fixed.ask, soon());
  assert.ok("lesson" in result && result.retried[0].includes("not on the page"));
  // The fourth fact is never right, so the lesson goes on without it
  const four = { ...plan, facts: [...plan.facts, made.facts[1]] };
  const three = await lessonFrom(PAGE, "hi-IN", fake([four], [good]).ask, soon());
  assert.ok("lesson" in three && three.lesson.ideas.length === 3 && three.leftOut[0].startsWith("f4"));
  const never = await lessonFrom(PAGE, "hi-IN", fake([made], [good]).ask, soon());
  assert.ok("problem" in never && never.problem === "failed_checks");
});

test("lines that break Chiku's rules are refused", async () => {
  const broken: [object, RegExp][] = [
    [{ hint: { show: "Patte dhoop mein kya karte hain?", speak: "पत्ते धूप में क्या करते हैं?" } }, /"dhoop" gives the answer away/],
    [{ hint: lines.hint }, /only question/],
    [{ check: { show: "Yeh galat hai kya?", speak: "यह गलत है क्या?" } }, /wrong/],
    [{ check: { show: "पौधा कहाँ है?", speak: "पौधा कहाँ है?" } }, /English letters/],
    [{ tell: same("Leaves catch the sun") }, /Devanagari/],
    [{ easy: { show: `${"ek ".repeat(15)}kya?`, speak: "एक क्या?" } }, /at most 14 words/],
    [{ sketch: [{ icon: "dragon", words: "", arrow: false, red: false }] }, /"sketch": it is empty/],
    [{ sketch: Array(5).fill(lines.sketch[0]) }, /at most 4 pieces/],
  ];
  for (const [change, why] of broken) {
    const result = await lessonFrom(PAGE, "hi-IN", fake([plan], [{ ...good, ...change }]).ask, soon());
    assert.ok("problem" in result && result.details.some((d) => why.test(d)), `${why}: ${JSON.stringify(result).slice(0, 300)}`);
  }
});

test("small slips don't cost the lesson", async () => {
  // What stopped the first real page: what he wonders about held the answer
  const curious = structuredClone(plan);
  curious.facts[1].curious = "where the water comes from";
  const result = await lessonFrom(PAGE, "hi-IN", fake([curious], [good]).ask, soon());
  assert.ok("lesson" in result);
  assert.match(result.lesson.ideas[1].curious, /patte kya karte hain\?/);
  assert.equal(result.lesson.ideas[0].curious, "how a plant eats");

  // A hint with a word from another fact is sent back, and then let through. Its own fact's word never is.
  const hint = { show: "Kya paani bhi chahiye?", speak: "क्या पानी भी चाहिए?" };
  const other = await lessonFrom(PAGE, "hi-IN", fake([{ ...plan, facts: [plan.facts[0], plan.facts[2], plan.facts[1]] }], [{ ...good, hint }]).ask, soon());
  assert.ok("problem" in other && other.details.every((d) => d.startsWith("f3"))); // only two are left
  const twoWater = structuredClone(plan);
  twoWater.facts.push({ ...plan.facts[1], giveaways: ["soil", "mitti"] });
  const kept = await lessonFrom(PAGE, "hi-IN", fake([twoWater], [{ ...good, hint }]).ask, soon());
  assert.ok("lesson" in kept && kept.lesson.ideas.length === 3 && kept.letThrough.length === 3 && kept.leftOut.length === 1);
});

test("the best try is kept if there is no time for another", async () => {
  let asked = 0;
  const ask: Ask = async (_, { job }) => {
    if (job === "plan") return JSON.stringify(plan);
    if (++asked > 3) throw new Error("busy");
    return JSON.stringify({ ...good, hint: { show: "Kya soil bhi chahiye?", speak: "क्या soil भी चाहिए?" } });
  };
  const result = await lessonFrom(PAGE, "hi-IN", ask, soon());
  assert.ok("lesson" in result);
});

test("a page with nothing to explain gets no lesson", async () => {
  const few = await lessonFrom("Chapter 4", "hi-IN", fake([plan], [good]).ask, soon());
  assert.ok("problem" in few && few.problem === "few_words");
  const poem = await lessonFrom(PAGE, "hi-IN", fake([{ usable: false, why_not: "a poem" }], [good]).ask, soon());
  assert.ok("problem" in poem && poem.problem === "not_a_lesson" && poem.details[0] === "a poem");
  const odd = await lessonFrom(PAGE, "hi-IN", fake(["not a plan"], [good]).ask, soon());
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
