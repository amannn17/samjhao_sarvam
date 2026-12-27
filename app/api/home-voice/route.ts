import { after } from "next/server";
import { languageOf, lessons } from "@/lessons";
import { HOME_LINES, type HomeLine } from "@/lib/homeLines";
import { errorResponse, fromOurPage } from "@/lib/http";
import { SAFETY } from "@/lib/chiku";
import { join } from "@/lib/lines";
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
  const lesson = Object.hasOwn(lessons[language], topic) ? lessons[language][topic] : null;

  let line;
  if (name === "safety") line = SAFETY[language];
  else if (Object.hasOwn(HOME_LINES[language], name)) line = HOME_LINES[language][name as HomeLine];
  else return Response.json({ error: "bad_request" }, { status: 400 });
  if (name === "yes" && lesson) {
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
