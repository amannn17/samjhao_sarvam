import assert from "node:assert/strict";
import { test } from "node:test";
import { fixedDeposit } from "../lessons/fixed-deposit.ts";
import { lessons } from "../lessons/index.ts";
import { brokenRule, parseReply } from "./checkReply.ts";

const said = "FD matlab bank mein paise rakhna.";
const check = (show: string, speak = "बैंक क्यों?", student = said, chiku = fixedDeposit.opening.show) =>
  brokenRule({ show, speak }, [{ who: "chiku", text: chiku }, { who: "student", text: student }], fixedDeposit);

test("a good question passes", () => {
  assert.equal(check("Woh toh gullak mein bhi rakh sakta hoon. Bank kyun?"), null);
  assert.equal(check("Achha? Gullak mein kyun nahi rakhte?"), null);
});

test("every prepared question passes the same rules, even if the student has said nothing yet", () => {
  for (const lesson of Object.values(lessons))
    for (const { asks, hint, easy, check: last } of lesson.ideas)
      for (const line of [hint, last, easy, ...asks])
        assert.equal(
          brokenRule(line, [{ who: "chiku", text: lesson.opening.show }, { who: "student", text: "Haan" }], lesson),
          null,
          line.show,
        );
});

test("two questions, no question and long lines are caught", () => {
  assert.match(check("Bank mein kyun rakhte hain? Aur kitne din ke liye rakhte hain?")!, /one question/);
  assert.match(check("Achha samajh gaya.")!, /end with/);
  assert.match(check(`${"accha ".repeat(20)}kyun?`)!, /fewer/);
});

test("calling the student wrong is caught", () => {
  assert.match(check("Yeh toh galat hai na?")!, /wrong/);
});

test("giving the answer away is caught, unless the student said it first", () => {
  assert.match(check("Kya bank interest deta hai?")!, /gives the answer/);
  assert.equal(check("Interest kya hota hai?", "इंटरेस्ट क्या होता है?", "Bank interest deta hai"), null);
  assert.equal(check("Karate class ki fees ka kya?"), null);
});

test("asking the same thing twice is caught, even with a new reaction in front", () => {
  const before = "Achha! Bank wale paise wapas kab milte hain?";
  assert.match(check("Arre wah! Paise wapas kab milte hain?", undefined, said, before)!, /already asked/);
  assert.equal(check("Achha! Bank hi kyun?", undefined, said, before), null);
});

test("repeating the student is caught, but sharing a word or two is fine", () => {
  const answer = "Bank mein ek saal ke liye rakhte hain, phir thode zyada paise milte hain";
  for (const echo of [
    "Ek saal ke liye! Phir kya hota hai?",
    "Achha, zyada paise! Par kyun dete hain?",
    "Toh thode zyada paise milte hain, par kyun?",
  ])
    assert.match(check(echo, undefined, answer)!, /repeated/, echo);
  for (const fine of ["Arre wah! Par bank zyada paise kyun deta hai?", "Hmm, ruko. Bank ka kya fayda?"])
    assert.equal(check(fine, undefined, answer), null, fine);
});

test("Ohhh is kept for the moment an idea becomes clear", () => {
  assert.match(check("Ohhh! Bank kyun?")!, /Ohhh/);
});

test("the wrong script is caught", () => {
  assert.match(check("बैंक क्यों?")!, /English letters/);
  assert.match(check("Bank kyun?", "Bank kyun?")!, /Devanagari/);
});

test("JSON is read even with text around it, and rubbish is rejected", () => {
  assert.equal(parseReply('Sure!\n{"show":"Kyun?","speak":"क्यों?","safety":false}')?.show, "Kyun?");
  assert.equal(parseReply('{"safety":true}')?.safety, true);
  assert.equal(parseReply("Kyun?"), null);
  assert.equal(parseReply('{"show": 4}'), null);
});
