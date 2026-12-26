import { lesson } from "@/lessons";
import { errorResponse, fromOurPage } from "@/lib/http";
import { LINES } from "@/lib/lines";
import { newMemory, readMemory } from "@/lib/memory";
import { CHIKU_MODEL, chat, MARKING_MODEL } from "@/lib/sarvam";
import { takeTurn, type TurnResult } from "@/lib/turn";
import { voice } from "@/lib/voice";

export const maxDuration = 60;

export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const said = typeof body?.said === "string" ? body.said.trim().slice(0, 1500) : "";
  if (body?.opening !== true && body?.dontKnow !== true && body?.retry !== true && !said)
    return Response.json({ error: "bad_request" }, { status: 400 });

  try {
    const turn: TurnResult =
      body.opening === true
        ? { line: lesson.opening, kind: "opening", understood: false, prepared: true, memory: newMemory(lesson) }
        : await takeTurn(readMemory(body.memory, lesson), said ? { said } : body.retry ? { retry: true } : { dontKnow: true }, lesson, {
            mark: (messages, options) => chat(MARKING_MODEL, messages, options),
            write: (messages, options) => chat(CHIKU_MODEL, messages, options),
          });
    const [audio, answerAudio] = await Promise.all([
      voice(turn.line.speak, lesson.language, turn.prepared),
      turn.answer ? voice(turn.answer.speak, lesson.language, true) : null,
    ]);
    const { line, kind, understood, hint = null, memory } = turn;
    const answer = turn.answer ? { intro: LINES.answer.show, text: turn.answer.show, audio: answerAudio } : null;
    return Response.json({ text: line.show, kind, understood, hint, answer, memory, audio });
  } catch (e) {
    return errorResponse(e);
  }
}
