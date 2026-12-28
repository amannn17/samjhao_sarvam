// The topics on the home screen, each as a character. Every student sees all of them, whatever
// their class. Chapter names were checked on 26 and 27 December 2026 against NCERT's own PDFs:
// - Class 7 Social Science, Exploring Society Part 2: https://ncert.nic.in/textbook/pdf/gees2ps.pdf
// - Class 6 Science, Curiosity: https://ncert.nic.in/textbook/pdf/fecu1ps.pdf
// - Class 6 Maths, Ganita Prakash: https://ncert.nic.in/textbook/pdf/fegp1ps.pdf
import type { Written } from "../lib/languages.ts";
import type { Line } from "./types.ts";

export type Shape = "coin" | "drop" | "roti"; // drawn in components/Character.tsx
export type Colour = "green" | "sky" | "orange"; // the lesson has it too. See "tint" in globals.css

export type Topic = {
  lesson: string; // its name, as in lessons/index.ts
  chapter: string;
  shape: Shape;
  colour: Colour;
  short: string; // on the character. School-book words stay in English
  ask: Record<Written, Line>; // what he says once it is chosen
};

const say = (text: string): Line => ({ show: text, speak: text });

export const TOPICS: Topic[] = [
  {
    lesson: "fixed-deposit",
    chapter: "Class 7 Social Science: Banks and the Magic of Finance",
    shape: "coin",
    colour: "green",
    short: "FD",
    ask: { "hi-IN": { show: "Mujhe FD samjhao na!", speak: "मुझे FD समझाओ ना!" }, "en-IN": say("Teach me about FDs, please!") },
  },
  {
    lesson: "water-cycle",
    chapter: "Class 6 Science: A Journey through States of Water",
    shape: "drop",
    colour: "sky",
    short: "Water cycle",
    ask: { "hi-IN": { show: "Mujhe water cycle samjhao na!", speak: "मुझे water cycle समझाओ ना!" }, "en-IN": say("Teach me about the water cycle, please!") },
  },
  {
    lesson: "fractions",
    chapter: "Class 6 Maths: Fractions",
    shape: "roti",
    colour: "orange",
    short: "Fractions",
    ask: { "hi-IN": { show: "Mujhe fractions samjhao na!", speak: "मुझे fractions समझाओ ना!" }, "en-IN": say("Teach me about fractions, please!") },
  },
];

export const topicOf = (lesson: string): Topic | undefined => TOPICS.find((t) => t.lesson === lesson);
