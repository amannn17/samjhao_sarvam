// Arranges a lesson's drawing, so that no lesson has to place anything by hand.
// A lesson only says which icons and words belong to each step.
import type { Lesson, Piece } from "../lessons/types.ts";
import { ICONS, type Icon } from "./icons.ts";

// One thing on the page, ready to be drawn. The page is 320 wide and 268 high.
export const PAGE = { w: 320, h: 268 };
export type Part = { red?: boolean } & (
  | { icon: Icon; x: number; y: number; size: number }
  | { arrow: [fromX: number, fromY: number, toX: number, toY: number]; bend: number }
  | { text: string; x: number; y: number; size?: number } // smaller if it wouldn't fit
);

const GAP = 12;
const LETTER = 8.4; // about how wide a letter is in his handwriting
const WIDE_LETTER = 11.5;
const WIDEST_LETTER = 16.5; // in the southern scripts
const LINE = 20; // the height of a line of words
const ARROW = 58;
const UNDER = 14; // room for an arrow under the thing it carries

const SOUTHERN = /[\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}]/u;
// Letters in other scripts are wider. Signs above or below a letter take no room.
const wide = (text: string) =>
  [...text].reduce((sum, c) => sum + (/\p{Mn}/u.test(c) ? 0 : /[\p{L}\p{Mc}]/u.test(c) && !/\p{Script=Latin}/u.test(c) ? (SOUTHERN.test(c) ? WIDEST_LETTER : WIDE_LETTER) : LETTER), 0);
const SMALLEST = 0.6;
/** How much smaller some words must be to fit. */
const fitted = (text: string, room: number) => {
  const size = Math.max(SMALLEST, Math.min(1, room / wide(text)));
  return size < 1 ? { size } : {};
};

/** The drawing for each idea, in the same order. */
export function arrange({ layout, ideas }: Pick<Lesson, "layout" | "ideas">): Part[][] {
  const steps = ideas.map((i) => i.sketch);
  return layout === "cycle" ? cycle(steps) : rows(steps);
}

/** "steps": one row for each step, read from top to bottom. */
function rows(steps: Piece[][]): Part[][] {
  const tall = steps.map(rowHeight);
  // Shrink the icons if the rows don't fit. Share out any space that is left.
  const space = PAGE.h - GAP * (steps.length - 1);
  const size = Math.min(1, space / tall.reduce((a, b) => a + b, 0));
  const gap = (PAGE.h - size * tall.reduce((a, b) => a + b, 0)) / steps.length;
  let y = gap / 2;
  return steps.map((step, i) => {
    const middle = y + (tall[i] * size) / 2;
    y += tall[i] * size + gap;
    return row(step, middle, size);
  });
}

const labelled = (step: Piece[]) => step.some((p) => "icon" in p && p.label);
const heightOf = (p: Piece) =>
  "icon" in p ? ICONS[p.icon].h : "arrow" in p && p.arrow ? ICONS[p.arrow].h + UNDER : LINE;
const iconHeight = (step: Piece[]) => Math.max(...step.map(heightOf));
const rowHeight = (step: Piece[]) => iconHeight(step) + (labelled(step) ? LINE : 0);

function row(step: Piece[], middle: number, fit: number): Part[] {
  let letters = 1; // long words get smaller too, once the icons can't
  const widthOf = (p: Piece, size: number) =>
    "icon" in p ? Math.max(ICONS[p.icon].w * size, wide(p.label ?? "") * letters) : "text" in p ? wide(p.text) * letters : ARROW * size;
  const total = (size: number) => step.reduce((sum, p) => sum + widthOf(p, size), 0);
  const space = PAGE.w - 8 - GAP * (step.length - 1);
  let size = fit;
  while (total(size) > space && size > 0.5) size -= 0.05;
  while (total(size) > space && letters > SMALLEST) letters -= 0.05;
  const small = letters < 1 ? { size: letters } : {};

  // Icons stand on one line, with their labels under it
  const y = middle - (labelled(step) ? LINE / 2 : 0);
  const floor = y + (iconHeight(step) * size) / 2;
  let x = (PAGE.w - total(size) - GAP * (step.length - 1)) / 2;
  return step.flatMap((p): Part[] => {
    const w = widthOf(p, size);
    const at = x + w / 2;
    x += w + GAP;
    const { red } = p;
    if ("text" in p) return [{ text: p.text, x: at, y: y + 6, red, ...small }];
    if ("icon" in p) {
      const icon: Part = { icon: p.icon, x: at, y, size, red };
      return p.label ? [icon, { text: p.label, x: at, y: floor + 15, red, ...small }] : [icon];
    }
    const down = p.arrow ? y + ((heightOf(p) - UNDER) / 2) * size : y;
    const arrow: Part = { arrow: [at - w / 2, down, at + w / 2, down], bend: 0, red };
    return p.arrow ? [arrow, { icon: p.arrow, x: at, y: y - (UNDER / 2) * size, size, red }] : [arrow];
  });
}

// Where the steps of a cycle go: from the bottom left, up and round.
const ROUND: Record<number, [x: number, y: number][]> = {
  3: [[70, 214], [160, 48], [250, 214]],
  4: [[72, 212], [72, 48], [248, 48], [248, 212]],
};
const BOX = { w: 132, h: 96 };

/** "cycle": the steps go round, and the last one leads back to the first. */
function cycle(steps: Piece[][]): Part[][] {
  const places = ROUND[steps.length];
  if (!places) throw new Error("A cycle needs 3 or 4 steps.");
  const boxes = steps.map(boxSize);
  return steps.map((step, i) => {
    const to = (i + 1) % steps.length;
    return [...station(step, places[i]), ...link(step, places[i], boxes[i], places[to], boxes[to])];
  });
}

type Shown = Extract<Piece, { icon: Icon }>;
const iconsOf = (step: Piece[]) => step.filter((p): p is Shown => "icon" in p);
const wordsOf = (step: Piece[]) => step.flatMap((p) => ("text" in p ? [p] : []));

function boxSize(step: Piece[]) {
  const icons = iconsOf(step);
  const words = wordsOf(step);
  const natural = icons.reduce((sum, p) => sum + ICONS[p.icon].w, 0);
  const gaps = 6 * (icons.length - 1);
  const tall = Math.max(0, ...icons.map((p) => ICONS[p.icon].h));
  const size = Math.min(1, (BOX.w - gaps) / natural, (BOX.h - LINE * words.length) / tall);
  return {
    size,
    across: natural * size + gaps,
    tall: tall * size,
    w: Math.max(natural * size + gaps, ...words.map((p) => Math.min(BOX.w, wide(p.text)))),
    h: tall * size + LINE * words.length,
  };
}

/** One step of a cycle: its icons side by side, and its words under them. */
function station(step: Piece[], [cx, cy]: [number, number]): Part[] {
  const box = boxSize(step);
  const top = cy - box.h / 2;
  let x = cx - box.across / 2;
  const icons = iconsOf(step).map((p): Part => {
    const w = ICONS[p.icon].w * box.size;
    x += w + 6;
    return { icon: p.icon, x: x - 6 - w / 2, y: top + box.tall / 2, size: box.size, red: p.red };
  });
  const words = wordsOf(step).map((p, i): Part => ({ text: p.text, x: cx, y: top + box.tall + 16 + i * LINE, red: p.red, ...fitted(p.text, BOX.w) }));
  return [...icons, ...words];
}

/** The arrow to the next step, curving outwards, with whatever travels along it. */
function link(step: Piece[], a: [number, number], from: Size, b: [number, number], to: Size): Part[] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const long = Math.hypot(dx, dy);
  const [ux, uy] = [dx / long, dy / long];
  // How far the edge of a box is from its centre, in this direction
  const edge = (box: Size) => Math.min(box.w / 2 / Math.abs(ux || 1e-9), box.h / 2 / Math.abs(uy || 1e-9)) + 7;
  const start = [a[0] + ux * edge(from), a[1] + uy * edge(from)];
  const end = [b[0] - ux * edge(to), b[1] - uy * edge(to)];
  const carrier = step.find((p) => "arrow" in p);
  const carried = carrier && "arrow" in carrier && carrier.arrow;
  const arrow: Part = { arrow: [start[0], start[1], end[0], end[1]], bend: 8, red: carrier?.red };
  if (!carried) return [arrow];
  const away = 12 + ICONS[carried].w / 2; // on the inside of the circle
  const middle = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];
  return [arrow, { icon: carried, x: middle[0] - uy * away, y: middle[1] + ux * away, size: 1, red: carrier.red }];
}
type Size = { w: number; h: number };
