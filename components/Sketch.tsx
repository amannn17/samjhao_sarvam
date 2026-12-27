// Chiku's drawing of the whole topic, line by line, like a child with a pen. Each
// step of his explanation adds a part. lib/layouts.ts decides where everything goes.
import { ICONS } from "@/lib/icons";
import { PAGE, type Part as DrawnPart } from "@/lib/layouts";

const BLUE = "#1c3fb0";
const RED = "#d93a20";
const EACH = 0.45; // seconds between one thing and the next

/** How long one step takes to draw, in milliseconds. */
export const drawingTime = (parts: DrawnPart[]) => (0.5 + parts.length * EACH) * 1000;

export type Drawing = {
  steps: DrawnPart[][];
  upTo: number; // the last step that is on the page
  only: number | null; // going back to one step: the others are faint
};

/** A line with an arrowhead. "bend" is how far it curves to the left of where it is going. */
function arrow([x1, y1, x2, y2]: [number, number, number, number], bend: number): string {
  const long = Math.hypot(x2 - x1, y2 - y1);
  const cx = (x1 + x2) / 2 + ((y2 - y1) / long) * bend * 2;
  const cy = (y1 + y2) / 2 - ((x2 - x1) / long) * bend * 2;
  const angle = Math.atan2(y2 - cy, x2 - cx);
  const head = (turn: number) =>
    `${(x2 - 14 * Math.cos(angle + turn)).toFixed(1)} ${(y2 - 14 * Math.sin(angle + turn)).toFixed(1)}`;
  return `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2} M${head(0.5)} L${x2} ${y2} L${head(-0.5)}`;
}

/** A point on a circle, some way round it from the top, clockwise. */
const round = (x: number, y: number, r: number, turn: number) =>
  `${(x + r * Math.sin(turn * 2 * Math.PI)).toFixed(1)} ${(y - r * Math.cos(turn * 2 * Math.PI)).toFixed(1)}`;

/** A circle, cut from its centre into equal parts. */
const circle = (x: number, y: number, r: number, cut: number) =>
  `M${x} ${y - r} a${r} ${r} 0 1 1 -.1 0 Z${cut > 1 ? Array.from({ length: cut }, (_, i) => ` M${x} ${y} L${round(x, y, r, i / cut)}`).join("") : ""}`;

/** The first few of those parts, clockwise from the top. */
const slices = (x: number, y: number, r: number, some: number, of: number) =>
  Array.from({ length: some }, (_, i) => `M${x} ${y} L${round(x, y, r, i / of)} A${r} ${r} 0 0 1 ${round(x, y, r, (i + 1) / of)} Z`).join(" ");

export function Sketch({ steps, upTo, only }: Drawing) {
  return (
    // His words are in the speech bubble, so screen readers can skip the picture
    <svg className="sketch" viewBox={`0 0 ${PAGE.w} ${PAGE.h}`} aria-hidden="true">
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

function Part({ part, delay }: { part: DrawnPart; delay: number }) {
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
  if ("arrow" in part) return <path d={arrow(part.arrow, part.bend)} {...line} />;
  if ("line" in part) return <path d={`M${part.line[0]} ${part.line[1]} L${part.line[2]} ${part.line[3]}`} {...line} />;
  if ("cut" in part) return <path d={circle(part.x, part.y, part.r, part.cut)} {...line} />;
  if ("slices" in part) return <path className="fill" d={slices(part.x, part.y, part.r - 3, part.slices, part.of)} fill={colour} fillOpacity={0.28} style={style} />;
  if ("icon" in part)
    return (
      <path
        d={ICONS[part.icon].d}
        transform={`translate(${part.x} ${part.y}) scale(${part.size})`}
        {...line}
        strokeWidth={3 / part.size}
      />
    );
  return (
    <text x={part.x} y={part.y} fill={colour} fontSize={17 * (part.size ?? 1)} textAnchor={part.left ? "start" : "middle"} style={style}>
      {part.text}
    </text>
  );
}
