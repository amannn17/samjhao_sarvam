// One turn of the chat: mark the answer, choose what to ask, write the line.
import type { Lesson, Line } from "../lessons/types.ts";
import { brokenRule, parseReply } from "./checkReply.ts";
import { REPLY_SCHEMA, SAFETY, systemPrompt, turnPrompt } from "./chiku.ts";
import { markChat } from "./marking.ts";
import { MAX_FOLLOW_UPS, planNext, type Memory, type Plan } from "./memory.ts";
import type { Ask, Message } from "./sarvam.ts";

export type Kind = "question" | "opening" | "dontKnow" | "done" | "safety";
export type TurnResult = {
  line: Line;
  kind: Kind;
  understood: boolean; // an idea has just become clear
  prepared: boolean; // a line from the lesson file, so its voice can be reused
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
  };
  if (!("said" in answer) || saysDontKnow(said)) return notSure(memory, lesson);

  const marking = await markChat(memory, lesson, ask.mark);
  if (marking.safety) return { line: SAFETY, kind: "safety", understood: false, prepared: true, memory: before };
  const clearNow = marking.marks.filter((m, i) => m.status === "clear" && memory.marks[i].status !== "clear");
  const changed = marking.marks.some((m, i) => m !== memory.marks[i]);
  memory.marks = marking.marks;
  if (marking.stuck && !changed) return notSure(memory, lesson);

  const understood = clearNow.length > 0;
  const plan = planNext(memory, lesson, clearNow.map((m) => m.id));
  if (!plan) return finish(memory, lesson, understood);

  const written = await writeLine(memory, plan, understood, lesson, ask.write);
  if (written === "safety")
    return { line: SAFETY, kind: "safety", understood: false, prepared: true, memory: before };

  memory.asked.push(plan.why === "dig" ? `dig:${plan.idea.id}` : plan.idea.id);
  memory.followUps++;
  const line = written ?? preparedAsk(memory, plan);
  return { line, kind: "question", understood, prepared: !written, memory: say(memory, line) };
}

/** Every line is checked before Chiku says it. One second chance, then a prepared one. */
async function writeLine(memory: Memory, plan: Plan, understood: boolean, lesson: Lesson, ask: Ask) {
  const messages: Message[] = [
    { role: "system", content: systemPrompt(lesson) },
    { role: "user", content: turnPrompt(memory, plan, understood) },
  ];
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await ask(messages, { schema: REPLY_SCHEMA, temperature: 0.7 });
    const reply = parseReply(raw);
    if (reply?.safety) return "safety";
    const problem = reply ? brokenRule(reply, memory.turns, lesson) : "Reply with the JSON only.";
    if (reply && !problem) return { show: reply.show, speak: reply.speak };
    messages.push(
      { role: "assistant", content: raw || "{}" },
      { role: "user", content: `That line can't be used. ${problem} Try again, JSON only.` },
    );
  }
  return null;
}

/** A prepared question that he hasn't used yet in this chat, if there is one. */
function preparedAsk(memory: Memory, plan: Plan): Line {
  if (plan.why === "dig") return plan.idea.dig!.ask;
  const used = (line: Line) => memory.turns.some((t) => t.who === "chiku" && t.text.includes(line.show));
  return plan.idea.asks.find((line) => !used(line)) ?? plan.idea.asks[0];
}

/** "Pata nahi" costs nothing: it is never counted as one of the follow-ups. */
function notSure(memory: Memory, lesson: Lesson): TurnResult {
  memory.stuck++;
  const result = (line: Line): TurnResult => ({
    line,
    kind: "dontKnow",
    understood: false,
    prepared: true,
    memory: say(memory, line),
  });
  if (memory.stuck === 1) return result(lesson.dontKnow);

  // He leaves the idea they are stuck on, and asks about another one.
  const last = memory.asked.findLast((a) => !a.startsWith("dig:"));
  if (last) memory.asked.push(last);
  const plan = planNext({ ...memory, followUps: Math.min(memory.followUps, MAX_FOLLOW_UPS - 1) }, lesson);
  if (!plan) return finish(memory, lesson, false);
  const next = preparedAsk(memory, plan);
  memory.asked.push(plan.idea.id);
  return result({
    show: `${lesson.moveOn.show} ${next.show}`,
    speak: `${lesson.moveOn.speak} ${next.speak}`,
  });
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
