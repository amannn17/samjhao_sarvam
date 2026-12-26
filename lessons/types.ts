// "show" is what appears on screen. "speak" is what the voice reads.
export type Line = { show: string; speak: string };

export type Idea = {
  id: string;
  idea: string; // the key idea itself. Only the marking sees this, never Chiku.
  clear: string; // what counts as clear
  shaky: string; // what is only partly there
  mistakes: string; // common mix-ups, which must never be marked clear
  curious: string; // what Chiku wonders about. It must not contain the answer.
  asks: Line[]; // prepared questions, used if the live one breaks a rule
  dig?: { curious: string; ask: Line }; // a bonus "but why?" once the idea is clear
};

export type Lesson = {
  title: string;
  language: string;
  opening: Line;
  ideas: Idea[];
  giveaways: string[][];
  dontKnow: Line;
  moveOn: Line;
  steer: { back: Line[]; start: Line }; // for off-topic answers
  closing: { all: Line; some: Line; none: Line };
};
