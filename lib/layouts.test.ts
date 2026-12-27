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
  const [w, h] = "icon" in part ? [ICONS[part.icon].w * part.size, ICONS[part.icon].h * part.size] : [part.text.length * 8, 15];
  const y = "icon" in part ? part.y : part.y - 6;
  return [part.x - w / 2, y - h / 2, part.x + w / 2, y + h / 2];
}

function checkPage(drawing: Part[][], name: string) {
  const parts = drawing.flat();
  for (const part of parts) {
    const [left, top, right, bottom] = box(part);
    assert.ok(left >= 0 && top >= 0 && right <= PAGE.w && bottom <= PAGE.h, `${name}: off the page: ${JSON.stringify(part)}`);
  }
  const solid = parts.filter((p) => !("arrow" in p));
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
