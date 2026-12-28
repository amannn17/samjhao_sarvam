// Chiku, drawn from simple shapes. The curl shows his mood: "?" when he is
// curious, a tight coil when he thinks, and "!" when he gets it. The red band is
// the dot in both marks. "show" is "speak" with his eyes on the drawing below, and
// "kind" is for hints: a warm smile, never a laugh. In a long silence he plays with his
// hair ("twirl"), or his pencil falls and he ducks to fetch it ("drop").
import type { ReactNode } from "react";
import { markPath } from "@/lib/mark";

export type Mouth = "closed" | "small" | "open" | "round";
export type Pose = "wait" | "listen" | "think" | "speak" | "twirl" | "drop" | "show" | "kind" | "grin" | "wow" | "write";

const MOUTHS: Record<Mouth, ReactNode> = {
  closed: (
    <>
      <path d="M144 230 C152 234 168 234 176 230" fill="none" stroke="#231a33" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  small: (
    <>
      <path d="M142 224 C150 221 170 221 178 224 C179 238 170 243 160 243 C150 243 141 238 142 224 Z" fill="#4b1624" />
      <path d="M147 223 L154 222.3 L154 228 C150 229 147 227 147 223 Z" fill="#ffffff" />
      <path d="M165 222.3 L173 223 C173 227 170 229 165 228 Z" fill="#ffffff" />
    </>
  ),
  open: (
    <>
      <path d="M134 221 C146 217 174 217 186 221 C188 242 176 252 160 252 C144 252 132 242 134 221 Z" fill="#4b1624" />
      <path d="M144 242 C151 236 169 236 176 242 C172 249 167 252 160 252 C153 252 148 249 144 242 Z" fill="#ef7a6a" />
      <path d="M140 219.6 L153 218 L153 227 C148 229 141 227 140 219.6 Z" fill="#ffffff" />
      <path d="M165 218 L180 219.6 C179 227 171 229 165 227 Z" fill="#ffffff" />
    </>
  ),
  round: (
    <>
      <ellipse cx="160" cy="233" rx="13" ry="15" fill="#4b1624" />
      <ellipse cx="160" cy="242" rx="7" ry="5" fill="#ef7a6a" />
    </>
  ),
};

/** A white eye, so that you can see where he looks: "dx" and "dy" are that way. On the home screen
    his gaze also follows the student, through --look-x and --look-y. It closes when he blinks. */
const Eye = ({ x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }) => (
  <g className="eye">
    <ellipse cx={x} cy={y} rx="31" ry="33" fill="#ffffff" />
    <g className="gaze">
      <circle cx={x + dx} cy={y + dy} r="19" fill="#231a33" />
      <circle cx={x + dx + 6} cy={y + dy - 8} r="6" fill="#ffffff" />
    </g>
  </g>
);

/** His hair is combed: a few lighter lines follow it. */
const Strands = () => (
  <path d="M80 134 C94 110 118 98 142 96 M96 142 C104 126 114 116 126 110 M196 98 C222 104 240 120 248 142 M212 118 C226 126 236 138 240 150" fill="none" stroke="#4b3d66" strokeWidth="4.5" strokeLinecap="round" />
);

/** The knitting of his jumper and the light on his face. Every drawing of him uses them, so they are in app/layout.tsx, once. */
export const ChikuPaint = () => (
  <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
    <defs>
      <pattern id="knit" width="20" height="22" patternUnits="userSpaceOnUse">
        <path d="M0 0 H20 V22 H0 Z" fill="#2450d8" />
        <path d="M0 6 l5 5 5 -5 5 5 5 -5" fill="none" stroke="#3f6bf0" strokeWidth="3" />
        <path d="M0 17 l5 5 5 -5 5 5 5 -5" fill="none" stroke="#1d42b8" strokeWidth="3" />
      </pattern>
      <radialGradient id="skin" cx=".42" cy=".5" r=".62">
        <stop offset="0" stopColor="#c17b4f" />
        <stop offset=".7" stopColor="#b56f45" />
        <stop offset="1" stopColor="#a15f39" />
      </radialGradient>
    </defs>
  </svg>
);

const POSES: Record<Pose, (mouth: Mouth, mark: number) => ReactNode> = {
  wait: (_, mark) => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="url(#knit)" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(0 160 260)">
      <path key="wait" className={`curl ${mark ? "held" : ""}`} d={markPath(mark)} fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="url(#skin)" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <Strands />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path transform="translate(0 -11)" d="M98 154 C106 145 118 144 128 150" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path transform="translate(0 -11)" d="M192 150 C202 144 214 145 222 154" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <Eye x={114} y={184} dx={0} dy={1} />
      <Eye x={206} y={184} dx={0} dy={1} />
      <path d="M138 225 C150 239 170 239 182 225" fill="none" stroke="#231a33" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M153 208 C157 213 164 213 167 208" fill="none" stroke="#9a5836" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="88" cy="218" rx="13" ry="8" fill="#d9764f" />
      <ellipse cx="232" cy="218" rx="13" ry="8" fill="#d9764f" />
      <g transform="rotate(-24 262 160)">
      <path d="M256 122 L268 122 L268 184 L256 184 Z" fill="#d93a20" />
      <path d="M256 122 L262 106 L268 122 Z" fill="#ffe1b0" />
      <path d="M260 111 L262 106 L264 111 Z" fill="#231a33" />
      <path d="M256 178 L268 178 L268 188 L256 188 Z" fill="#ffffff" />
      </g>
      </g>
      <path d="M43 322 L43 312 M58 322 L58 308 M73 322 L73 312" fill="none" stroke="#b56f45" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M247 322 L247 312 M262 322 L262 308 M277 322 L277 312" fill="none" stroke="#b56f45" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  listen: () => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="url(#knit)" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(-6 160 260)">
      <path key="listen" className="curl" d="M160 72 C160 54 190 52 190 29 C190 7 162 0 145 10 C136 15 132 23 133 31" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="url(#skin)" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <Strands />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path transform="translate(0 -11)" d="M98 160 C106 152 118 151 127 155" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path transform="translate(0 -11)" d="M193 150 C203 144 215 146 223 154" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <Eye x={115.2} y={184.8} dx={-4} dy={2} />
      <Eye x={206} y={184.8} dx={-4} dy={2} />
      <path d="M142 226 C152 236 172 236 182 226" fill="none" stroke="#231a33" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M153 208 C157 213 164 213 167 208" fill="none" stroke="#9a5836" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="88" cy="218" rx="13" ry="8" fill="#d9764f" />
      <ellipse cx="232" cy="218" rx="13" ry="8" fill="#d9764f" />
      <g transform="rotate(-24 262 160)">
      <path d="M256 122 L268 122 L268 184 L256 184 Z" fill="#d93a20" />
      <path d="M256 122 L262 106 L268 122 Z" fill="#ffe1b0" />
      <path d="M260 111 L262 106 L264 111 Z" fill="#231a33" />
      <path d="M256 178 L268 178 L268 188 L256 188 Z" fill="#ffffff" />
      </g>
      </g>
      <path d="M60 336 C44 312 38 286 42 258" fill="none" stroke="#2450d8" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M42 262 L42 246" fill="none" stroke="#b56f45" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="40" cy="226" rx="20" ry="23" fill="#b56f45" />
      <path d="M54 232 C62 224 64 214 62 206" fill="none" stroke="#b56f45" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34 216 L36 230" fill="none" stroke="#9a5836" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M44 213 L45 227" fill="none" stroke="#9a5836" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  twirl: () => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="url(#knit)" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(7 160 260)">
      <path key="twirl" className="twirled" d="M160 72 C160 54 190 52 190 29 C190 7 162 0 145 10 C136 15 132 23 133 31" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="url(#skin)" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <Strands />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path transform="translate(0 -11)" d="M98 160 C106 152 118 151 127 155" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path transform="translate(0 -11)" d="M193 150 C203 144 215 146 223 154" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <Eye x={120} y={183.2} dx={7.8} dy={-7.8} />
      <Eye x={211.4} y={183.2} dx={7.7} dy={-7.9} />
      <path d="M158 228 C166 232 176 231 182 225" fill="none" stroke="#231a33" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M153 208 C157 213 164 213 167 208" fill="none" stroke="#9a5836" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="88" cy="218" rx="13" ry="8" fill="#d9764f" />
      <ellipse cx="232" cy="218" rx="13" ry="8" fill="#d9764f" />
      <g transform="rotate(-24 262 160)">
      <path d="M256 122 L268 122 L268 184 L256 184 Z" fill="#d93a20" />
      <path d="M256 122 L262 106 L268 122 Z" fill="#ffe1b0" />
      <path d="M260 111 L262 106 L264 111 Z" fill="#231a33" />
      <path d="M256 178 L268 178 L268 188 L256 188 Z" fill="#ffffff" />
      </g>
      </g>
      <path d="M70 340 C32 320 10 286 14 236" fill="none" stroke="#2450d8" strokeWidth="38" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 236 C12 160 44 96 112 58" fill="none" stroke="#b56f45" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <g className="finger">
        <ellipse cx="124" cy="52" rx="19" ry="17" fill="#b56f45" />
        <path d="M134 46 L158 40" fill="none" stroke="#b56f45" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M118 44 L130 47 M116 55 L128 57" fill="none" stroke="#9a5836" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  ),
  drop: () => (
    <>
      <g className="duck">
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="url(#knit)" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(0 160 260)">
      <path key="drop" className="curl" d="M160 72 C160 54 190 52 190 29 C190 7 162 0 145 10 C136 15 132 23 133 31" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="url(#skin)" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <Strands />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path transform="translate(0 -11)" d="M98 154 C106 145 118 144 128 150" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path transform="translate(0 -11)" d="M192 150 C202 144 214 145 222 154" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <g className="before">
        <Eye x={117} y={187} dx={6} dy={9} />
        <Eye x={210} y={187} dx={6} dy={9} />
        <ellipse cx="164" cy="234" rx="10" ry="11" fill="#4b1624" />
      </g>
      <g className="after">
        <path d="M95 194 C103 176 123 176 131 194 M189 194 C197 176 217 176 225 194" fill="none" stroke="#231a33" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M132 222 C146 246 174 246 188 222" fill="none" stroke="#231a33" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M153 208 C157 213 164 213 167 208" fill="none" stroke="#9a5836" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="88" cy="218" rx="13" ry="8" fill="#d9764f" />
      <ellipse cx="232" cy="218" rx="13" ry="8" fill="#d9764f" />
      <g className="after">
      <g transform="rotate(-24 262 160)">
      <path d="M256 122 L268 122 L268 184 L256 184 Z" fill="#d93a20" />
      <path d="M256 122 L262 106 L268 122 Z" fill="#ffe1b0" />
      <path d="M260 111 L262 106 L264 111 Z" fill="#231a33" />
      <path d="M256 178 L268 178 L268 188 L256 188 Z" fill="#ffffff" />
      </g>
      </g>
      </g>
      </g>
      <g className="fall">
      <g transform="rotate(-24 262 160)">
      <path d="M256 122 L268 122 L268 184 L256 184 Z" fill="#d93a20" />
      <path d="M256 122 L262 106 L268 122 Z" fill="#ffe1b0" />
      <path d="M260 111 L262 106 L264 111 Z" fill="#231a33" />
      <path d="M256 178 L268 178 L268 188 L256 188 Z" fill="#ffffff" />
      </g>
      </g>
    </>
  ),
  think: () => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="url(#knit)" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(5 160 260)">
      <path key="think" className="curl" d="M160 72 C157 56 192 60 194 34 C195 10 158 4 149 25 C143 41 165 52 173 38 C176 32 172 27 167 28" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="url(#skin)" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <Strands />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path transform="translate(0 -11)" d="M106 159 C114 151 126 150 136 153" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path transform="translate(0 -11)" d="M200 144 C210 136 223 138 231 147" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <Eye x={121.2} y={182} dx={6.6} dy={-8.8} />
      <Eye x={212} y={182} dx={6.4} dy={-9} />
      <path d="M152 230 C160 224 170 226 180 221" fill="none" stroke="#231a33" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M161 208 C165 213 172 213 175 208" fill="none" stroke="#9a5836" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="88" cy="218" rx="13" ry="8" fill="#d9764f" />
      <ellipse cx="232" cy="218" rx="13" ry="8" fill="#d9764f" />
      <g transform="rotate(-24 262 160)">
      <path d="M256 122 L268 122 L268 184 L256 184 Z" fill="#d93a20" />
      <path d="M256 122 L262 106 L268 122 Z" fill="#ffe1b0" />
      <path d="M260 111 L262 106 L264 111 Z" fill="#231a33" />
      <path d="M256 178 L268 178 L268 188 L256 188 Z" fill="#ffffff" />
      </g>
      </g>
      <path d="M262 344 L232 308" fill="none" stroke="#2450d8" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M230 304 L218 290" fill="none" stroke="#b56f45" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="206" cy="274" rx="22" ry="19" fill="#b56f45" />
      <path d="M198 268 L190 246" fill="none" stroke="#b56f45" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M206 284 L216 280" fill="none" stroke="#9a5836" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M200 274 L211 270" fill="none" stroke="#9a5836" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  speak: (mouth) => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="url(#knit)" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(4 160 260)">
      <path key="speak" className="curl" d="M160 72 C160 54 190 52 190 29 C190 7 162 0 145 10 C136 15 132 23 133 31" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="url(#skin)" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <Strands />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path transform="translate(0 -11)" d="M98 154 C106 145 118 144 128 150" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path transform="translate(0 -11)" d="M192 150 C202 144 214 145 222 154" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <Eye x={114} y={184} dx={-3} dy={1} />
      <Eye x={206} y={184} dx={-3} dy={1} />
      {MOUTHS[mouth]}
      <path d="M153 208 C157 213 164 213 167 208" fill="none" stroke="#9a5836" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="88" cy="218" rx="13" ry="8" fill="#d9764f" />
      <ellipse cx="232" cy="218" rx="13" ry="8" fill="#d9764f" />
      <g transform="rotate(-24 262 160)">
      <path d="M256 122 L268 122 L268 184 L256 184 Z" fill="#d93a20" />
      <path d="M256 122 L262 106 L268 122 Z" fill="#ffe1b0" />
      <path d="M260 111 L262 106 L264 111 Z" fill="#231a33" />
      <path d="M256 178 L268 178 L268 188 L256 188 Z" fill="#ffffff" />
      </g>
      </g>
      <path d="M64 340 L44 298" fill="none" stroke="#2450d8" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40 292 L34 278" fill="none" stroke="#b56f45" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="30" cy="258" rx="21" ry="19" fill="#b56f45" />
      <path d="M18 250 L4 236" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27 243 L20 224" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M37 243 L38 224" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M46 260 L58 250" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  show: (mouth) => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="url(#knit)" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(-4 160 260)">
      <path key="speak" className="curl" d="M160 72 C160 54 190 52 190 29 C190 7 162 0 145 10 C136 15 132 23 133 31" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="url(#skin)" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <Strands />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path transform="translate(0 -11)" d="M98 154 C106 145 118 144 128 150" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path transform="translate(0 -11)" d="M192 150 C202 144 214 145 222 154" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <Eye x={110.4} y={186.8} dx={-6.2} dy={7.2} />
      <Eye x={201.2} y={186.8} dx={-6.6} dy={7.2} />
      {MOUTHS[mouth]}
      <path d="M153 208 C157 213 164 213 167 208" fill="none" stroke="#9a5836" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="88" cy="218" rx="13" ry="8" fill="#d9764f" />
      <ellipse cx="232" cy="218" rx="13" ry="8" fill="#d9764f" />
      <g transform="rotate(-24 262 160)">
      <path d="M256 122 L268 122 L268 184 L256 184 Z" fill="#d93a20" />
      <path d="M256 122 L262 106 L268 122 Z" fill="#ffe1b0" />
      <path d="M260 111 L262 106 L264 111 Z" fill="#231a33" />
      <path d="M256 178 L268 178 L268 188 L256 188 Z" fill="#ffffff" />
      </g>
      </g>
      <path d="M64 340 L44 298" fill="none" stroke="#2450d8" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40 292 L34 278" fill="none" stroke="#b56f45" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="30" cy="258" rx="21" ry="19" fill="#b56f45" />
      <path d="M18 250 L4 236" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27 243 L20 224" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M37 243 L38 224" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M46 260 L58 250" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  kind: (mouth) => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="url(#knit)" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(5 160 260)">
      <path key="kind" className="curl" d="M160 72 C160 54 190 52 190 29 C190 7 162 0 145 10 C136 15 132 23 133 31" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="url(#skin)" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <Strands />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path transform="translate(0 -11)" d="M97 157 C104 148 117 143 129 143" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path transform="translate(0 -11)" d="M191 143 C203 143 216 148 223 157" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <Eye x={114} y={184} dx={0} dy={1} />
      <Eye x={206} y={184} dx={0} dy={1} />
      {mouth === "closed" ? (
        <path d="M138 225 C150 239 170 239 182 225" fill="none" stroke="#231a33" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        MOUTHS[mouth]
      )}
      <path d="M153 208 C157 213 164 213 167 208" fill="none" stroke="#9a5836" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="88" cy="218" rx="13" ry="8" fill="#d9764f" />
      <ellipse cx="232" cy="218" rx="13" ry="8" fill="#d9764f" />
      <g transform="rotate(-24 262 160)">
      <path d="M256 122 L268 122 L268 184 L256 184 Z" fill="#d93a20" />
      <path d="M256 122 L262 106 L268 122 Z" fill="#ffe1b0" />
      <path d="M260 111 L262 106 L264 111 Z" fill="#231a33" />
      <path d="M256 178 L268 178 L268 188 L256 188 Z" fill="#ffffff" />
      </g>
      </g>
      <path d="M43 322 L43 312 M58 322 L58 308 M73 322 L73 312" fill="none" stroke="#b56f45" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M247 322 L247 312 M262 322 L262 308 M277 322 L277 312" fill="none" stroke="#b56f45" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  grin: () => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="url(#knit)" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(6 160 260)">
      <path key="grin" className="curl" d="M160 72 C158 40 178 22 202 26 C224 30 226 54 210 60" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="url(#skin)" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <Strands />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path d="M96 152 C105 143 119 143 128 149" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M192 149 C201 143 215 143 224 152" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M95 194 C103 176 123 176 131 194" fill="none" stroke="#231a33" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M189 194 C197 176 217 176 225 194" fill="none" stroke="#231a33" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M122 218 C144 224 176 224 198 218 C196 242 180 252 160 252 C140 252 124 242 122 218 Z" fill="#4b1624" />
      <path d="M129 219.6 C138 222 146 222.6 153 222.8 L153 233 C142 233 132 229 129 219.6 Z" fill="#ffffff" />
      <path d="M165 222.8 C174 222.6 182 222 191 219.6 C188 229 178 233 165 233 Z" fill="#ffffff" />
      <path d="M153 208 C157 213 164 213 167 208" fill="none" stroke="#9a5836" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="88" cy="218" rx="13" ry="8" fill="#d9764f" />
      <ellipse cx="232" cy="218" rx="13" ry="8" fill="#d9764f" />
      <g transform="rotate(-24 262 160)">
      <path d="M256 122 L268 122 L268 184 L256 184 Z" fill="#d93a20" />
      <path d="M256 122 L262 106 L268 122 Z" fill="#ffe1b0" />
      <path d="M260 111 L262 106 L264 111 Z" fill="#231a33" />
      <path d="M256 178 L268 178 L268 188 L256 188 Z" fill="#ffffff" />
      </g>
      </g>
      <path d="M62 342 L30 306" fill="none" stroke="#2450d8" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M26 300 L20 292" fill="none" stroke="#b56f45" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="14" cy="276" rx="22" ry="16" fill="#b56f45" />
      <path d="M6 270 L-2 256" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 266 L12 248" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M25 267 L28 250" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 278 L46 270" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(310 0) scale(-1 1)">
      <path d="M62 342 L30 306" fill="none" stroke="#2450d8" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M26 300 L20 292" fill="none" stroke="#b56f45" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="14" cy="276" rx="22" ry="16" fill="#b56f45" />
      <path d="M6 270 L-2 256" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 266 L12 248" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M25 267 L28 250" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 278 L46 270" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  ),
  wow: () => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="url(#knit)" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(0 160 260)">
      <path key="wow" className="curl" d="M160 70 L160 -2" fill="none" stroke="#231a33" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="url(#skin)" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <Strands />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path d="M94 149 C102 139 118 137 130 145" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M190 145 C202 137 218 139 226 149" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="113" cy="184" rx="25" ry="28" fill="#ffffff" />
      <ellipse cx="113" cy="184" rx="15" ry="17" fill="#231a33" />
      <circle cx="118" cy="177" r="6" fill="#ffffff" />
      <ellipse cx="207" cy="184" rx="25" ry="28" fill="#ffffff" />
      <ellipse cx="207" cy="184" rx="15" ry="17" fill="#231a33" />
      <circle cx="212" cy="177" r="6" fill="#ffffff" />
      <path d="M134 220 C142 214 178 214 186 220 C190 240 178 256 160 256 C142 256 130 240 134 220 Z" fill="#4b1624" />
      <path d="M143 243 C150 236 170 236 177 243 C173 252 168 256 160 256 C152 256 147 252 143 243 Z" fill="#ef7a6a" />
      <path d="M139 218 L153 215.8 L153 225 C149 227 142 226 139 218 Z" fill="#ffffff" />
      <path d="M165 215.4 L181 218 C179 226 170 227 165 225 Z" fill="#ffffff" />
      <path d="M153 208 C157 213 164 213 167 208" fill="none" stroke="#9a5836" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="88" cy="218" rx="13" ry="8" fill="#d9764f" />
      <ellipse cx="232" cy="218" rx="13" ry="8" fill="#d9764f" />
      <g transform="rotate(-24 262 160)">
      <path d="M256 122 L268 122 L268 184 L256 184 Z" fill="#d93a20" />
      <path d="M256 122 L262 106 L268 122 Z" fill="#ffe1b0" />
      <path d="M260 111 L262 106 L264 111 Z" fill="#231a33" />
      <path d="M256 178 L268 178 L268 188 L256 188 Z" fill="#ffffff" />
      </g>
      </g>
      <path d="M58 340 L36 296" fill="none" stroke="#2450d8" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34 292 L30 276" fill="none" stroke="#b56f45" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="28" cy="254" r="21" fill="#b56f45" />
      <path d="M16 244 L8 226" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27 238 L25 218" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M38 242 L43 224" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M44 260 L56 252" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(320 0) scale(-1 1)">
      <path d="M58 340 L36 296" fill="none" stroke="#2450d8" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34 292 L30 276" fill="none" stroke="#b56f45" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="28" cy="254" r="21" fill="#b56f45" />
      <path d="M16 244 L8 226" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27 238 L25 218" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M38 242 L43 224" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M44 260 L56 252" fill="none" stroke="#b56f45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M108 48 L92 24" fill="none" stroke="#2450d8" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M212 48 L228 24" fill="none" stroke="#2450d8" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M74 82 L52 66" fill="none" stroke="#2450d8" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M246 82 L268 66" fill="none" stroke="#2450d8" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  write: () => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="url(#knit)" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(-7 160 260)">
      <path key="write" className="curl" d="M160 72 C142 58 182 46 162 32 C148 22 168 10 178 4" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="url(#skin)" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <Strands />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path transform="translate(0 -11)" d="M88 160 C97 152 110 153 119 160" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path transform="translate(0 -11)" d="M179 160 C188 153 201 152 210 160" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <Eye x={109.2} y={187.6} dx={-6.6} dy={7.2} />
      <Eye x={197.6} y={187.6} dx={-7.8} dy={7.2} />
      <path d="M156 230 L176 228 C179 247 159 250 156 230 Z" fill="#ef7a6a" />
      <path d="M132 225 C142 233 162 233 178 225" fill="none" stroke="#231a33" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M153 208 C157 213 164 213 167 208" fill="none" stroke="#9a5836" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="88" cy="218" rx="13" ry="8" fill="#d9764f" />
      <ellipse cx="232" cy="218" rx="13" ry="8" fill="#d9764f" />
      </g>
      <path d="M70 344 L60 312" fill="none" stroke="#2450d8" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(28 40 300)">
      <path d="M34 236 L46 236 L46 306 L34 306 Z" fill="#d93a20" />
      <path d="M34 306 L40 322 L46 306 Z" fill="#ffe1b0" />
      <path d="M38 317 L40 322 L42 317 Z" fill="#231a33" />
      <path d="M34 230 L46 230 L46 240 L34 240 Z" fill="#ffffff" />
      </g>
      <ellipse cx="48" cy="288" rx="22" ry="19" fill="#b56f45" />
      <path d="M34 280 L46 284" fill="none" stroke="#9a5836" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M33 290 L45 294" fill="none" stroke="#9a5836" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
};

/** "mark" is only for "wait": how far his "?" has been turned into a "!", from 0 to 1. */
export function Chiku({ pose, mouth = "closed", mark = 0 }: { pose: Pose; mouth?: Mouth; mark?: number }) {
  return (
    <svg className="chiku" viewBox="-10 -16 340 340" aria-hidden="true">
      {POSES[pose](mouth, mark)}
    </svg>
  );
}
