import assert from "node:assert/strict";
import { test } from "node:test";
import { lessonFrom } from "./pageLesson.ts";
import { GUIDE } from "./lines.ts";
import { numbersIn } from "./numbers.ts";
import { tidyMaths } from "./pageTools.ts";
import type { Ask } from "./sarvam.ts";

// Written for this test, not copied from any book
const PAGE = `Fractions again. A snail climbs 2 metres in 1 day, so in 4 days it climbs 2 + 2 + 2 + 2 = 8 metres.
A baby snail climbs only $\\frac{1}{5}$ metre in 1 day. How far does it climb in 3 days?`;
const PROBLEM = "A baby snail climbs only 1/5 metre in 1 day. How far does it climb in 3 days?";

const step = {
  step: "It climbs the same distance every day.",
  counts: "Says that each day is the same.",
  not: "Only says that it is slow.",
  label: { show: "har din kitna chadhta hai?", speak: "हर दिन कितना चढ़ता है?" },
  hint: { show: "Roz ek jaisa chalta hai. 3 din mein kya hoga?", speak: "रोज़ एक जैसा चलता है। 3 दिन में क्या होगा?" },
  smaller: { show: "Pehle din kitna chadha?", speak: "पहले दिन कितना चढ़ा?" },
  smallest: { show: "Agle din bhi utna hi, ya alag?", speak: "अगले दिन भी उतना ही, या अलग?" },
  giveaways: ["multiply", "guna", "गुणा"],
};
const made = { found: true, problem: PROBLEM, title: { show: "Bhinn ka sawaal", speak: "भिन्न का सवाल" }, steps: [step, step, step] };
const plan = { kind: "problem", has_problem: true, why_not: "" };
const run = (problem: unknown, first: unknown = plan, check: Ask = async () => '{"problems": []}') =>
  lessonFrom(PAGE.replace("$\\frac{1}{5}$", tidyMaths("$\\frac{1}{5}$")), "hi-IN", async (_, { job }) => JSON.stringify(job!.startsWith("plan") ? first : problem), check, Date.now() + 60_000);
const change = (one: object) => ({ ...made, steps: [step, { ...step, ...one }, step] });

test("a problem becomes steps to explain, with only questions", async () => {
  const result = await run(made);
  assert.ok("steps" in result);
  assert.equal(result.steps.length, 3);
  assert.equal(result.text, PROBLEM);
  assert.equal(result.lines.opening.show, "Yeh toh mujhe aata hi nahi! Pehle kya karna hai?");
  assert.deepEqual(result.second, []);
});

test("no line can hold the answer, or any number that isn't in the problem", async () => {
  const bad: [object, RegExp][] = [
    [{ smallest: { show: "Kya yeh 3/5 hai?", speak: "क्या यह 3/5 है?" } }, /3\/5 is not a number/],
    [{ smallest: { show: "Teen paanchva hissa hai?", speak: "तीन बटा पाँच है?" } }, /3\/5 is not a number/],
    [{ hint: { show: "Kya 8 metre hoga?", speak: "क्या आठ metre होगा?" } }, /8 is not a number/], // printed on the page, but not in this problem
    [{ counts: "Says 3 x 1/5 = 3 x 1/5." }, /"=" sign/],
    [{ counts: "Says that it is three fifths." }, /3\/5/],
    [{ hint: { show: "Isko guna karein kya?", speak: "इसको गुणा करें क्या?" } }, /gives the step away/],
    // From the first real page: an order, and the whole problem again
    [{ smaller: { show: "Pehle 1 din ka pata karo?", speak: "पहले 1 दिन का पता करो?" } }, /an order, not a question/],
    [{ hint: { show: "1 din mein 1/5 metre, 3 din mein kitna?", speak: "1 दिन में 1/5 metre, 3 दिन में कितना?" } }, /whole problem again/],
    [{ smaller: { show: "Har din dekho.", speak: "हर दिन देखो।" } }, /only question/],
  ];
  for (const [one, why] of bad) {
    const result = await run(change(one));
    assert.ok("problem" in result && result.details.some((d) => why.test(d)), `${why}: ${JSON.stringify(result).slice(0, 400)}`);
  }
  const changed = await run({ ...made, problem: PROBLEM.replace("3 days", "4 days") });
  assert.ok("problem" in changed && changed.details.some((d) => d.includes("copy it from the page")));
});

test("numbers are found however they are written", () => {
  assert.deepEqual(numbersIn("Teen chauthai, 3 upon 4, three fourths, ३/४"), ["3/4", "3/4", "3/4", "3/4"]);
  assert.deepEqual(numbersIn("तीन बटा चार aur 1,250 aur 2.5"), ["3/4", "1250", "2.5"]);
  assert.deepEqual(numbersIn("Aadha kilo, paanch log"), ["1/2", "5"]);
  assert.deepEqual(numbersIn("Ek baat bata do na"), []); // "a", and "give"
  assert.equal(tidyMaths("only \\(\\frac{1}{4}\\) km and 2½ km").replace(/\s+/g, " "), "only 1/4 km and 2 1/2 km");
});

test("the second reader's own words never reach the student's page", async () => {
  const says = (line: string): Ask => async () => JSON.stringify({ problems: [{ id: "s1", line, why: "The answer is 3/5." }] });
  const result = await run(made, plan, says("hint"));
  assert.ok("problem" in result && !JSON.stringify(result).includes("3/5"));
});

test("if a page has no lesson but does have a problem, he takes the problem", async () => {
  const empty = { ...plan, kind: "idea", title: { show: "Fractions", speak: "Fractions" }, layout: "steps", facts: [] };
  assert.ok("steps" in (await run(made, empty)));
});

test("what he says in every problem holds no number", () => {
  for (const lines of Object.values(GUIDE)) for (const { show, speak } of Object.values(lines)) assert.deepEqual([...numbersIn(show), ...numbersIn(speak)], []);
});

test("if the sum can't be explained, he takes the concept, and still gives no answer", async () => {
  const say = (show: string, speak: string) => ({ show, speak });
  const lines = (tell: object) => ({
    label: say("hissa kya hota hai", "हिस्सा क्या होता है"),
    hint: say("Roti baantni hai. Kaise baantoge?", "रोटी बाँटनी है। कैसे बाँटोगे?"),
    tell,
    check: say("Cake sabko barabar kaise doge?", "Cake सबको बराबर कैसे दोगे?"),
    easy: say("Drawing mein kya bana hai?", "Drawing में क्या बना है?"),
    answer: say("Sabko ek jaisa tukda.", "सबको एक जैसा टुकड़ा।"),
    term_line: say("", ""),
    sketch: [{ icon: "roti", words: "", arrow: false, red: false }],
  });
  const concept = {
    kind: "question", has_problem: false, why_not: "", title: say("Fractions", "Fractions"), layout: "steps",
    facts: [1, 2, 3].map(() => ({ quote: "How far does it climb in 3 days", fact: "A fraction is part of a whole.", counts: "Says it.", not: "No.", curious: "what a part is", term: "", giveaways: ["barabar hissa"] })),
  };
  const go = (tell: object) =>
    lessonFrom(
      PAGE,
      "hi-IN",
      async (_, { job }) => JSON.stringify(job === "plan-page" ? plan : job === "plan-concept" ? concept : job === "problem" ? { found: false } : { parts: ["f1", "f2", "f3"].map((id) => ({ id, ...lines(tell) })) }),
      async () => '{"problems": []}',
      Date.now() + 60_000,
    );
  const fine = await go(say("Poori cheez ka ek tukda.", "पूरी चीज़ का एक टुकड़ा।"));
  assert.ok("lesson" in fine && fine.from === "concept");
  const leaks = await go(say("Toh woh 3/5 metre chadhega.", "तो वह 3/5 metre चढ़ेगा।"));
  assert.ok("problem" in leaks && leaks.details.some((d) => d.includes("answer to the sum")));
});
