import { after } from "next/server";
import { languageOf, lessonName } from "@/lessons";
import type { Line } from "@/lessons/types";
import type { ReplyEvent } from "@/lib/askChiku";
import { errorCode, fromOurPage } from "@/lib/http";
import { arrange } from "@/lib/layouts";
import { lessonIn } from "@/lib/local";
import { unseal } from "@/lib/pass";
import { PHOTO } from "@/lib/photoWords";
import { newMemory, readMemory, type Memory } from "@/lib/memory";
import { CHIKU_MODEL, chat, decide, MARKING_MODEL, PRISM_LANGUAGES } from "@/lib/sarvam";
import { takeTurn, upNext, type Input, type TurnResult } from "@/lib/turn";
import { callingLine, cleanName } from "@/lib/name";
import { keepVoice, voice } from "@/lib/voice";

export const maxDuration = 60;

/** Sends the reply in pieces, as soon as each is ready. See ReplyEvent for the order. */
export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const said = typeof body?.said === "string" ? body.said.trim().slice(0, 1500) : "";
  const input: Input | null = said ? { said } : body?.retry === true ? { retry: true } : body?.dontKnow === true ? { dontKnow: true } : null;
  if (!input && body?.opening !== true) return Response.json({ error: "bad_request" }, { status: 400 });
  const fromPhoto = new URL(req.url).searchParams.get("lesson") === PHOTO;
  const lesson = fromPhoto ? unseal(body.pass) : await lessonIn(languageOf(req), lessonName(req));
  if (!lesson) return Response.json({ error: "photo_gone" }, { status: 400 });

  const encoder = new TextEncoder();
  let next: Memory | null = null;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ReplyEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // The student has closed the page
        }
      };
      const say = async (which: number | "line", line: Line, keep: boolean) => {
        for await (const part of voice(line, lesson.language, keep)) send({ voice: which, part: part.toString("base64") });
        send({ voice: which, part: null });
      };

      try {
        const turn: TurnResult = input
          ? await takeTurn(
              readMemory(body.memory, lesson),
              input,
              lesson,
              {
                mark: (messages, options) => chat(MARKING_MODEL, messages, options),
                decide: PRISM_LANGUAGES.includes(lesson.language) ? decide : undefined,
                write: (messages, options) => chat(CHIKU_MODEL, messages, options),
              },
              ({ marks, page }) => send({ understood: { marks, page } }),
            )
          : { line: lesson.opening, kind: "opening", prepared: true, memory: newMemory(lesson) };
        const { kind, hint = false, terms = [], explain, memory } = turn;
        // Once he understands all of it, he thanks them by name
        const name = kind === "done" && memory.marks.every((m) => m.status === "clear") ? cleanName(body.name) : "";
        const line = callingLine(name, turn.line);
        if (kind !== "done" && kind !== "safety") next = memory;
        send({
          reply: {
            text: turn.bubble ?? line.show,
            kind,
            hint,
            terms: terms.map((t) => ({ text: t.show, fact: lesson.ideas.find((i) => i.term?.line === t)!.id })),
            explain: explain
              ? {
                  whole: explain.whole,
                  steps: explain.steps.map((s) => ({
                    text: s.line.show,
                    part: s.part ? lesson.ideas.findIndex((i) => i.id === s.part) : null,
                  })),
                  drawing: arrange(lesson),
                }
              : null,
            memory,
          },
        });
        await Promise.all([...[...terms, ...(explain?.steps ?? []).map((s) => s.line)].map((l, i) => say(i, l, true)), say("line", line, turn.prepared && !name)]);
      } catch (e) {
        send({ error: errorCode(e) });
      }
      try {
        controller.close();
      } catch {
        // Already closed
      }
    },
  });

  // While the student talks, get the voice ready for the help they may need next.
  after(async () => {
    if (next) await Promise.allSettled(upNext(next, lesson).map((line) => keepVoice(line.speak, lesson.language)));
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform" },
  });
}
