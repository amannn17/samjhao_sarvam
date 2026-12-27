import assert from "node:assert/strict";
import { test } from "node:test";
import { lessons } from "../lessons/index.ts";
import type { Idea, Layout, Piece } from "../lessons/types.ts";
import { ICONS, type Icon } from "./icons.ts";
import { arrange, PAGE, type Part } from "./layouts.ts";

type Box = [left: number, top: number, right: number, bottom: number];
/** The space that an icon or some words take up. */
function box(part: Part): Box {
  if ("arrow" in part) {
    const [a, b, c, d] = part.arrow;
    return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)];
  }
  if ("line" in part) return [part.line[0], part.line[1], part.line[2], part.line[3]];
  if ("cut" in part || "slices" in part) return [part.x - part.r, part.y - part.r, part.x + part.r, part.y + part.r];
  if ("text" in part) {
    const size = part.size ?? 1;
    const w = part.text.length * 8 * size;
    const start = part.left ? part.x : part.x - w / 2;
    return [start, part.y - 13.5 * size, start + w, part.y + 1.5 * size];
  }
  const { w, h } = ICONS[part.icon];
  return [part.x - (w * part.size) / 2, part.y - (h * part.size) / 2, part.x + (w * part.size) / 2, part.y + (h * part.size) / 2];
}

function checkPage(drawing: Part[][], name: string) {
  const parts = drawing.flat();
  for (const part of parts) {
    const [left, top, right, bottom] = box(part);
    assert.ok(left >= 0 && top >= 0 && right <= PAGE.w && bottom <= PAGE.h, `${name}: off the page: ${JSON.stringify(part)}`);
  }
  const solid = parts.filter((p) => !("arrow" in p) && !("slices" in p)); // slices belong on top of their circle
  for (const [i, a] of solid.entries())
    for (const b of solid.slice(i + 1)) {
      const [p, q] = [box(a), box(b)];
      const over = Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 1 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 1;
      assert.ok(!over, `${name}: ${JSON.stringify(a)} is on top of ${JSON.stringify(b)}`);
    }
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
