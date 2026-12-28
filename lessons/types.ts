import type { Icon } from "../lib/icons.ts";
import type { Language } from "../lib/languages.ts";
import type { Lines } from "../lib/lines.ts";

// "show" is what appears on screen. "speak" is what the voice reads.
export type Line = { show: string; speak: string };

// One thing in Chiku's drawing. He draws in blue, or red for what matters most.
// The layout decides where everything goes: see lib/layouts.ts.
export type Piece = { red?: boolean } & (
  | { icon: Icon; label?: string }
  | { text: string }
  | { arrow: Icon | null } // and what travels along it, if anything
  // Only in the "parts" layout:
  | { whole: number; taken?: number; label?: string } // something round, such as a roti, cut into this many equal parts
  | { take: number } // colours in this many parts of the big one
  | { number: string; at: "top" | "bottom"; label?: string } // half of the fraction beside it
);

// How the drawing is arranged:
// - "steps": up to four rows, from top to bottom.
// - "cycle": three or four steps that go round. Each one gets an arrow to the next.
// - "parts": one big thing cut into equal parts, with its fraction beside it. Smaller
//   ones stand side by side under it, to compare.
export type Layout = "steps" | "cycle" | "parts";

/** The word for a fact in school books. The student doesn't need it to be right. */
export type Term = {
  name: string; // as it stands in Chiku's notebook
  words: string[]; // if the student or Chiku has said any of these, he doesn't bring it up again
  line: Line; // how he says it, once they have explained the fact in their own words
  // Other forms, and how the live words may spell it in Hindi script. When the student says one
  // of these or one of "words", it gets a highlight. Left out: no highlight in this lesson.
  heard?: string[];
};

// One key fact. The student has either explained it, or not yet.
export type Idea = {
  id: string;
  label: Line; // the open question in Chiku's notebook, such as "badle mein kya milta hai"
  term?: Term;
  fact: string; // one plain sentence with one claim, or a simple right answer looks incomplete to the marking
  counts: string; // what is enough to show that they get it
  not: string; // what isn't: vague answers and common mix-ups
  curious: string; // what Chiku wonders about. It must not contain the answer.
  hint: Line; // one direct clue, which doesn't give the answer

  // If the hint isn't enough, Chiku explains the whole topic. Each fact is one step
  // of it, and adds its own parts to the same drawing.
  tell: Line; // one short sentence
  sketch: Piece[]; // left to right

  // Then he asks about it.
  check: Line; // a new situation, not the same words again
  easy: Line; // if that didn't work: about this part of the drawing
  answer: Line; // if that didn't either: the answer to his check question
};

// Everything about one topic. The conversation itself works the same way for
// all of them: see lib/rules.ts.
export type Lesson = {
  title: string;
  language: Language;
  lines?: Lines; // what he says in every lesson, if this one is translated
  guide?: { problem: string }; // a problem to solve. Then he only asks, and never explains: see lib/rules.ts
  invite: string;
  avoid: string;
  listenFor: string[]; // helps Saaras hear the lesson's special words
  opening: Line;
  layout: Layout; // of the drawing
  ideas: Idea[]; // the 3 to 5 key facts, in the order Chiku asks about them
  giveaways: string[][]; // answer words he must not say before the student does
};
