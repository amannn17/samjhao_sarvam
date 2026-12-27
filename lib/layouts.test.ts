import assert from "node:assert/strict";
import { test } from "node:test";
import { lessons } from "../lessons/index.ts";
import type { Idea, Layout, Piece } from "../lessons/types.ts";
import { ICONS, type Icon } from "./icons.ts";
import { arrange, drawingProblem, type Part } from "./layouts.ts";

function checkPage(drawing: Part[][], name: string) {
  assert.equal(drawingProblem(drawing), null, name);
}

const draw = (layout: Layout, steps: Piece[][]) => arrange({ layout, ideas: steps.map((sketch) => ({ sketch }) as Idea) });

test("every lesson's drawing fits the page, and nothing overlaps", () => {
  for (const [language, all] of Object.entries(lessons))
    for (const [name, lesson] of Object.entries(all)) checkPage(arrange(lesson), `${name}, ${language}`);
});

test("any icon fits in either layout", () => {
  for (const icon of Object.keys(ICONS) as Icon[]) {
    const row: Piece[] = [{ icon, label: "Ek naam" }, { arrow: "coin" }, { icon }, { text: "kuch words" }];
    checkPage(draw("steps", [row, row, row, row]), `steps, ${icon}`);
    checkPage(draw("steps", [row, row]), `two steps, ${icon}`);
    const place: Piece[] = [{ icon }, { icon: "sun" }, { text: "Kuch words" }, { arrow: "steam" }];
    checkPage(draw("cycle", [place, place, place, place]), `cycle, ${icon}`);
    checkPage(draw("cycle", [place, place, place]), `three round, ${icon}`);
  }
});

test("a cycle joins every step to the next, and the last to the first", () => {
  const drawing = arrange(lessons["hi-IN"]["water-cycle"]);
  assert.ok(drawing.every((step) => step.filter((p) => "arrow" in p).length === 1));
});

test("the parts of a whole, with its fraction and two to compare", () => {
  const [cut, bottom, top, compared] = arrange(lessons["hi-IN"].fractions);
  assert.ok(cut.some((p) => "cut" in p && p.cut === 4));
  assert.equal(bottom.filter((p) => "line" in p).length, 1);
  assert.ok(top.some((p) => "slices" in p && p.slices === 3 && p.of === 4));
  assert.ok(!top.some((p) => "line" in p)); // it is already there
  assert.equal(compared.filter((p) => "cut" in p).length, 2);
  // Long translated words still fit
  const long = "எல்லா சமமான பகுதிகளும்";
  checkPage(draw("parts", [[{ whole: 4, label: long }], [{ number: "4", at: "bottom", label: long }], [{ take: 3 }, { number: "3", at: "top", label: long }]]), "long words");
});
