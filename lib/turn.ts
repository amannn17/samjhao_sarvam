// One turn of the chat: mark the reply, follow the rules, choose the line.
import type { Idea, Lesson, Line } from "../lessons/types.ts";
import { brokenRule, ECHO, onlyQuestion, parseReply } from "./checkReply.ts";
import { REPLY_SCHEMA, SAFETY, steerPrompt, systemPrompt } from "./chiku.ts";
import { closing, GUIDE, join, linesOf } from "./lines.ts";
import { markChat, type Markers } from "./marking.ts";
import { plain, questionIn, tooLong, type Memory } from "./memory.ts";
import { MAX_LEFT_IN_ROW, MAX_OFF_TOPIC, nextFact, nextStep, openFact, type Reply } from "./rules.ts";
import { isWritten, type Written } from "./languages.ts";
import { numbersIn } from "./numbers.ts";
import type { Ask, Message } from "./sarvam.ts";

export type Kind = "question" | "opening" | "help" | "done" | "safety";
/** One spoken step of an explanation. "part" is the fact whose part of the drawing goes with it. */
export type Step = { line: Line; part: string | null };
export type TurnResult = {
  line: Line;
  kind: Kind;
  prepared: boolean; // not written live, so its voice can be reused
  hint?: boolean; // this line is a hint
  bubble?: string; // for a hint: only the hint itself, because he says the rest aloud
  terms?: Line[]; // the words for what they just explained, said before anything else
  explain?: { whole: boolean; steps: Step[] }; // said and drawn first, before the line
  memory: Memory;
};
export type Input = { said: string } | { dontKnow: true } | { retry: true };

const DONT_KNOW =
  /^(mujhe |mujhko |mereko )?(toh )?(bilkul )?(pata|maloom|malum) (hi )?(nahi|nahin|nai|nhi)( hai| pata)?$|^(mujhe )?(nahi|nahin) (pata|maloom|malum)( hai)?$|^(i )?(really )?(dont|don t|do not) know( it| this| that)?$|^(i have )?no idea$/;

// The same in our other languages, in the order of LANGUAGES
const DONT_KNOW_LOCAL = new Set(
  `माहीत नाही, मला माहीत नाही, माहिती नाही, मला माहिती नाही
জানি না, আমি জানি না
ખબર નથી, મને ખબર નથી
ਪਤਾ ਨਹੀਂ, ਮੈਨੂੰ ਪਤਾ ਨਹੀਂ, ਮੈਨੂੰ ਨਹੀਂ ਪਤਾ
தெரியாது, எனக்கு தெரியாது, எனக்குத் தெரியாது, தெரியல, எனக்கு தெரியல
తెలియదు, నాకు తెలియదు, తెలీదు, నాకు తెలీదు
ಗೊತ್ತಿಲ್ಲ, ನನಗೆ ಗೊತ್ತಿಲ್ಲ
അറിയില്ല, എനിക്ക് അറിയില്ല, എനിക്കറിയില്ല
ଜାଣିନି, ମୁଁ ଜାଣିନି, ଜାଣେ ନାହିଁ, ମୁଁ ଜାଣେ ନାହିଁ`
    .split(/[,\n]/)
    .map(plain),
);

/** Only a plain "pata nahi". Anything longer goes to the marking, in case it explains something. */
export const saysDontKnow = (text: string) =>
  DONT_KNOW.test(text.toLowerCase().replace(/[^a-z]+/g, " ").trim()) || DONT_KNOW_LOCAL.has(plain(text));

/** "Answer bata do na". Not "mera answer 15 hai", which tells him something. */
export const asksForAnswer = (text: string) => {
  const said = ` ${plain(text)} `;
  return (
    said.split(" ").length <= 11 &&
    !numbersIn(text).length &&
    / (answers?|ans|jawab|javab|uttar|solution|जवाब|उत्तर|आंसर|आन्सर|सॉल्यूशन) /.test(said) &&
    / (bata|batao|bataao|bataiye|do|de|dedo|dena|kya|tell|give|what|whats|बता|बताओ|बताइए|दो|दे|देना|क्या) /.test(said)
  );
};

export async function takeTurn(
  before: Memory,
  input: Input,
  lesson: Lesson,
  ask: Markers & { write: Ask },
  onUnderstood?: (memory: Memory) => void, // a fact has just become clear, before he has his next line
): Promise<TurnResult> {
  const lines = linesOf(lesson);
  const memory: Memory = structuredClone(before);
  if ("retry" in input) return tryAgain(memory, lesson);

  const said = "said" in input ? input.said : lesson.language === "hi-IN" ? "Pata nahi" : "I don't know";
  memory.turns.push({ who: "student", text: said });

  let reply: Reply = "stuck";
  let newlyClear: string[] = [];
  const asksIt = !!lesson.guide && asksForAnswer(said);
  if ("said" in input && !saysDontKnow(said) && !asksIt) {
    const marking = await markChat(memory, lesson, ask);
    if (marking.safety) return safety(before, lesson);
    reply = marking.reply;
    newlyClear = Object.keys(marking.explained);
    for (const id of newlyClear) {
      Object.assign(markOf(memory, id), { status: "clear", quote: marking.explained[id], left: false });
      if (!memory.page.includes(id)) memory.page.push(id);
    }
  }

  const understood = newlyClear.length > 0;
  if (understood) {
    onUnderstood?.(memory);
    memory.leftInRow = 0;
  }
  if (lesson.guide && !understood && "said" in input) {
    // A number that isn't in the problem is what they worked out. He can't say if it is right, so he
    // asks how to tell. Once is enough
    const { finalAnswer } = guideLines(lesson);
    const printed = numbersIn(lesson.guide.problem);
    if (numbersIn(said).some((n) => !printed.includes(n)) && !memory.turns.some((t) => t.who === "chiku" && t.text === finalAnswer.show)) {
      memory.offTopic = 0;
      return { line: finalAnswer, kind: "question", prepared: true, memory: asks(memory, finalAnswer) };
    }
  }
  const { step, id } = nextStep(memory, reply, understood);
  if (step !== "steer") memory.offTopic = 0;
  open(memory, id);
  const mark = markOf(memory, id);
  const idea = ideaOf(lesson, id);
  // Right, but without the word for it? Then he tells them the word first.
  const terms = newTerms(memory, lesson, newlyClear);
  for (const line of terms) say(memory, line);
  return { ...(await next()), terms };

  function next(): TurnResult | Promise<TurnResult> {
    if (step === "finish" || tooLong(memory)) return finish(memory, lesson, step !== "finish");

    switch (step) {
      case "steer":
        if (++memory.offTopic > MAX_OFF_TOPIC) return finish(memory, lesson, true);
        return steer(memory, lesson, idea, ask.write, before);
      case "help": {
        const lead = understood ? lines.more : asksIt ? guideLines(lesson).askedForAnswer : reply === "stuck" ? lines.stuck : guideLines(lesson).tried;
        return guideOn(memory, lesson, id, lead);
      }
      case "hint": {
        const line = understood ? join(lines.more, idea.hint) : hintLine(memory, lesson, idea, reply === "stuck");
        mark.hinted = true;
        return { line, kind: "help", prepared: true, hint: true, bubble: idea.hint.show, memory: asks(memory, line) };
      }
      case "explain":
        memory.explained = true;
        return explain(memory, { whole: true, steps: wholeTopic(lesson) }, (m) => askAbout(m, idea));
      case "ask":
        return askAbout(memory, idea, mark.again ? idea.easy : idea.check);
      case "again":
        mark.again = true;
        return explain(memory, { whole: false, steps: [{ line: join(lines.again, idea.tell), part: id }] }, (m) =>
          askAbout(m, idea, idea.easy),
        );
      case "leave":
        mark.left = true;
        memory.leftInRow++;
        if (lesson.guide) return leaveStep(memory, lesson);
        return explain(memory, { whole: false, steps: [tellAnswer(lesson, idea)] }, (m) => {
          const after = nextFact(m);
          const tired = m.leftInRow >= MAX_LEFT_IN_ROW;
          if (!after || tired) return finish(m, lesson, tired);
          open(m, after.id);
          return askAbout(m, ideaOf(lesson, after.id));
        });
    }
  }
}

const guideLines = (lesson: Lesson) => GUIDE[lesson.language as Written];

/** A problem to solve: his next question for this step, each one smaller than the last. */
function guideOn(memory: Memory, lesson: Lesson, id: string, lead: Line): TurnResult {
  open(memory, id);
  const mark = markOf(memory, id);
  const idea = ideaOf(lesson, id);
  const hint = !mark.hinted;
  const ask = hint ? idea.hint : mark.asked ? idea.easy : idea.check;
  if (hint) mark.hinted = true;
  else if (!mark.asked) mark.asked = true;
  else mark.again = true;
  const line = join(lead, ask);
  return { line, kind: hint ? "help" : "question", prepared: true, hint, ...(hint && { bubble: idea.hint.show }), memory: asks(memory, line) };
}

/** Nothing worked for this step. He doesn't know it either, so it stays open for their teacher. */
function leaveStep(memory: Memory, lesson: Lesson): TurnResult {
  const { stillStuck } = guideLines(lesson);
  const after = nextFact(memory);
  const tired = memory.leftInRow >= MAX_LEFT_IN_ROW;
  if (after && !tired) return guideOn(memory, lesson, after.id, stillStuck);
  return finish(memory, lesson, tired, stillStuck);
}

/** Explain first, then say the line that "then" gives. */
function explain(memory: Memory, what: NonNullable<TurnResult["explain"]>, then: (memory: Memory) => TurnResult): TurnResult {
  for (const { line, part } of what.steps) if (part) memory.turns.push({ who: "answer", text: line.show });
  return { ...then(memory), explain: what };
}

/** Once the topic is explained, his questions are about that explanation. */
function askAbout(memory: Memory, idea: Idea, wanted = idea.check): TurnResult {
  const line = another(memory, idea, wanted);
  memory.question = line.show;
  return { line, kind: "question", prepared: true, memory: say(memory, line) };
}

/** Never the same question twice in a row: if he has just asked this one, he asks the other. */
const another = (memory: Memory, { check, easy }: Idea, wanted: Line) =>
  wanted.show !== memory.question ? wanted : wanted === easy ? check : easy;

const wholeTopic = (lesson: Lesson): Step[] => [
  { line: linesOf(lesson).explain, part: null },
  ...lesson.ideas.map((i) => ({ line: i.tell, part: i.id })),
];
const tellAnswer = (lesson: Lesson, idea: Idea): Step => ({ line: join(linesOf(lesson).tell, idea.answer), part: idea.id });
function hintLine(memory: Memory, lesson: Lesson, idea: Idea, stuck: boolean): Line {
  const { tried, firstStuck, stuck: again } = linesOf(lesson);
  return join(!stuck ? tried : memory.marks.every((m) => !m.hinted) ? firstStuck : again, idea.hint);
}

/** How he names the facts that were just explained, leaving out words that have already come up. */
function newTerms(memory: Memory, lesson: Lesson, ids: string[]): Line[] {
  const heard = plain(memory.turns.map((t) => t.text).join(" "));
  return ids.flatMap((id) => {
    const { term } = ideaOf(lesson, id);
    return term && !term.words.some((w) => ` ${heard} `.includes(` ${plain(w)} `)) ? [term.line] : [];
  });
}

/** What he may need to say next, so that its voice can be ready in time. */
export function upNext(memory: Memory, lesson: Lesson): Line[] {
  const lines = linesOf(lesson);
  const idea = ideaOf(lesson, memory.now);
  const mark = markOf(memory, memory.now);
  const terms = newTerms(memory, lesson, [idea.id]);
  if (lesson.guide) {
    const { tried, finalAnswer } = guideLines(lesson);
    const after = memory.marks.find((m) => m.status !== "clear" && !m.hinted && m !== mark);
    const next = mark.again
      ? [leaveStep(leftOpen(memory, idea.id), lesson).line]
      : [lines.stuck, tried].map((lead) => guideOn(structuredClone(memory), lesson, idea.id, lead).line);
    return [...next, finalAnswer, ...(after ? [join(lines.more, ideaOf(lesson, after.id).hint)] : [])];
  }
  if (!memory.explained) {
    const after = memory.marks.find((m) => m.status !== "clear" && !m.hinted && m !== mark);
    return [
      ...(mark.hinted
        ? [...wholeTopic(lesson).map((s) => s.line), idea.check]
        : [hintLine(memory, lesson, idea, true), hintLine(memory, lesson, idea, false)]),
      ...terms,
      ...(after ? [join(lines.more, ideaOf(lesson, after.id).hint)] : []),
    ];
  }
  const after = memory.marks.find((m) => m.status !== "clear" && !m.left && m !== mark);
  return [
    ...(mark.again ? [tellAnswer(lesson, idea).line] : [join(lines.again, idea.tell), another(memory, idea, idea.easy)]),
    ...(after ? [ideaOf(lesson, after.id).check] : []),
  ];
}

/** The same chat, if he leaves this one open now. */
function leftOpen(memory: Memory, id: string): Memory {
  const copy = structuredClone(memory);
  markOf(copy, id).left = true;
  copy.leftInRow++;
  return copy;
}

const markOf = (memory: Memory, id: string) => memory.marks.find((m) => m.id === id)!;
const ideaOf = (lesson: Lesson, id: string) => lesson.ideas.find((i) => i.id === id)!;

/** Move to a fact, and give it a line in the notebook. */
function open(memory: Memory, id: string) {
  if (memory.now === id) return;
  memory.now = id;
  if (!memory.page.includes(id)) memory.page.push(id);
}

const safety = (memory: Memory, lesson: Lesson): TurnResult => ({
  line: SAFETY[lesson.language],
  kind: "safety",
  prepared: true,
  memory,
});

/** At the end, the student can try an open fact again. It starts fresh. */
function tryAgain(memory: Memory, lesson: Lesson): TurnResult {
  const lines = linesOf(lesson);
  const mark = openFact(memory);
  if (tooLong(memory)) memory.turns = memory.turns.slice(-20);
  if (!mark) return finish(memory, lesson, false);
  Object.assign(mark, { hinted: !memory.explained, asked: false, again: false, left: false });
  memory.leftInRow = memory.offTopic = 0;
  open(memory, mark.id);
  const idea = ideaOf(lesson, mark.id);
  if (!memory.explained) {
    const line = join(lines.retry, idea.hint);
    return { line, kind: "help", prepared: true, hint: true, bubble: idea.hint.show, memory: asks(memory, line) };
  }
  // Everything has been explained, so go back to that part first
  const steps = [{ line: join(lines.retry, idea.tell), part: idea.id }];
  return explain(memory, { whole: false, steps }, (m) => askAbout(m, idea));
}

/** Off topic: a live line, checked before Chiku says it. One second chance, then a prepared one. */
async function steer(memory: Memory, lesson: Lesson, idea: Idea, ask: Ask, before: Memory): Promise<TurnResult> {
  const mark = markOf(memory, idea.id);
  const start = !memory.explained && !mark.hinted;
  const done = (line: Line, prepared: boolean): TurnResult => ({ line, kind: "question", prepared, memory: asks(memory, line) });
  const ready = () => {
    const openers = linesOf(lesson).steer;
    const opener = openers[(memory.offTopic - 1) % openers.length];
    const last = start ? lesson.opening : !memory.explained && !mark.asked ? idea.hint : mark.again ? idea.easy : idea.check;
    return done(join(opener, last), true);
  };
  // With a problem to solve, a new line could give something away
  if (lesson.guide) return ready();
  // Our checks on a new line only know Hinglish and English, so elsewhere he keeps to his own lines
  if (!isWritten(lesson.language)) return ready();

  const curious = start ? `what "${lesson.title}" even is, because they have not told you yet` : idea.curious;
  const messages: Message[] = [
    { role: "system", content: systemPrompt(lesson) },
    { role: "user", content: steerPrompt(memory, curious) },
  ];
  const check = (line: Line) => brokenRule(line, memory.turns, lesson);
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await ask(messages, { schema: REPLY_SCHEMA, temperature: 0.7 });
    const reply = parseReply(raw);
    if (reply?.safety) return safety(before, lesson);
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
  return ready();
}

function finish(memory: Memory, lesson: Lesson, tired: boolean, lead?: Line): TurnResult {
  const last = lesson.guide && !openFact(memory) ? guideLines(lesson).allDone : closing(memory, lesson, tired);
  const line = lead ? join(lead, last) : last;
  return { line, kind: "done", prepared: true, memory: say(memory, line) };
}

/** He asks something, so that is what stands in his notebook too. */
function asks(memory: Memory, line: Line): Memory {
  memory.question = questionIn(line.show);
  return say(memory, line);
}

function say(memory: Memory, line: Line): Memory {
  memory.turns.push({ who: "chiku", text: line.show });
  return memory;
}
