// Chiku's hair, on its way from "?" to "!". Both are the same curve with its points in
// other places, so everything between them is a mark too.
const QUESTION = [160, 72, 160, 54, 190, 52, 190, 29, 190, 7, 162, 0, 145, 10, 136, 15, 132, 23, 133, 31];
const EXCLAMATION = [160, 70, 160, 62, 160, 55, 160, 45, 160, 34, 160, 26, 160, 16, 160, 10, 160, 4, 160, -2];

/** The path of his hair: 0 is "?" and 1 is "!". */
export function markPath(done: number): string {
  const p = QUESTION.map((from, i) => +(from + (EXCLAMATION[i] - from) * done).toFixed(1));
  const pairs = p.reduce<string[]>((all, n, i) => (i % 2 ? [...all.slice(0, -1), `${all.at(-1)} ${n}`] : [...all, `${n}`]), []);
  return `M${pairs[0]} C${pairs.slice(1).join(" ")}`;
}

const FULL = 100; // pixels to drag for a whole "!"
export const ENOUGH = 0.6; // letting go after this much finishes it

/** How far a drag has come. Up and sideways both straighten the curl, but down doesn't. */
export const dragged = (x: number, y: number) => Math.min(1, Math.hypot(x, Math.min(0, y)) / FULL);
