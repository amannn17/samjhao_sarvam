// "show" is what appears on screen. "speak" is what the voice reads.
export type Line = { show: string; speak: string };

export type Idea = {
  id: string;
  idea: string; // the key idea itself. Only the marking sees this, never Chiku.
  clear: string; // what counts as clear
  shaky: string; // what is only partly there
  mistakes: string; // common mix-ups, which must never be marked clear
  curious: string; // what Chiku wonders about. It must not contain the answer.
  hints: [Line, Line]; // first something from daily life, then a stronger clue
  answer: Line; // Chiku reads this out if two hints weren't enough
  check: Line; // then he asks this, to see if they can use it. Not the same question again.
  asks: Line[]; // prepared questions, used if the live one breaks a rule
  dig?: { curious: string; ask: Line }; // a bonus "but why?" once the idea is clear
};

export type Lesson = {
  title: string;
  language: string;
  listenFor: string[]; // helps Saaras hear the lesson's special words
  opening: Line;
  ideas: Idea[];
  giveaways: string[][];
  dontKnow: { first: Line; again: Line; second: Line; answer: Line }; // said first, when they are stuck
  moveOn: Line;
  steer: { back: Line[]; start: Line }; // for off-topic answers
  closing: { all: Line; some: Line; none: Line };
};
