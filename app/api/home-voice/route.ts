import { after } from "next/server";
import { languageOf, lessons } from "@/lessons";
import { errorResponse, fromOurPage } from "@/lib/http";
import { SAFETY } from "@/lib/chiku";
import { COVERS } from "@/lib/covers";
import { isWritten } from "@/lib/languages";
import { join } from "@/lib/lines";
import { homeIn, lessonIn } from "@/lib/local";
import { newMemory } from "@/lib/memory";
import { upNext } from "@/lib/turn";
import { keepVoice } from "@/lib/voice";

export const maxDuration = 30;

/** Chiku's voice on the home screen. Only lines that we wrote, so nobody can use it for other text. */
export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const language = languageOf(req);
  const params = new URL(req.url).searchParams;
  const [name, topic] = [params.get("line") ?? "", params.get("lesson") ?? ""];
  // "wait" is for while the rest is being translated, so it can't wait for that itself
  const waiting = name === "wait" && !isWritten(language) ? COVERS[language].wait : null;
  const home = waiting ? null : await homeIn(language);

  let line;
  if (waiting) line = { show: waiting, speak: waiting };
  else if (name === "safety") line = SAFETY[language];
  else if (home && Object.hasOwn(home, name)) line = home[name as keyof typeof home];
  else return Response.json({ error: "bad_request" }, { status: 400 });
  if (name === "yes" && Object.hasOwn(lessons["en-IN"], topic)) {
    const lesson = await lessonIn(language, topic);
    line = join(line, lesson.opening);
    // While they answer, get the voice ready for the first hint
    after(() => Promise.allSettled(upNext(newMemory(lesson), lesson).map((l) => keepVoice(l.speak, language))));
  }
  try {
    return Response.json({ audio: (await keepVoice(line.speak, language))?.toString("base64") ?? null });
  } catch (e) {
    return errorResponse(e);
  }
}
