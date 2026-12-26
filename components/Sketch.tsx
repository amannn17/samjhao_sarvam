// Chiku's drawing of the whole topic, line by line, like a child with a pen. Each
// step of his explanation adds a part. The drawing itself is in the lesson file.
import type { Icon, SketchPart } from "@/lessons/types";

const BLUE = "#1c3fb0";
const RED = "#d93a20";
const EACH = 0.45; // seconds between one thing and the next

/** How long one step takes to draw, in milliseconds. */
export const drawingTime = (parts: SketchPart[]) => (0.5 + parts.length * EACH) * 1000;

export type Drawing = {
  steps: SketchPart[][];
  upTo: number; // the last step that is on the page
  only: number | null; // going back to one step: the others are faint
};

// Every icon is drawn around its own centre.
const ICONS: Record<Icon, string> = {
  person: "M0 -36 a13 13 0 1 1 -.1 0 Z M0 -10 V18 M0 18 L-11 38 M0 18 L11 38 M-18 2 H18",
  bank: "M-34 -10 L0 -34 L34 -10 Z M-28 -10 V32 M-14 -10 V32 M0 -10 V32 M14 -10 V32 M28 -10 V32 M-36 36 H36",
  coin: "M0 -14 a14 14 0 1 1 -.1 0 Z M-5 -7 H5 M-5 -2.5 H5 M-3 -7 C5 -7 5 1 -4 1 L3 8",
  clock: "M0 -20 a20 20 0 1 1 -.1 0 Z M0 -11 V0 L8 5",
  paper: "M-17 -23 H10 L18 -14 V23 H-17 Z M-9 -8 H9 M-9 2 H9 M-9 12 H3",
  cross: "M-9 -9 L9 9 M9 -9 L-9 9",
};
const LABEL_AT: Partial<Record<Icon, number>> = { person: 54, bank: 52, clock: 38, paper: 43 };

/** A curved line with an arrowhead. "bend" is how far it curves up (or down, if negative). */
function arrow([x1, y1, x2, y2]: [number, number, number, number], bend = 0): string {
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2 - bend * 2;
  const angle = Math.atan2(y2 - cy, x2 - cx);
  const head = (turn: number) =>
    `${(x2 - 14 * Math.cos(angle + turn)).toFixed(1)} ${(y2 - 14 * Math.sin(angle + turn)).toFixed(1)}`;
  return `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2} M${head(0.5)} L${x2} ${y2} L${head(-0.5)}`;
}

export function Sketch({ steps, upTo, only }: Drawing) {
  return (
    // His words are in the speech bubble, so screen readers can skip the picture
    <svg className="sketch" viewBox="0 0 320 268" aria-hidden="true">
      {steps.slice(0, upTo + 1).map((parts, i) => (
        // A step is drawn when it first appears
        <g key={i} className={only === null ? "" : only === i ? "again" : "faint"}>
          {parts.map((part, j) => (
            <Part key={j} part={part} delay={0.1 + j * EACH} />
          ))}
        </g>
      ))}
    </svg>
  );
}

function Part({ part, delay }: { part: SketchPart; delay: number }) {
  const style = { animationDelay: `${delay}s` };
  const colour = part.red ? RED : BLUE;
  const line = {
    className: "stroke",
    pathLength: 1,
    fill: "none",
    stroke: colour,
    strokeWidth: 3,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    style,
  } as const;
  const text = (words: string, x: number, y: number) => (
    <text x={x} y={y} fill={colour} fontSize="17" textAnchor="middle" style={style}>
      {words}
    </text>
  );
  if ("arrow" in part) return <path d={arrow(part.arrow, part.bend)} {...line} />;
  if ("text" in part) return text(part.text, part.x, part.y);
  return (
    <>
      <path d={ICONS[part.icon]} transform={`translate(${part.x} ${part.y})`} {...line} />
      {part.label && text(part.label, part.x, part.y + (LABEL_AT[part.icon] ?? 32))}
    </>
  );
}
