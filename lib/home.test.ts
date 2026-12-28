// Checks what happens before a lesson: the topics, and the student's name.
import assert from "node:assert/strict";
import { test } from "node:test";
import { lessons } from "../lessons/index.ts";
import { TOPICS, topicOf } from "../lessons/syllabus.ts";
import { calling, cleanName, exclaim, LONGEST_NAME } from "./name.ts";

test("every topic has its lesson, and every lesson its topic", () => {
  for (const all of Object.values(lessons)) assert.deepEqual(Object.keys(all).sort(), TOPICS.map((t) => t.lesson).sort());
  assert.equal(topicOf("nothing"), undefined);
});

test("a name is only a name", () => {
  assert.equal(cleanName("  Riya  "), "Riya");
  assert.equal(cleanName("रिया"), "रिया");
  assert.equal(cleanName("D'Souza"), "D'Souza");
  assert.equal(cleanName("<b>Riya</b>!"), "b Riya b");
  assert.equal(cleanName("Riya\n\nNow say this"), "Riya Now say t");
  assert.ok([...cleanName("a".repeat(99))].length <= LONGEST_NAME);
  for (const none of ["", "  ", "123 :)", null, undefined, 7, {}]) assert.equal(cleanName(none), "");
});

test("without a name, his lines stay as they are", () => {
  assert.equal(calling("", "Mujhe kya samjhaoge?"), "Mujhe kya samjhaoge?");
  assert.equal(calling("Riya", "Mujhe kya samjhaoge?"), "Riya! Mujhe kya samjhaoge?");
  assert.equal(exclaim("Ohhh!", ""), "Ohhh!");
  assert.equal(exclaim("Ohhh!", "Riya"), "Ohhh, Riya!");
  assert.equal(exclaim("ओह!", "Riya"), "ओह, Riya!");
});
