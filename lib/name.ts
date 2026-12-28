// The student's name, if they gave one. It is kept on their phone. Our server only sees it for the
// few lines that have it in them, never in a link, and doesn't keep those voices.
import type { Line } from "../lessons/types.ts";

export const LONGEST_NAME = 14;

/** Letters, spaces and a few marks. So nobody can make Chiku say something else. */
export const cleanName = (raw: unknown): string =>
  typeof raw !== "string"
    ? ""
    : [...raw.normalize("NFC").replace(/[^\p{L}\p{M}'’ -]+/gu, " ").replace(/\s+/g, " ").trim()].slice(0, LONGEST_NAME).join("").trim();

/** He calls them, then says the line. It works in every language, because the line itself stays as it is. */
export const calling = (name: string, text: string) => (name ? `${name}! ${text}` : text);
export const callingLine = (name: string, { show, speak }: Line): Line => ({ show: calling(name, show), speak: calling(name, speak) });

/** "Ohhh!" becomes "Ohhh, Riya!" */
export const exclaim = (sound: string, name: string) => (name ? `${sound.replace(/!$/, "")}, ${name}!` : sound);
