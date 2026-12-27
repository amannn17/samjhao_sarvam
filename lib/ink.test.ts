import assert from "node:assert/strict";
import { test } from "node:test";
import { inkIn } from "./ink.ts";

const show = (text: string, ...quotes: string[]) => {
  const { parts, ids } = inkIn(text, quotes.map((quote, i) => ({ id: String(i), quote })));
  assert.equal(parts.map((p) => p.text).join(""), text); // no word is lost or changed
  return parts.map((p) => (p.on ? `[${p.text}]` : p.text)).join("") + " " + ids.join("");
};

test("the understood words turn blue where they stand", () => {
  assert.equal(show("Bank mein ek saal tak, phir zyada paise.", "Ek saal tak", "zyada paise"), "Bank mein [ek saal tak,] phir [zyada paise.] 01");
});

test("facts that share words are joined, and words from an earlier answer are left out", () => {
  assert.equal(show("ek saal zyada paise", "ek saal zyada", "zyada paise"), "[ek saal zyada paise] 01");
  assert.equal(show("kam milega", "ek saal tak", "kam milega"), "[kam milega] 1");
  assert.equal(show("saalana paise", "saal"), "saalana paise ");
});

test("it works in other scripts", () => {
  assert.equal(show("ஆமா, கொஞ்சம் அதிகமா கிடைக்கும்!", "கொஞ்சம் அதிகமா"), "ஆமா, [கொஞ்சம் அதிகமா] கிடைக்கும்! 0");
});
