// One turn of the chat: mark the reply, follow the rules, choose the line.
import type { Idea, Lesson, Line } from "../lessons/types.ts";
import { brokenRule, ECHO, onlyQuestion, parseReply } from "./checkReply.ts";
import { askPrompt, REPLY_SCHEMA, SAFETY, steerPrompt, systemPrompt } from "./chiku.ts";
import { closing, join, LINES } from "./lines.ts";
import { markChat } from "./marking.ts";
import { tooLong, type Memory } from "./memory.ts";
import { MAX_LEFT_IN_ROW, MAX_OFF_TOPIC, nextIdea, nextStep, openIdea, type Reply } from "./rules.ts";
import type { Ask, Message } from "./sarvam.ts";

export type Kind = "question" | "opening" | "help" | "done" | "safety";
/** One spoken step of an explanation. "part" is the idea whose part of the drawing goes with it. */
export type Step = { line: Line; part: string | null };
export type TurnResult = {
  line: Line;
  kind: Kind;
  prepared: boolean; // not written live, so its voice can be reused
  hint?: boolean; // this line is a hint
  explain?: { whole: boolean; steps: Step[] }; // said and drawn first, before the line
  memory: Memory;
};
export type Input = { said: string } | { dontKnow: true } | { retry: true };

const DONT_KNOW =
  /^(mujhe |mujhko |mereko )?(toh )?(bilkul )?(pata|maloom|malum) (hi )?(nahi|nahin|nai|nhi)( hai| pata)?$|^(mujhe )?(nahi|nahin) (pata|maloom|malum)( hai)?$|^(i )?(dont|don t|do not) know$|^no idea$/;

/** Only a plain "pata nahi". Anything longer goes to the marking, in case it explains something. */
export const saysDontKnow = (text: string) =>
  DONT_KNOW.test(text.toLowerCase().replace(/[^a-z]+/g, " ").trim());

export async function takeTurn(
  before: Memory,
  input: Input,
  lesson: Lesson,
  ask: { mark: Ask; write: Ask },
  onUnderstood?: (memory: Memory) => void, // an idea has just become clear, before he has his next line
): Promise<TurnResult> {
  const memory: Memory = structuredClone(before);
  if ("retry" in input) return tryAgain(memory, lesson);

  const said = "said" in input ? input.said : "Pata nahi";
  memory.turns.push({ who: "student", text: said });

  let reply: Reply = "stuck";
  let newlyClear: string[] = [];
  if ("said" in input && !saysDontKnow(said)) {
    const marking = await markChat(memory, lesson, ask.mark);
    if (marking.safety) return safety(before);
    newlyClear = marking.marks.filter((m, i) => m.status === "clear" && memory.marks[i].status !== "clear").map((m) => m.id);
    memory.marks = marking.marks;
    for (const id of newlyClear) if (!memory.page.includes(id)) memory.page.push(id);
    reply = marking.reply;
  }

  const understood = newlyClear.length > 0;
  if (understood) onUnderstood?.(memory);
  const mark = markOf(memory, memory.now);
  const idea = ideaOf(lesson, memory.now);
  const step = nextStep(mark, reply, memory.explained, understood);
  const talk = { memory, lesson, understood };

  if (step !== "steer") memory.offTopic = 0;
  if (understood) memory.leftInRow = 0;
  if (tooLong(memory)) return finish(talk, true);

  switch (step) {
    case "next": {
      const next = nextIdea(memory);
      if (!next) return finish(talk, false);
      open(memory, next.id);
      if (memory.explained) return askAbout(memory, ideaOf(lesson, next.id));
      return write(talk, ideaOf(lesson, next.id), false, ask.write, before);
    }
    case "ask":
      if (memory.explained) return askAbout(memory, idea);
      return write(talk, idea, false, ask.write, before);
    case "steer":
      if (++memory.offTopic > MAX_OFF_TOPIC) return finish(talk, true);
      return write(talk, idea, true, ask.write, before);
    case "hint": {
      const line = hintLine(memory, idea, reply === "stuck");
      mark.hinted = true;
      return { line, kind: "help", prepared: true, hint: true, memory: say(memory, line) };
    }
    case "explain":
      memory.explained = true;
      return explain(memory, { whole: true, steps: wholeTopic(lesson) }, (m) => askAbout(m, idea));
    case "again": {
      mark.again = true;
      const steps = [{ line: join(reply === "partly" ? LINES.almost : LINES.again, idea.tell), part: idea.id }];
      return explain(memory, { whole: false, steps }, (m) => askAbout(m, idea, idea.easy));
    }
    case "leave": {
      mark.left = true;
      memory.leftInRow++;
      return explain(memory, { whole: false, steps: [tellAnswer(idea)] }, (m) => {
        const next = nextIdea(m);
        const tired = m.leftInRow >= MAX_LEFT_IN_ROW;
        if (!next || tired) return finish(talk, tired);
        open(m, next.id);
        return askAbout(m, ideaOf(lesson, next.id));
      });
    }
  }
}

/** Explain first, then say the line that "then" gives. */
function explain(memory: Memory, what: NonNullable<TurnResult["explain"]>, then: (memory: Memory) => TurnResult): TurnResult {
  for (const { line, part } of what.steps) if (part) memory.turns.push({ who: "answer", text: line.show });
  return { ...then(memory), explain: what };
}

/** Once the topic is explained, his questions are prepared ones about that explanation. */
function askAbout(memory: Memory, idea: Idea, line = preparedAsk(memory, idea)): TurnResult {
  markOf(memory, idea.id).asked = true;
  memory.question = line.show;
  return { line, kind: "question", prepared: true, memory: say(memory, line) };
}

const wholeTopic = (lesson: Lesson): Step[] => [
  { line: LINES.explain, part: null },
  ...lesson.ideas.map((i) => ({ line: i.tell, part: i.id })),
];
const tellAnswer = (idea: Idea): Step => ({ line: join(LINES.tell, idea.answer), part: idea.id });
const hintLine = (memory: Memory, idea: Idea, stuck: boolean) =>
  join(!stuck ? LINES.tried : memory.marks.every((m) => !m.hinted) ? LINES.firstStuck : LINES.stuck, idea.hint);

/** What he may need to say next, so that its voice can be ready in time. */
export function upNext(memory: Memory, lesson: Lesson): Line[] {
  const idea = ideaOf(lesson, memory.now);
  const mark = markOf(memory, memory.now);
  if (!memory.explained)
    return mark.hinted
      ? [...wholeTopic(lesson).map((s) => s.line), idea.check]
      : [hintLine(memory, idea, true), hintLine(memory, idea, false)];
  const after = memory.marks.find((m) => m.status !== "clear" && !m.left && m !== mark);
  return [
    ...(mark.again ? [tellAnswer(idea).line] : [join(LINES.again, idea.tell), join(LINES.almost, idea.tell), idea.easy]),
    ...(after ? [ideaOf(lesson, after.id).check] : []),
  ];
}

type Talk = { memory: Memory; lesson: Lesson; understood: boolean };
const markOf = (memory: Memory, id: string) => memory.marks.find((m) => m.id === id)!;
const ideaOf = (lesson: Lesson, id: string) => lesson.ideas.find((i) => i.id === id)!;

/** Move to an idea, and give it a line in the notebook. */
function open(memory: Memory, id: string) {
  memory.now = id;
  memory.question = "";
  if (!memory.page.includes(id)) memory.page.push(id);
}

const safety = (memory: Memory): TurnResult => ({
  line: SAFETY,
  kind: "safety",
  prepared: true,
  memory,
});

/** At the end, the student can try an open idea again. It starts fresh, with new hints. */
function tryAgain(memory: Memory, lesson: Lesson): TurnResult {
  const mark = openIdea(memory);
  if (tooLong(memory)) memory.turns = memory.turns.slice(-20);
  if (!mark) return finish({ memory, lesson, understood: false }, false);
  Object.assign(mark, { asked: true, hinted: false, again: false, left: false });
  memory.leftInRow = memory.offTopic = 0;
  open(memory, mark.id);
  const idea = ideaOf(lesson, mark.id);
  if (!memory.explained) return askAbout(memory, idea, join(LINES.retry, preparedAsk(memory, idea)));
  // Everything has been explained, so go back to that part first
  const steps = [{ line: join(LINES.retry, idea.tell), part: idea.id }];
  return explain(memory, { whole: false, steps }, (m) => askAbout(m, idea, idea.easy));
}

/** A live line, checked before Chiku says it. One second chance, then a prepared one. */
async function write(
  { memory, lesson, understood }: Talk,
  idea: Idea,
  steering: boolean,
  ask: Ask,
  before: Memory,
): Promise<TurnResult> {
  const mark = markOf(memory, idea.id);
  const done = (line: Line, prepared: boolean): TurnResult => {
    if (!steering) mark.asked = true;
    return { line, kind: "question", prepared, memory: say(memory, line) };
  };

  const messages: Message[] = [
    { role: "system", content: systemPrompt(lesson) },
    {
      role: "user",
      content: steering ? steerPrompt(memory, curiosity(memory, idea, lesson)) : askPrompt(memory, idea, understood),
    },
  ];
  const check = (line: Line) => brokenRule(line, memory.turns, lesson, steering);
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await ask(messages, { schema: REPLY_SCHEMA, temperature: 0.7 });
    const reply = parseReply(raw);
    if (reply?.safety) return safety(before);
    const problem = reply ? check(reply) : "Reply with the JSON only.";
    if (reply && !problem) return done({ show: reply.show, speak: reply.speak }, false);
    // If only his opening repeats the student, the question alone is often fine.
    const question = reply && problem === ECHO ? onlyQuestion(reply) : null;
    if (question && !check(question)) return done(question, false);
    messages.push(
      { role: "assistant", content: raw || "{}" },
      { role: "user", content: `That line can't be used. ${problem} Try again, JSON only.` },
    );
  }

  if (!steering) return done(preparedAsk(memory, idea), true);
  const opener = LINES.steer[(memory.offTopic - 1) % LINES.steer.length];
  return done(join(opener, startOfChat(memory) ? lesson.opening : preparedAsk(memory, idea)), true);
}

const startOfChat = (memory: Memory) => memory.marks.every((m) => !m.asked && !m.hinted) && !memory.explained;
const curiosity = (memory: Memory, idea: Idea, lesson: Lesson) =>
  startOfChat(memory) ? `what "${lesson.title}" even is, because they have not told you yet` : idea.curious;

/** A prepared question that he hasn't used yet in this chat, if there is one. */
function preparedAsk(memory: Memory, idea: Idea): Line {
  const used = (line: Line) => memory.turns.some((t) => t.who === "chiku" && t.text.includes(line.show));
  const lines = memory.explained ? [idea.check, idea.easy, ...idea.asks] : idea.asks;
  return lines.find((line) => !used(line)) ?? lines[0];
}

function finish({ memory, lesson }: Talk, tired: boolean): TurnResult {
  const line = closing(memory, lesson, tired);
  return { line, kind: "done", prepared: true, memory: say(memory, line) };
}

function say(memory: Memory, line: Line): Memory {
  memory.turns.push({ who: "chiku", text: line.show });
  return memory;
}
