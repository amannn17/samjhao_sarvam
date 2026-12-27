// Chiku's icons, as simple pen lines. Every lesson shares them. Each is drawn
// around its own centre. "w" and "h" are its size, so that a layout can place it.
const icon = (w: number, h: number, d: string) => ({ w, h, d });

export const ICONS = {
  // People and things
  person: icon(36, 74, "M0 -36 a13 13 0 1 1 -.1 0 Z M0 -10 V18 M0 18 L-11 38 M0 18 L11 38 M-18 2 H18"),
  house: icon(56, 54, "M-28 -2 L0 -27 L28 -2 M-20 -8 V27 H20 V-8 M-6 27 V10 H6 V27"),
  bank: icon(72, 70, "M-34 -11 L0 -35 L34 -11 Z M-28 -11 V31 M-14 -11 V31 M0 -11 V31 M14 -11 V31 M28 -11 V31 M-36 35 H36"),
  coin: icon(28, 28, "M0 -14 a14 14 0 1 1 -.1 0 Z M-5 -7 H5 M-5 -2.5 H5 M-3 -7 C5 -7 5 1 -4 1 L3 8"),
  clock: icon(40, 40, "M0 -20 a20 20 0 1 1 -.1 0 Z M0 -11 V0 L8 5"),
  paper: icon(36, 46, "M-17 -23 H10 L18 -14 V23 H-17 Z M-9 -8 H9 M-9 2 H9 M-9 12 H3"),
  roti: icon(46, 46, "M-2 -18 A20 20 0 1 0 18 2 H-2 Z M-2 2 V22 M-2 2 H-22 M3 -3 V-23 A20 20 0 0 1 23 -3 Z M-11 -7 h.1 M-10 12 h.1 M7 11 h.1"),
  bulb: icon(32, 46, "M-7 11 C-7 4 -16 1 -16 -8 a16 15 0 0 1 32 0 C16 1 7 4 7 11 Z M-6 17 H6 M-3 23 H3"),
  magnet: icon(44, 46, "M-22 -23 V1 a22 22 0 0 0 44 0 V-23 H9 V1 a9 9 0 0 1 -18 0 V-23 Z M-22 -11 H-9 M9 -11 H22"),
  tick: icon(24, 20, "M-12 1 L-4 10 L12 -10"),
  cross: icon(18, 18, "M-9 -9 L9 9 M9 -9 L-9 9"),

  // Sky and weather
  sun: icon(48, 48, "M0 -12 a12 12 0 1 1 -.1 0 Z M0 -18 V-24 M0 18 V24 M-18 0 H-24 M18 0 H24 M-13 -13 L-17 -17 M13 -13 L17 -17 M-13 13 L-17 17 M13 13 L17 17"),
  moon: icon(32, 40, "M6 -20 A20 20 0 1 0 16 13 A17 17 0 0 1 6 -20 Z"),
  cloud: icon(68, 42, "M-20 20 C-36 20 -38 0 -22 -1 C-24 -19 0 -27 7 -11 C20 -18 31 -7 26 2 C38 4 36 20 22 20 Z M-14 9 h.1 M-3 1 h.1 M4 12 h.1 M15 5 h.1"),
  rain: icon(68, 62, "M-20 10 C-36 10 -38 -10 -22 -11 C-24 -29 0 -37 7 -21 C20 -28 31 -17 26 -8 C38 -6 36 10 22 10 Z M-17 18 L-20 28 M-2 18 L-5 28 M13 18 L10 28"),
  steam: icon(30, 32, "M-11 16 C-19 8 -4 0 -11 -8 C-14 -12 -12 -14 -11 -16 M0 16 C-8 8 7 0 0 -8 C-3 -12 -1 -14 0 -16 M11 16 C3 8 18 0 11 -8 C8 -12 10 -14 11 -16"),
  fire: icon(34, 46, "M0 23 C-24 23 -19 -1 -6 -8 C-7 0 -2 1 0 -2 C4 -9 1 -17 -2 -23 C12 -17 17 -3 17 7 C17 17 10 23 0 23 Z"),

  // Land and water
  drop: icon(24, 34, "M0 -17 C7 -6 12 0 12 6 a12 11 0 0 1 -24 0 C-12 0 -7 -6 0 -17 Z"),
  sea: icon(68, 30, "M-34 -10 q8.5 -9 17 0 t17 0 t17 0 t17 0 M-34 2 q8.5 -9 17 0 t17 0 t17 0 t17 0 M-34 14 q8.5 -9 17 0 t17 0 t17 0 t17 0"),
  river: icon(66, 52, "M-33 4 L-13 -26 L0 -8 L11 -22 L33 6 M-3 -2 C-12 7 12 10 -2 17 C-9 21 -14 23 -16 26 M5 -2 C2 6 24 10 13 18 C10 21 8 23 8 26"),
  mountain: icon(64, 44, "M-32 22 L-9 -22 L14 22 Z M2 0 L11 -12 L32 22 H14 M-16 -8 L-11 -4 L-7 -9 L-2 -8"),

  // Living things
  seed: icon(24, 32, "M0 -16 C12 -8 14 14 0 16 C-14 14 -12 -8 0 -16 Z M0 -8 V2"),
  plant: icon(40, 50, "M0 25 V-8 M0 4 C-18 6 -20 -8 -19 -12 C-6 -12 0 -6 0 4 M0 -8 C0 -20 10 -25 19 -24 C20 -12 12 -7 0 -8 M-14 25 H14"),
  tree: icon(52, 64, "M-5 32 V8 M5 32 V8 M-8 9 C-28 10 -31 -10 -17 -14 C-17 -34 16 -36 17 -15 C31 -11 28 10 8 9 Z"),
  egg: icon(30, 40, "M0 -20 C11 -20 15 -2 15 5 a15 15 0 0 1 -30 0 C-15 -2 -11 -20 0 -20 Z"),
  fish: icon(58, 30, "M-28 0 C-16 -18 8 -18 18 0 C8 18 -16 18 -28 0 Z M18 0 L30 -12 V12 Z M-17 -3 h.1"),
};

export type Icon = keyof typeof ICONS;
