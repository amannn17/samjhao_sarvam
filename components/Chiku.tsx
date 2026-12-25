// Chiku, drawn from simple shapes. The curl shows his mood: "?" when he is
// curious, a tight coil when he thinks. The red band is the dot in the mark.
import type { ReactNode } from "react";

export type Mouth = "closed" | "small" | "open" | "round";
export type Pose = "wait" | "listen" | "think" | "speak" | "grin";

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

const POSES: Record<Pose, (mouth: Mouth) => ReactNode> = {
  wait: () => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="#2450d8" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(0 160 260)">
      <path key="wait" className="curl" d="M160 72 C160 54 190 52 190 29 C190 7 162 0 145 10 C136 15 132 23 133 31" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="#b56f45" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path d="M98 154 C106 145 118 144 128 150" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M192 150 C202 144 214 145 222 154" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <g className="eye">
        <ellipse cx="114" cy="188" rx="16" ry="21" fill="#231a33" />
        <circle cx="119" cy="180" r="6" fill="#ffffff" />
      </g>
      <g className="eye">
        <ellipse cx="206" cy="188" rx="16" ry="21" fill="#231a33" />
        <circle cx="211" cy="180" r="6" fill="#ffffff" />
      </g>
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
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="#2450d8" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(-6 160 260)">
      <path key="listen" className="curl" d="M160 72 C160 54 190 52 190 29 C190 7 162 0 145 10 C136 15 132 23 133 31" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="#b56f45" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path d="M98 160 C106 152 118 151 127 155" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M193 150 C203 144 215 146 223 154" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <g className="eye">
        <ellipse cx="116" cy="190" rx="16" ry="21" fill="#231a33" />
        <circle cx="121" cy="182" r="6" fill="#ffffff" />
      </g>
      <g className="eye">
        <ellipse cx="206" cy="190" rx="16" ry="21" fill="#231a33" />
        <circle cx="211" cy="182" r="6" fill="#ffffff" />
      </g>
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
  think: () => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="#2450d8" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(5 160 260)">
      <path key="think" className="curl" d="M160 72 C157 56 192 60 194 34 C195 10 158 4 149 25 C143 41 165 52 173 38 C176 32 172 27 167 28" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="#b56f45" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path d="M106 159 C114 151 126 150 136 153" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M200 144 C210 136 223 138 231 147" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <g className="eye">
        <ellipse cx="126" cy="183" rx="16" ry="20" fill="#231a33" />
        <circle cx="131" cy="172" r="6" fill="#ffffff" />
      </g>
      <g className="eye">
        <ellipse cx="216" cy="183" rx="16" ry="20" fill="#231a33" />
        <circle cx="221" cy="172" r="6" fill="#ffffff" />
      </g>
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
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="#2450d8" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(4 160 260)">
      <path key="speak" className="curl" d="M160 72 C160 54 190 52 190 29 C190 7 162 0 145 10 C136 15 132 23 133 31" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="#b56f45" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
      <circle cx="160" cy="86" r="12" fill="#d93a20" />
      <path d="M98 154 C106 145 118 144 128 150" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M192 150 C202 144 214 145 222 154" fill="none" stroke="#231a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <g className="eye">
        <ellipse cx="114" cy="188" rx="16" ry="21" fill="#231a33" />
        <circle cx="109" cy="180" r="6" fill="#ffffff" />
      </g>
      <g className="eye">
        <ellipse cx="206" cy="188" rx="16" ry="21" fill="#231a33" />
        <circle cx="201" cy="180" r="6" fill="#ffffff" />
      </g>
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
  grin: () => (
    <>
      <path d="M52 340 C54 292 92 276 128 272 L192 272 C228 276 266 292 268 340 Z" fill="#2450d8" />
      <path d="M130 240 L190 240 L194 274 C182 292 138 292 126 274 Z" fill="#9a5836" />
      <path d="M124 275 C138 295 182 295 196 275" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(6 160 260)">
      <path key="grin" className="curl" d="M160 72 C158 40 178 22 202 26 C224 30 226 54 210 60" fill="none" stroke="#231a33" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="60" cy="194" rx="9" ry="12" fill="#9a5836" />
      <ellipse cx="260" cy="192" rx="19" ry="23" fill="#b56f45" />
      <ellipse cx="260" cy="194" rx="9" ry="12" fill="#9a5836" />
      <path d="M160 98 C222 98 254 134 256 184 C259 234 216 260 160 260 C104 260 61 234 64 184 C66 134 98 98 160 98 Z" fill="#b56f45" />
      <path d="M58 180 C52 118 96 84 160 84 C224 84 268 118 262 180 C256 184 250 180 247 172 C244 148 236 134 226 126 C190 134 142 130 114 112 C106 134 84 152 74 172 C70 182 63 184 58 180 Z" fill="#231a33" />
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
};

export function Chiku({ pose, mouth = "closed" }: { pose: Pose; mouth?: Mouth }) {
  return (
    <svg className="chiku" viewBox="-10 -16 340 340" aria-hidden="true">
      {POSES[pose](mouth)}
    </svg>
  );
}
