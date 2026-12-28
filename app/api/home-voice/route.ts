import { after } from "next/server";
import { languageOf, lessons } from "@/lessons";
import { errorResponse, fromOurPage } from "@/lib/http";
import { COVERS } from "@/lib/covers";
import { unseal } from "@/lib/pass";
import { PHOTO_LINES, type PhotoLine } from "@/lib/photoWords";
import type { Lesson, Line } from "@/lessons/types";
import { isWritten } from "@/lib/languages";
import { join } from "@/lib/lines";
import { HOME_LINES, WITH_NAME, type HomeLine } from "@/lib/homeLines";
import { asksIn, homeIn, lessonIn } from "@/lib/local";
import { newMemory } from "@/lib/memory";
import { callingLine, cleanName } from "@/lib/name";
import { upNext } from "@/lib/turn";
import { keepVoice, voiceOnce } from "@/lib/voice";

export const maxDuration = 60;

/** Chiku's voice on the home screen. Only lines that we wrote, with a name in some of them, so nobody can use it for other text. */
export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const language = languageOf(req);
  const params = new URL(req.url).searchParams;
  const [which, topic] = [params.get("line") ?? "", params.get("lesson") ?? ""];
  const body = await req.json().catch(() => null);

  let line: Line;
  let lesson: Lesson | null = null;
  let keep = true;
  if (which === "wait" && !isWritten(language)) {
    line = { show: COVERS[language].wait, speak: COVERS[language].wait }; // while the rest is being translated, so it can't wait for that itself
  } else if (which === "ask" && Object.hasOwn(lessons["en-IN"], topic)) {
    line = (await asksIn(language))[topic];
    lesson = await lessonIn(language, topic);
  } else if (Object.hasOwn(HOME_LINES["en-IN"], which)) {
    const home = which as HomeLine;
    const name = WITH_NAME.includes(home) ? cleanName(body?.name) : "";
    line = callingLine(name, (await homeIn(language))[home]);
    keep = !name;
  } else if (isWritten(language) && Object.hasOwn(PHOTO_LINES[language], which)) {
    line = PHOTO_LINES[language][which as PhotoLine];
    if (which === "photo-yes") lesson = unseal(body?.pass);
    if (lesson) line = join(line, lesson.opening);
  } else return Response.json({ error: "bad_request" }, { status: 400 });

  if (lesson) {
    const chosen = lesson;
    // While they answer, get the voice ready for the first hint
    after(() => Promise.allSettled(upNext(newMemory(chosen), chosen).map((l) => keepVoice(l.speak, language))));
  }
  try {
    const audio = await (keep ? keepVoice : voiceOnce)(line.speak, language);
    return Response.json({ audio: audio?.toString("base64") ?? null });
  } catch (e) {
    return errorResponse(e);
  }
}
