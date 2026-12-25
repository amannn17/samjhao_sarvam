import { fixedDeposit as lesson } from "@/lessons/fixed-deposit";
import type { Line } from "@/lessons/types";
import { brokenRule, parseReply } from "@/lib/checkReply";
import { SAFETY, systemPrompt } from "@/lib/chiku";
import { errorResponse, fromOurPage } from "@/lib/http";
import { chat, SarvamError, speak, type Message } from "@/lib/sarvam";

export const maxDuration = 60;

type Kind = "question" | "opening" | "dontKnow" | "safety";

// Lines that never change are only voiced once per server, so they start faster.
const voiced = new Map<string, string>();

async function writeQuestion(transcript: string, asked: string): Promise<{ line: Line; kind: Kind }> {
  const messages: Message[] = [
    { role: "system", content: systemPrompt(lesson) },
    { role: "user", content: JSON.stringify({ you_last_asked: asked, student_said: transcript }) },
  ];

  // Check every line before Chiku says it. One second chance, then a prepared line.
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await chat(messages);
    const reply = parseReply(raw);
    if (reply?.safety) return { line: SAFETY, kind: "safety" };
    const problem = reply ? brokenRule(reply, transcript, lesson) : "Reply with the JSON only.";
    if (reply && !problem) return { line: { show: reply.show, speak: reply.speak }, kind: "question" };
    messages.push(
      { role: "assistant", content: raw || "{}" },
      { role: "user", content: `That line can't be used. ${problem} Try again, JSON only.` },
    );
  }
  return { line: lesson.backup, kind: "question" };
}

export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const fixed: { line: Line; kind: Kind } | null =
    body?.opening === true
      ? { line: lesson.opening, kind: "opening" }
      : body?.dontKnow === true
        ? { line: lesson.dontKnow, kind: "dontKnow" }
        : null;
  const transcript = typeof body?.transcript === "string" ? body.transcript.trim().slice(0, 1500) : "";
  const asked = typeof body?.asked === "string" ? body.asked.slice(0, 300) : lesson.opening.show;
  if (!fixed && !transcript) return Response.json({ error: "bad_request" }, { status: 400 });

  try {
    const { line, kind } = fixed ?? (await writeQuestion(transcript, asked));

    // If only the voice fails, the words still reach the student.
    // A missing or wrong key is a setup problem, so that one is shown.
    const speaking = voiced.get(line.speak) ?? speak(line.speak, lesson.language);
    const audio = await Promise.resolve(speaking).catch((e) => {
      if (e instanceof SarvamError && (e.code === "no_key" || e.code === "bad_key")) throw e;
      console.error("Voice failed:", e instanceof Error ? e.message : "");
      return null;
    });
    if (fixed && audio) voiced.set(line.speak, audio);
    return Response.json({ text: line.show, kind, audio });
  } catch (e) {
    return errorResponse(e);
  }
}
