// One turn of the chat: mark the answer, choose what to ask, write the line.
import type { Idea, Lesson, Line } from "../lessons/types.ts";
import { brokenRule, ECHO, onlyQuestion, parseReply } from "./checkReply.ts";
import { REPLY_SCHEMA, SAFETY, steerPrompt, systemPrompt, turnPrompt } from "./chiku.ts";
import { markChat } from "./marking.ts";
import { FREE_OFF_TOPIC, HINTS, MAX_ASKS, MAX_FOLLOW_UPS, planNext, type Memory, type Plan } from "./memory.ts";
import type { Ask, Message } from "./sarvam.ts";

export type Kind = "question" | "opening" | "dontKnow" | "done" | "safety";
export type TurnResult = {
  line: Line;
  kind: Kind;
  understood: boolean; // an idea has just become clear
  prepared: boolean; // a line from the lesson file, so its voice can be reused
  hint?: number; // which hint this is, 1 or 2
  answer?: Line; // read out first, before the line
  memory: Memory;
};

const DONT_KNOW =
  /^(mujhe |mujhko |mereko )?(toh )?(bilkul )?(pata|maloom|malum) (hi )?(nahi|nahin|nai|nhi)( hai| pata)?$|^(mujhe )?(nahi|nahin) (pata|maloom|malum)( hai)?$|^(i )?(dont|don t|do not) know$|^no idea$/;

/** Only a plain "pata nahi". Anything longer goes to the marking, in case it explains something. */
export const saysDontKnow = (text: string) =>
  DONT_KNOW.test(text.toLowerCase().replace(/[^a-z]+/g, " ").trim());

export async function takeTurn(
  before: Memory,
  answer: { said: string } | { dontKnow: true },
  lesson: Lesson,
  ask: { mark: Ask; write: Ask },
): Promise<TurnResult> {
  const said = "said" in answer ? answer.said : "Pata nahi";
  const memory: Memory = {
    ...before,
    turns: [...before.turns, { who: "student", text: said }],
    asked: [...before.asked],
    helped: [...before.helped],
  };
  if (!("said" in answer) || saysDontKnow(said)) return notSure(memory, lesson);

  const marking = await markChat(memory, lesson, ask.mark);
  if (marking.safety) return { line: SAFETY, kind: "safety", understood: false, prepared: true, memory: before };
  const clearNow = marking.marks.filter((m, i) => m.status === "clear" && memory.marks[i].status !== "clear");
  const changed = marking.marks.some((m, i) => m !== memory.marks[i]);
  memory.marks = marking.marks;
  if (marking.stuck && !changed) return notSure(memory, lesson);
  if (marking.offTopic && !changed) return steerBack(memory, lesson, ask.write);

  const understood = clearNow.length > 0;
  const stuckOn = lesson.ideas.findIndex((i) => i.id === memory.now);
  if (stuckOn >= 0 && memory.marks[stuckOn].status !== "clear") {
    // Both hints are used and it still isn't clear, so he looks it up.
    const idea = lesson.ideas[stuckOn];
    if (times(memory.helped, idea.id) === HINTS) return explain(memory, idea, lesson, understood);
  }
  const plan = bridge(memory, before, lesson) ?? planNext(memory, lesson, clearNow.map((m) => m.id));
  if (!plan) return finish(memory, lesson, understood);

  const written = await writeLine(memory, turnPrompt(memory, plan, understood), lesson, ask.write);
  if (written === "safety")
    return { line: SAFETY, kind: "safety", understood: false, prepared: true, memory: before };

  memory.asked.push(plan.why === "dig" ? `dig:${plan.idea.id}` : plan.idea.id);
  memory.now = plan.idea.id;
  if (plan.why !== "bridge") memory.followUps++;
  const line = written ?? preparedAsk(memory, plan);
  return { line, kind: "question", understood, prepared: !written, memory: say(memory, line) };
}

/** Every line is checked before Chiku says it. One second chance, then a prepared one. */
async function writeLine(memory: Memory, prompt: string, lesson: Lesson, ask: Ask, askAgain = false) {
  const messages: Message[] = [
    { role: "system", content: systemPrompt(lesson) },
    { role: "user", content: prompt },
  ];
  const check = (line: Line) => brokenRule(line, memory.turns, lesson, askAgain);
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await ask(messages, { schema: REPLY_SCHEMA, temperature: 0.7 });
    const reply = parseReply(raw);
    if (reply?.safety) return "safety";
    const problem = reply ? check(reply) : "Reply with the JSON only.";
    if (reply && !problem) return { show: reply.show, speak: reply.speak };
    // If only his opening repeats the student, the question alone is often fine.
    const question = reply && problem === ECHO ? onlyQuestion(reply) : null;
    if (question && !check(question)) return question;
    messages.push(
      { role: "assistant", content: raw || "{}" },
      { role: "user", content: `That line can't be used. ${problem} Try again, JSON only.` },
    );
  }
  return null;
}

/** An off-topic answer: a giggle, and then back to the same question. */
async function steerBack(memory: Memory, lesson: Lesson, ask: Ask): Promise<TurnResult> {
  memory.offTopic++;
  if (memory.offTopic > FREE_OFF_TOPIC && ++memory.followUps > MAX_FOLLOW_UPS) return finish(memory, lesson, false);
  const idea = lesson.ideas.find((i) => i.id === memory.now);
  const curious = idea?.curious ?? `what ${lesson.title} even is, because they have not told you yet`;
  const written = await writeLine(memory, steerPrompt(memory, curious), lesson, ask, true);
  if (written === "safety") return { line: SAFETY, kind: "safety", understood: false, prepared: true, memory };

  const { back, start } = lesson.steer;
  const opener = back[(memory.offTopic - 1) % back.length];
  const question = idea ? preparedAsk(memory, { idea, why: "missing" }) : start;
  const line = written ?? join(opener, question);
  return { line, kind: "question", understood: false, prepared: !written, memory: say(memory, line) };
}

/** A prepared question that he hasn't used yet in this chat, if there is one. */
function preparedAsk(memory: Memory, plan: Plan): Line {
  if (plan.why === "dig") return plan.idea.dig!.ask;
  const used = (line: Line) => memory.turns.some((t) => t.who === "chiku" && t.text.includes(line.show));
  return plan.idea.asks.find((line) => !used(line)) ?? plan.idea.asks[0];
}

/** They answered the first hint, so he builds on it. This doesn't use up a follow-up. */
function bridge(memory: Memory, before: Memory, lesson: Lesson): Plan | null {
  const i = lesson.ideas.findIndex((x) => x.id === memory.now);
  if (i < 0 || memory.marks[i].status !== "notyet") return null;
  const { id, hints } = lesson.ideas[i];
  const justAsked = before.turns.findLast((t) => t.who === "chiku")?.text.endsWith(hints[0].show);
  return justAsked && times(memory.asked, id) < MAX_ASKS ? { idea: lesson.ideas[i], why: "bridge" } : null;
}

const times = (list: string[], id: string) => list.filter((x) => x === id).length;
const join = (a: Line, b: Line): Line => ({ show: `${a.show} ${b.show}`, speak: `${a.speak} ${b.speak}` });

/**
 * "Pata nahi" costs nothing: it is never counted as one of the follow-ups.
 * Two hints, then the answer and a question to check it, then he moves on.
 */
function notSure(memory: Memory, lesson: Lesson): TurnResult {
  memory.stuck++;
  const { dontKnow, moveOn } = lesson;
  const result = (line: Line, hint?: number): TurnResult => ({
    line,
    kind: "dontKnow",
    understood: false,
    prepared: true,
    hint,
    memory: say(memory, line),
  });

  const at = lesson.ideas.findIndex((i) => i.id === memory.now);
  const clear = at >= 0 && memory.marks[at].status === "clear"; // stuck on a bonus question
  const idea = at >= 0 ? lesson.ideas[at] : planNext(memory, lesson)?.idea;
  if (idea && !clear) {
    memory.now = idea.id;
    const help = times(memory.helped, idea.id);
    if (help === HINTS) return explain(memory, idea, lesson, false);
    memory.helped.push(idea.id);
    if (help === 0) return result(join(memory.stuck === 1 ? dontKnow.first : dontKnow.again, idea.hints[0]), 1);
    if (help === 1) return result(join(dontKnow.second, idea.hints[1]), 2);
  }

  // Stuck even with the answer. Two ideas like that are enough for one chat.
  const left = lesson.ideas.filter((i) => times(memory.helped, i.id) > HINTS + 1).length;
  const plan = left < 2 ? planNext(memory, lesson) : null;
  if (!plan) return finish(memory, lesson, false);
  const next = preparedAsk(memory, plan);
  memory.asked.push(plan.idea.id);
  memory.now = plan.idea.id;
  return result(join(moveOn, next));
}

/** He finds the answer and reads it out, then asks a new question to see if it makes sense to them. */
function explain(memory: Memory, idea: Idea, lesson: Lesson, understood: boolean): TurnResult {
  memory.helped.push(idea.id);
  memory.asked.push(idea.id, idea.id); // after the check he won't bring it up again
  memory.turns.push({ who: "answer", text: idea.answer.show });
  return {
    line: idea.check,
    kind: "dontKnow",
    understood,
    prepared: true,
    answer: { show: idea.answer.show, speak: `${lesson.dontKnow.answer.speak} ${idea.answer.speak}` },
    memory: say(memory, idea.check),
  };
}

function finish(memory: Memory, lesson: Lesson, understood: boolean): TurnResult {
  const clear = memory.marks.filter((m) => m.status === "clear").length;
  const noted = memory.marks.some((m) => m.status !== "notyet");
  const line = lesson.closing[clear === memory.marks.length ? "all" : noted ? "some" : "none"];
  return { line, kind: "done", understood, prepared: true, memory: say(memory, line) };
}

function say(memory: Memory, line: Line): Memory {
  return { ...memory, turns: [...memory.turns, { who: "chiku", text: line.show }] };
}
