// "show" is what appears on screen. "speak" is what the voice reads.
export type Line = { show: string; speak: string };

export type Icon = "person" | "bank" | "coin" | "clock" | "paper" | "cross";

// Parts of a simple picture, on a page 320 wide and 268 high. Drawn in this order.
export type SketchPart = { red?: boolean } & (
  | { icon: Icon; x: number; y: number; label?: string }
  | { arrow: [fromX: number, fromY: number, toX: number, toY: number]; bend?: number }
  | { text: string; x: number; y: number }
);

export type Idea = {
  id: string;
  label: Line; // the open question in Chiku's notebook, such as "badle mein kya milta hai"
  idea: string; // the key idea itself. Only the marking sees this, never Chiku.
  clear: string; // what counts as clear
  shaky: string; // what is only partly there
  mistakes: string; // common mix-ups, which must never be marked clear
  curious: string; // what Chiku wonders about. It must not contain the answer.
  asks: Line[]; // prepared questions, used if the live one breaks a rule
  hint: Line; // one direct clue, which doesn't give the answer

  // If the hint isn't enough, Chiku explains the whole topic. Each idea is one step
  // of it, and adds its own parts to the same drawing.
  tell: Line; // one short sentence
  sketch: SketchPart[];

  // Then he asks about it.
  check: Line; // a new situation, not the same words again
  easy: Line; // if that didn't work: about this part of the drawing
  answer: Line; // if that didn't either: the answer to his check question
};

// Everything about one topic. The conversation itself works the same way for
// all of them: see lib/rules.ts.
export type Lesson = {
  title: string;
  language: string;
  invite: string;
  avoid: string;
  listenFor: string[]; // helps Saaras hear the lesson's special words
  opening: Line;
  ideas: Idea[]; // in the order Chiku asks about them
  giveaways: string[][]; // answer words he must not say before the student does
};
