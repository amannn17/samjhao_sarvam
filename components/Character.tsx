// The topics as characters: flat shapes with faces. Their eyes are plain and dark, and only
// Chiku has white in his, so that he stays the one who is alive. A new topic can use one of
// these shapes, or add its own here.
import type { ReactNode } from "react";
import type { Shape, Topic } from "@/lessons/syllabus";

const DARK = "#231a33";

const Eyes = ({ x, y, gap = 26 }: { x: number; y: number; gap?: number }) => (
  <>
    <ellipse cx={x - gap} cy={y} rx="11" ry="15" fill={DARK} />
    <ellipse cx={x + gap} cy={y} rx="11" ry="15" fill={DARK} />
  </>
);

/** The edge of a coin: small bumps, all the way round. */
const BUMPS = Array.from({ length: 23 }, (_, i) => {
  const turn = (2 * Math.PI * i) / 22;
  return `${(130 + 118 * Math.cos(turn)).toFixed(1)} ${(130 + 118 * Math.sin(turn)).toFixed(1)}`;
});
const EDGE = `M${BUMPS[0]} ${BUMPS.slice(1).map((to) => `A17.5 17.5 0 0 1 ${to}`).join(" ")} Z`;

const BURNT = [[96, 44, 11], [38, 216, 9], [262, 186, 10], [212, 36, 10], [268, 92, 12], [128, 24, 7]];

const SHAPES: Record<Shape, { box: string; label: { x: number; y: number; size: number }; art: ReactNode }> = {
  coin: {
    box: "0 0 260 260",
    label: { x: 130, y: 212, size: 46 },
    art: (
      <>
        <path d={EDGE} fill="var(--green)" />
        <circle cx="130" cy="130" r="104" fill="none" stroke="#0f8f58" strokeWidth="6" />
        <path d="M52 92 A88 88 0 0 1 120 42" fill="none" stroke="#7fe3b4" strokeWidth="9" strokeLinecap="round" />
        <path d="M64 194 A92 92 0 0 0 216 160" fill="none" stroke="#0f8f58" strokeWidth="7" strokeLinecap="round" strokeDasharray="3 11" />
        <Eyes x={133} y={96} />
        <path d="M106 134 Q130 141 154 134 Q149 162 130 162 Q111 162 106 134 Z" fill="#4b1624" />
        <path d="M123 137 h6.5 v7 h-6.5 Z M131.5 137 h6.5 v7 h-6.5 Z" fill="#ffffff" />
      </>
    ),
  },
  drop: {
    box: "0 0 240 300",
    label: { x: 121, y: 254, size: 32 },
    art: (
      <>
        <path d="M120 0 C160 62 232 118 232 192 A112 108 0 0 1 8 192 C8 118 80 62 120 0 Z" fill="#1f8fe0" />
        <path d="M118 6 C156 66 214 118 214 184 A104 98 0 0 1 12 200 C2 120 84 62 118 6 Z" fill="var(--sky)" />
        <path d="M38 196 C38 166 52 142 70 122" fill="none" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" />
        <circle cx="84" cy="102" r="7" fill="#ffffff" />
        <Eyes x={121} y={148} gap={24} />
        <ellipse cx="121" cy="194" rx="12" ry="14" fill="#4b1624" />
      </>
    ),
  },
  roti: {
    box: "0 -18 318 318",
    label: { x: 148, y: 234, size: 44 },
    art: (
      <>
        <path d="M150 150 L150 0 A150 150 0 1 0 300 150 Z M168 132 L168 -18 A150 150 0 0 1 318 132 Z" fill="var(--orange)" stroke="#d9541a" strokeWidth="6" strokeLinejoin="round" />
        <path d="M150 12 V150 H288" fill="none" stroke="#ffc08f" strokeWidth="7" />
        {BURNT.map(([x, y, r]) => (
          <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.7} fill="#c4480f" />
        ))}
        <Eyes x={84} y={114} />
        <path d="M56 162 Q84 188 112 162" fill="none" stroke={DARK} strokeWidth="8" strokeLinecap="round" />
      </>
    ),
  },
};

export function Character({ topic, named = false }: { topic: Pick<Topic, "shape" | "short">; named?: boolean }) {
  const { box, label, art } = SHAPES[topic.shape];
  return (
    <svg className="character" viewBox={box} aria-hidden="true">
      {art}
      {named && (
        <text x={label.x} y={label.y} fontSize={label.size} textAnchor="middle" fill="var(--navy)">
          {topic.short}
        </text>
      )}
    </svg>
  );
}
