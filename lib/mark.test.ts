import assert from "node:assert/strict";
import { test } from "node:test";
import { dragged, ENOUGH, markPath } from "./mark.ts";

test("his hair starts as the ? that every pose draws, and ends as a straight !", () => {
  assert.equal(markPath(0), "M160 72 C160 54 190 52 190 29 190 7 162 0 145 10 136 15 132 23 133 31");
  const across = markPath(1).match(/-?\d+(?= )/g)!.filter((_, i) => i % 2 === 0);
  assert.ok(markPath(1).startsWith("M160 70 ") && across.length > 0);
  assert.ok(!markPath(1).includes("190"));
});

test("a drag up or sideways turns it, and a drag down doesn't", () => {
  assert.equal(dragged(0, 0), 0);
  assert.equal(dragged(0, 80), 0);
  assert.ok(dragged(0, -80) > ENOUGH && dragged(80, 0) > ENOUGH);
  assert.equal(dragged(0, -500), 1);
});
