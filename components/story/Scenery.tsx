// The cut-paper pictures behind the homepage. Every picture is 1440 by 900, stands on the bottom of
// the screen, and is made of layers. "depth" is how much a layer moves: far things move less.
// They are drawn well past both sides, because on a laptop the middle moves to the right.
import { Fragment, memo, useId, type ReactNode } from "react";
import css from "./story.module.css";

const LEFT = -420;
const WIDE = 2280;
const RIGHT = LEFT + WIDE;
const NAVY = "#1b2350";
const CLOUD = "M0 60 C-34 60 -36 14 2 16 C8 -22 66 -26 78 6 C112 -12 146 20 128 44 C132 58 120 60 112 60 Z";

const many = <T,>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i));

/** The same "random" numbers every time, so that the server and the browser draw the same picture. */
function dice(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

export function Layer({ depth, flat = false, className = "", children }: { depth: number; flat?: boolean; className?: string; children: ReactNode }) {
  return (
    <svg className={`${css.layer} ${flat ? "" : css.cut} ${className}`} data-depth={depth} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g className={css.art}>{children}</g>
    </svg>
  );
}

const Cloud = ({ x, y, size }: { x: number; y: number; size: number }) => <path transform={`translate(${x} ${y}) scale(${size})`} d={CLOUD} fill="#fff" />;

/** The torn edge of a sheet of paper, over the sheet before it. */
export const TornEdge = memo(function TornEdge({ colour, seed }: { colour: string; seed: number }) {
  const roll = dice(seed + 7);
  const tear = (top: number) => `M0 28 ${many(121, (i) => `L${i * 12} ${(top + roll() * 7).toFixed(1)}`).join(" ")} L1440 28 Z`;
  return (
    <svg className={css.torn} viewBox="0 0 1440 27" preserveAspectRatio="none" aria-hidden="true">
      <path d={tear(3)} fill="#fff" />
      <path d={tear(13)} fill={colour} />
    </svg>
  );
});

// ---- The rooftops, by day and by night. The colours are in story.module.css

function Houses({ seed, ground, low, high, colour }: { seed: number; ground: number; low: number; high: number; colour: string }) {
  const roll = dice(seed);
  const houses: ReactNode[] = [];
  for (let x = LEFT; x < RIGHT; ) {
    const width = Math.round(95 + roll() * 95);
    const top = Math.round(ground - low - roll() * (high - low));
    const windows = many(Math.floor((width - 26) / 36), (i) => many(2, (j) => ({ x: x + 16 + i * 36, y: top + 26 + j * 46, lit: roll() > 0.45 }))).flat();
    const tank = roll() > 0.45;
    const aerial = roll() > 0.6;
    houses.push(
      <g key={x} fill={colour}>
        <rect x={x} y={top} width={width + 2} height={500} />
        <rect x={x - 5} y={top - 9} width={width + 12} height={14} rx={3} />
        {windows.map((w) => (
          <rect key={`${w.x} ${w.y}`} x={w.x} y={w.y} width={19} height={27} rx={3} fill={w.lit ? "var(--lit)" : "var(--dark)"} opacity={w.lit ? 1 : 0.35} />
        ))}
        {tank && (
          <g transform={`translate(${x + 14} ${top - 8})`}>
            <rect y={-54} width={58} height={46} rx={8} />
            <rect x={5} y={-62} width={48} height={10} rx={4} />
            <path d="M8 -8 V0 M50 -8 V0" stroke={colour} strokeWidth={7} />
            <path d="M0 -40 h58 M0 -24 h58" stroke="#1b235033" strokeWidth={4} />
          </g>
        )}
        {aerial && <path d={`M${x + width - 22} ${top - 8} v-56 m-17 10 h34 m-28 13 h22`} stroke={colour} strokeWidth={5} fill="none" />}
      </g>,
    );
    x += width;
  }
  return houses;
}

const RAYS = many(18, (i) => {
  const at = (turn: number) => `${(720 + 1700 * Math.cos(turn)).toFixed()} ${(430 + 1700 * Math.sin(turn)).toFixed()}`;
  const turn = (i * Math.PI) / 9;
  return `M720 430 L${at(turn)} L${at(turn + 0.17)} Z`;
}).join(" ");

const STARS = (() => {
  const roll = dice(11);
  const all = many(80, () => ({ x: Math.round(LEFT + roll() * WIDE), y: Math.round(roll() * 560), size: +(0.3 + roll() * 0.6).toFixed(2) }));
  const behindWords = (s: { x: number; y: number }) => s.x > -270 && s.x < 440 && s.y > 120 && s.y < 440; // on a laptop
  return all.filter((s) => Math.abs(s.x - 720) > 250 && !behindWords(s)); // and not on the moon
})();

export const Rooftops = memo(function Rooftops() {
  return (
    <>
      <Layer depth={0.1} flat>
        <path d={RAYS} fill="var(--ray)" />
        <circle cx={720} cy={450} r={250} fill="var(--ray)" />
        <circle cx={720} cy={450} r={205} fill="var(--sun)" />
        <g className={css.stars} fill="#fff3c4">
          {STARS.map((s) => (
            <path key={`${s.x} ${s.y}`} transform={`translate(${s.x} ${s.y}) scale(${s.size})`} d="M0 -10 L3 -3 L10 0 L3 3 L0 10 L-3 3 L-10 0 L-3 -3 Z" />
          ))}
        </g>
      </Layer>
      <Layer depth={0.3}>
        <Houses seed={21} ground={700} low={95} high={185} colour="var(--far)" />
      </Layer>
      <Layer depth={0.45}>
        <Houses seed={5} ground={740} low={70} high={140} colour="var(--near)" />
      </Layer>
    </>
  );
});

/** The wall that Chiku leans on, with his fingers over it. */
export const Wall = memo(function Wall() {
  const jaali = useId(); // there are two walls, and a hidden one can't lend its pattern
  return (
    <Layer depth={1}>
      <defs>
        <pattern id={jaali} width={60} height={60} patternUnits="userSpaceOnUse">
          <path d="M30 6 Q48 30 30 54 Q12 30 30 6 Z M6 30 Q30 12 54 30 Q30 48 6 30 Z" fill="#1d42b8" />
        </pattern>
      </defs>
      <rect x={LEFT} y={668} width={WIDE} height={400} fill="#2450d8" />
      <rect x={LEFT} y={700} width={WIDE} height={360} fill={`url(#${jaali})`} />
      <rect x={LEFT} y={660} width={WIDE} height={26} rx={4} fill="#3f6bf0" />
      <path d="M600 659 V671 M625 659 V671 M650 659 V671 M790 659 V671 M815 659 V671 M840 659 V671" stroke="#b56f45" strokeWidth={22} strokeLinecap="round" />
    </Layer>
  );
});

// ---- The classroom. The students are only ever seen from behind

const HAIR = {
  short: (
    <>
      <ellipse cy={-6} rx={54} ry={60} />
      <path d="M-46 24 L-36 46 L-24 34 L-10 50 L4 36 L18 50 L30 34 L42 44 L47 22 Z" />
    </>
  ),
  bob: (
    <>
      <path d="M-62 46 C-70 -30 -50 -70 0 -70 S70 -30 62 46 L46 54 34 46 18 56 0 48 -18 56 -34 46 -46 54 Z" />
      <path d="M-58 -26 Q0 -52 58 -26" fill="none" stroke="#ffa9cf" strokeWidth={11} />
    </>
  ),
  bun: (
    <>
      <ellipse cy={-4} rx={54} ry={60} />
      <circle cy={-70} r={27} />
      <path d="M-12 -84 Q0 -94 13 -82 M-18 -68 Q0 -56 18 -66" fill="none" stroke="#4b3d66" strokeWidth={5} strokeLinecap="round" />
      <ellipse cy={-48} rx={22} ry={7} fill="#1fb573" />
    </>
  ),
  plaits: (
    <>
      <ellipse cy={-6} rx={56} ry={60} />
      <path d="M0 -64 V46" stroke="#8a6a58" strokeWidth={4} />
      {[-1, 1].map((side) => (
        <Fragment key={side}>
          {many(4, (i) => (
            <g key={i}>
              <ellipse cx={side * (48 + i * 2)} cy={34 + i * 21} rx={15} ry={14} />
              <path d={`M${side * (40 + i * 2)} ${28 + i * 21} l${side * 14} 9`} stroke="#4b3d66" strokeWidth={4} />
            </g>
          ))}
          <path d={`M${side * 54} 114 l-16 -10 v22 Z M${side * 54} 114 l16 -10 v22 Z`} fill="#d93a20" />
        </Fragment>
      ))}
    </>
  ),
};

type Kid = [x: number, y: number, hair: keyof typeof HAIR, skin: string, hand: boolean];
const BACK: Kid[] = [
  [-60, 640, "bob", "#b56f45", false],
  [140, 652, "short", "#9a5836", true],
  [340, 640, "bun", "#8a4f30", false],
  [560, 655, "short", "#b56f45", true],
  [790, 640, "plaits", "#8a4f30", true],
  [1010, 652, "short", "#c98a5e", false],
  [1220, 640, "bob", "#b56f45", true],
  [1430, 650, "plaits", "#9a5836", false],
];
const FRONT: Kid[] = [
  [40, 800, "plaits", "#b56f45", true],
  [250, 812, "short", "#c98a5e", false],
  [455, 800, "bob", "#9a5836", false],
  [670, 806, "bun", "#b56f45", false],
  [900, 800, "short", "#8a4f30", true],
  [1115, 808, "plaits", "#c98a5e", false],
  [1330, 800, "bun", "#8a4f30", false],
];
const BAGS = [null, "#1fb573", "#2450d8"];
const HOOK = "M160 72 C160 54 190 52 190 29 C190 7 162 0 145 10 C136 15 132 23 133 31";

function Student({ kid: [x, y, hair, skin, hand], i }: { kid: Kid; i: number }) {
  const bag = BAGS[i % 3];
  return (
    <g transform={`translate(${x} ${y})`}>
      {hand && (
        <g className={css.arm} style={{ animationDelay: `${-i * 0.3}s` }} strokeLinecap="round" stroke={skin} fill={skin}>
          <path d="M88 170 V14" stroke="#fff" strokeWidth={42} />
          <path d="M67 20 h42" stroke="#2450d8" strokeWidth={8} strokeLinecap="butt" />
          <path d="M88 0 V-52" strokeWidth={25} />
          <circle cx={88} cy={-66} r={21} stroke="none" />
          <path d="M72 -74 L64 -100 M83 -80 L80 -110 M94 -80 L97 -110 M104 -74 L113 -98 M106 -58 L120 -70" strokeWidth={10} />
        </g>
      )}
      <path d="M-104 300 V130 Q-98 78 -30 74 H30 Q98 78 104 130 V300 Z" fill="#fff" />
      <path d="M-104 300 V150 Q-90 200 -84 300 Z M104 300 V150 Q90 200 84 300 Z" fill="#d5e2f7" />
      <path d="M-22 40 H22 V84 Q0 98 -22 84 Z" fill={skin} />
      <path d="M-22 56 Q0 70 22 56 V48 H-22 Z" fill="#0002" />
      <path d="M-40 76 Q0 100 40 76 L46 92 Q0 122 -46 92 Z" fill="#eef4ff" stroke="#b9cbe8" strokeWidth={3} />
      {bag && (
        <>
          <path d="M-62 82 V300 M62 82 V300" stroke={bag} strokeWidth={19} />
          <rect x={-62} y={150} width={124} height={190} rx={24} fill={bag} />
          <path d="M-36 196 H36" stroke="#1b235055" strokeWidth={7} strokeLinecap="round" />
        </>
      )}
      <path d="M-55 4 h.1 M55 4 h.1" stroke={skin} strokeWidth={24} strokeLinecap="round" />
      <g fill="#231a33">
        {HAIR[hair]}
        <path d="M-34 -34 Q-16 -56 10 -56 M-42 -8 Q-32 -34 -14 -42 M36 -30 Q44 -14 44 6" fill="none" stroke="#4b3d66" strokeWidth={5} strokeLinecap="round" />
      </g>
      <g className={css.lostMark} style={{ transitionDelay: `${(0.1 + ((i * 4) % 9) * 0.08).toFixed(2)}s` }}>
        <g transform="translate(-96 -166) scale(.6)" fill="none" strokeLinecap="round">
          <path d={HOOK} stroke={NAVY} strokeWidth={30} />
          <path d="M160 102 h.1" stroke={NAVY} strokeWidth={38} />
          <path d={HOOK} stroke="#ffc928" strokeWidth={18} />
          <path d="M160 102 h.1" stroke="#ffc928" strokeWidth={24} />
        </g>
      </g>
    </g>
  );
}

const Window = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 330)`}>
    <rect width={230} height={250} rx={6} fill="#a65a2a" />
    <rect x={14} y={14} width={202} height={222} fill="#9fdcff" />
    <path d="M14 170 q50 -46 100 -8 t102 -20 v94 h-202 Z" fill="#1fb573" />
    <Cloud x={60} y={60} size={0.7} />
    <path d="M115 14 V236 M14 125 h202" stroke="#a65a2a" strokeWidth={10} />
  </g>
);

export const Classroom = memo(function Classroom() {
  return (
    <>
      <Layer depth={0.15} flat>
        <rect x={LEFT} y={560} width={WIDE} height={400} fill="#e9742f" />
        <rect x={LEFT} y={552} width={WIDE} height={14} fill="#c95a1d" />
        {[-20, 370, 850, 1230].map((x) => (
          <Window key={x} x={x} />
        ))}
      </Layer>
      <Layer depth={0.6} className={css.students}>
        {BACK.map((kid, i) => (
          <Student key={i} kid={kid} i={i} />
        ))}
      </Layer>
      <Layer depth={1} className={css.students}>
        {FRONT.map((kid, i) => (
          <Student key={i} kid={kid} i={i + 1} />
        ))}
      </Layer>
    </>
  );
});

// ---- The shelf of topics

const Book = ({ x, height, width, colour, lines = "#fff" }: { x: number; height: number; width: number; colour: string; lines?: string }) => (
  <g transform={`translate(${x} ${492 - height})`}>
    <rect width={width} height={height} rx={4} fill={colour} />
    <path d={`M5 15 h${width - 10} M5 ${height - 16} h${width - 10}`} stroke={lines} strokeWidth={4} opacity={0.7} />
  </g>
);

const Board = ({ y }: { y: number }) => (
  <g transform={`translate(400 ${y})`}>
    <path d="M30 20 v46 l46 -46 Z M610 20 v46 l-46 -46 Z" fill="#8a4a22" />
    <rect width={640} height={24} rx={4} fill="#c4742f" />
    <rect width={640} height={7} rx={4} fill="#e59a52" />
    <path d="M30 14 q90 6 170 -1 t190 2 190 -2" fill="none" stroke="#a65a2a" strokeWidth={2.5} />
  </g>
);

export const Shelf = memo(function Shelf() {
  return (
    <>
      <Layer depth={0.15} flat>
        <defs>
          <pattern id="questions" width={96} height={96} patternUnits="userSpaceOnUse">
            <path d="M22 28 c0 -16 24 -16 24 0 0 10 -12 10 -12 20 M34 60 v.1 M70 76 c0 -16 24 -16 24 0 0 10 -12 10 -12 20 M82 12 v.1" fill="none" stroke="#ff95c2" strokeWidth={7} strokeLinecap="round" />
          </pattern>
        </defs>
        <rect x={LEFT} y={-300} width={WIDE} height={1300} fill="url(#questions)" />
      </Layer>
      <Layer depth={0.4}>
        <Board y={492} />
        <Board y={706} />
        <Book x={424} width={26} height={112} colour="#2450d8" />
        <Book x={452} width={22} height={94} colour="#1fb573" />
        <g transform="rotate(12 486 492)">
          <Book x={480} width={22} height={104} colour="#ffc928" lines={NAVY} />
        </g>
        <Book x={966} width={24} height={100} colour="#d93a20" />
        <Book x={992} width={28} height={118} colour="#4db5ff" />
        <g transform="translate(712 492)">
          <path d="M-24 -36 H24 L17 0 H-17 Z" fill="#fff" />
          <path d="M-19 -24 H19" stroke="#2450d8" strokeWidth={5} />
          {[-52, -26, 0, 26, 52].map((turn, i) => (
            <path key={turn} transform={`rotate(${turn} 0 -36)`} d="M0 -36 C-16 -62 -12 -88 0 -104 C12 -88 16 -62 0 -36 Z" fill={i % 2 ? "#168f5a" : "#1fb573"} />
          ))}
        </g>
        <g transform="translate(445 706)">
          <path d="M0 -6 V-28 M-24 -3 H24" stroke="#7a3a1c" strokeWidth={9} strokeLinecap="round" />
          <circle cy={-66} r={38} fill="#4db5ff" />
          <path d="M-26 -84 q16 -14 30 -3 t-6 18 -18 14 -12 -10 Z M8 -54 q20 -14 24 -2 t-18 22 Z" fill="#1fb573" />
          <path d="M-30 -100 A47 47 0 0 1 12 -20" fill="none" stroke="#7a3a1c" strokeWidth={6} />
        </g>
        <g transform="translate(995 706)">
          <path transform="scale(.8)" d="M0 -86 C46 -86 56 -54 56 -38 C56 -12 34 0 0 0 S-56 -12 -56 -38 C-56 -54 -46 -86 0 -86 Z" fill="#e2683a" />
          <rect x={-17} y={-60} width={34} height={8} rx={4} fill="#4b1624" />
          <path d="M-40 -24 Q0 -8 40 -24" fill="none" stroke="#ffc928" strokeWidth={6} strokeDasharray="1 11" strokeLinecap="round" />
        </g>
      </Layer>
    </>
  );
});

/** Chiku peeks over it, under the shelf. */
export const Blanket = memo(function Blanket() {
  return (
    <Layer depth={0.8} className={css.over}>
      <path d={`M${LEFT} 900 V872 Q520 838 720 852 T1160 850 Q1500 838 ${RIGHT} 870 V1000 H${LEFT} Z`} fill="#2450d8" />
      <path d={`M${LEFT} 890 Q520 858 720 872 T1160 870 Q1500 858 ${RIGHT} 890`} fill="none" stroke="#ffc928" strokeWidth={7} strokeDasharray="18 14" />
    </Layer>
  );
});

// ---- The sound of eleven languages

export const Sky = memo(function Sky() {
  return (
    <>
      <Layer depth={0.1} flat>
        {many(7, (i) => (
          <circle key={i} cx={852} cy={640} r={1250 - i * 175} fill={i % 2 ? "#4db5ff" : "#66c1ff"} />
        ))}
      </Layer>
      <Layer depth={0.2}>
        <Cloud x={905} y={470} size={0.7} />
        <Cloud x={1130} y={360} size={1.2} />
      </Layer>
    </>
  );
});

const RIBBONS = [
  { y: 708, tall: 58, colour: "#ffa9cf", seconds: 11 },
  { y: 738, tall: 46, colour: "#d93a20", seconds: 7 },
  { y: 768, tall: 52, colour: "#ffc928", seconds: 13 },
  { y: 800, tall: 40, colour: "#1fb573", seconds: 8 },
  { y: 834, tall: 34, colour: "#2450d8", seconds: 12 },
];

export const Ribbons = memo(function Ribbons() {
  return RIBBONS.map(({ y, tall, colour, seconds }, i) => (
    <Layer key={colour} depth={0.5 + i * 0.12} className={css.over}>
      <path
        className={css.ribbon}
        style={{ animationDuration: `${seconds}s` }}
        d={`M${LEFT} ${y} ${`q60 ${-tall} 120 0 t120 0 `.repeat(Math.ceil((WIDE + 960) / 240))} V1100 H${LEFT} Z`}
        fill={colour}
      />
    </Layer>
  ));
});

// ---- Chiku's desk

export const Desk = memo(function Desk() {
  return (
    <>
      <Layer depth={0.15} flat>
        {many(8, (i) => (
          <g key={i} transform={`translate(${LEFT} ${i * 150 - 100})`}>
            <rect width={WIDE} height={146} fill={i % 2 ? "#eca25d" : "#e6984f"} />
            <path d="M0 50 q300 26 700 -4 t760 10 820 -8 M0 100 q420 -22 800 6 t1480 -8" fill="none" stroke="#cf7f3a" strokeWidth={3} opacity={0.6} />
          </g>
        ))}
      </Layer>
      <Layer depth={0.5}>
        <g transform="translate(1000 480) rotate(24)">
          <rect x={-11} y={-150} width={22} height={230} fill="#d93a20" />
          <path d="M-11 -150 L0 -186 L11 -150 Z" fill="#ffe1b0" />
          <path d="M-4 -174 L0 -186 L4 -174 Z" fill="#231a33" />
          <rect x={-11} y={80} width={22} height={20} fill="#c9ced9" />
          <rect x={-11} y={98} width={22} height={22} rx={6} fill="#ffa9cf" />
          <path d="M-4 -150 V80" stroke="#ff7a60" strokeWidth={5} />
        </g>
        <g transform="translate(1120 640) rotate(-14)">
          <rect x={-190} y={-22} width={380} height={46} rx={4} fill="#ffd75c" />
          <path d={many(24, (i) => `M${-180 + i * 15.5} -22 v${i % 5 ? 12 : 20}`).join(" ")} stroke={NAVY} strokeWidth={2.5} />
        </g>
        <g transform="translate(1105 380)">
          <ellipse cy={8} rx={84} ry={80} fill="#fff" />
          <ellipse cy={4} rx={60} ry={57} fill="#d8e6fb" />
          <circle r={49} fill="#fff" />
          <circle r={41} fill="#b8672f" />
          <path d="M-22 -14 Q0 -28 20 -12" fill="none" stroke="#dd9a62" strokeWidth={6} strokeLinecap="round" />
        </g>
        <g transform="translate(505 850) rotate(-18)">
          <rect x={-46} y={-26} width={92} height={52} rx={9} fill="#fff" />
          <path d="M-46 -26 h42 v52 h-42 Z" fill="#2450d8" />
          <path d="M-46 -10 h42 M-46 8 h42" stroke="#fff" strokeWidth={4} />
        </g>
        <path d="M520 700 q26 -18 40 6 t-24 24 M930 700 q-20 -16 -34 4 t18 22" fill="none" stroke="#ffe1b0" strokeWidth={7} />
        <g transform="translate(210 800) rotate(12)">
          <rect x={-90} y={-60} width={180} height={120} rx={4} fill="#ffa9cf" />
          <path d="M-60 -22 H50 M-60 6 H30" stroke={NAVY} strokeWidth={6} strokeLinecap="round" />
        </g>
      </Layer>
    </>
  );
});

// ---- What Chiku imagines before he draws it: the water cycle, as a place

const TREES = (() => {
  const roll = dice(3);
  return many(26, (i) => ({ x: Math.round(700 + i * 46 + roll() * 20), y: Math.round(720 - Math.sin(i / 3) * 12 + roll() * 18), dark: i % 3 === 0 }));
})();

const Tag = ({ x, y, width, children }: { x: number; y: number; width: number; children: string }) => (
  <>
    <rect x={x - width / 2} y={y - 22} width={width} height={34} rx={9} fill="#fff" />
    <text x={x} y={y + 3} fontSize={23} fontWeight={700} textAnchor="middle" fill={NAVY}>
      {children}
    </text>
  </>
);

/** "upTo" is how many of the four steps can be seen. */
export const Landscape = memo(function Landscape({ upTo }: { upTo: number }) {
  const step = (n: number) => `${css.step} ${upTo >= n ? css.seen : ""}`;
  const river = "M790 706 C760 740 860 752 800 782 S650 800 600 830";
  return (
    <>
      <Layer depth={0.12}>
        <circle cx={560} cy={520} r={330} fill="#d4f2ff" />
        <circle cx={560} cy={520} r={220} fill="#e8f9ff" />
        <Cloud x={1040} y={380} size={1.3} />
      </Layer>
      <Layer depth={0.25}>
        <path d={`M${LEFT} 1000 V660 L-240 560 L-80 660 L90 520 L300 690 L470 610 L640 720 L860 530 L980 640 L1130 500 L1330 650 L1520 540 L${RIGHT} 660 V1000 Z`} fill="#8bbfe8" />
        <path d="M860 530 l-46 40 24 -6 18 16 20 -18 28 10 Z M1130 500 l-52 36 28 -4 20 16 22 -18 32 14 Z M90 520 l-42 34 26 -4 16 14 20 -14 26 12 Z" fill="#fff" />
      </Layer>
      <Layer depth={0.4}>
        <path d={`M${LEFT} 1000 V740 Q-200 650 40 730 T420 740 T760 690 T1080 660 T1400 700 T${RIGHT} 690 V1000 Z`} fill="#38c587" />
        {TREES.map((t) => (
          <g key={t.x} transform={`translate(${t.x} ${t.y})`}>
            <path d="M0 0 v22" stroke="#7a3a1c" strokeWidth={6} />
            <path d="M-19 6 L0 -44 L19 6 Z" fill={t.dark ? "#0f7a4b" : "#168f5a"} />
          </g>
        ))}
      </Layer>
      <Layer depth={0.55} flat>
        <path className={`${css.river} ${upTo >= 4 ? css.flowing : ""}`} d={river} fill="none" stroke="#1f8fe0" strokeWidth={30} strokeLinecap="round" />
        <g className={step(4)}>
          <path className={css.flow} d={river} fill="none" stroke="#c9ecff" strokeWidth={5} strokeLinecap="round" />
        </g>
      </Layer>
      <Layer depth={0.7}>
        <path d={`M${LEFT} 1000 V800 Q-300 780 -180 800 T60 800 T300 800 T500 800 Q640 800 690 870 L700 1000 Z`} fill="#2f8fe6" />
        <path d={`M${LEFT} 836 Q-300 818 -180 836 T60 836 T300 836 T480 836 T640 850 M${LEFT} 872 Q-240 856 -120 872 T120 872 T360 872 T560 872`} fill="none" stroke="#8fd0ff" strokeWidth={6} strokeLinecap="round" />
        <g transform="translate(330 806)">
          <path d="M-62 0 H62 L44 30 H-44 Z" fill="#d93a20" />
          <path d="M0 -4 V-96 L52 -14 Z" fill="#fff" />
          <path d="M-6 -14 V-80 L-40 -14 Z" fill="#ffc928" />
        </g>
        <path d={`M690 1000 Q700 850 900 850 T1300 830 T${RIGHT} 850 V1000 Z`} fill="#1fb573" />
      </Layer>
      <Layer depth={0.3} className={css.over}>
        <g className={step(1)}>
          <g className={css.sunrays} fill="#ffc928">
            {many(12, (i) => (
              <path key={i} transform={`translate(565 470) rotate(${i * 30})`} d="M-11 -58 L0 -88 L11 -58 Z" />
            ))}
          </g>
          <circle cx={565} cy={470} r={52} fill="#ffc928" />
          <circle cx={558} cy={463} r={38} fill="#ffd95e" />
          <g fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round">
            {many(3, (i) => (
              <path key={i} className={css.steam} style={{ animationDelay: `${-i * 0.6}s` }} d={`M${530 + i * 36} 770 q-16 -20 0 -40 t0 -40`} />
            ))}
          </g>
          <Tag x={582} y={652} width={150}>
            Evaporation
          </Tag>
        </g>
        <g className={step(2)}>
          <g transform="translate(748 440) scale(1.25)">
            <path d={CLOUD} fill="#8fa6cf" />
            <path transform="translate(4 -7)" d={CLOUD} fill="#fff" />
            {many(7, (i) => (
              <circle key={i} cx={12 + i * 17} cy={34 + (i % 2) * 13} r={4.5} fill="#4db5ff" />
            ))}
          </g>
          <Tag x={826} y={428} width={164}>
            Condensation
          </Tag>
        </g>
        <g className={step(3)}>
          <g stroke="#2f7fe0" strokeWidth={7} strokeLinecap="round">
            {many(6, (i) => (
              <path key={i} className={css.rain} style={{ animationDelay: `${-i * 0.23}s` }} d={`M${762 + i * 26} ${540 + (i % 2) * 16} l-5 24`} />
            ))}
          </g>
          <Tag x={826} y={632} width={70}>
            Rain
          </Tag>
        </g>
        <g className={step(4)}>
          <Tag x={594} y={812} width={190}>
            Back to the sea
          </Tag>
        </g>
      </Layer>
    </>
  );
});
