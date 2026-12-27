import { languageOf, lessons } from "@/lessons";
import { errorResponse, fromOurPage } from "@/lib/http";
import { isWritten } from "@/lib/languages";
import { linesToSave } from "@/lib/local";

export const maxDuration = 60;

/** For us, not for students: the translated lines, to save in translations/. "part" is "screen" or the name of a lesson. */
export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const language = languageOf(req);
  const part = new URL(req.url).searchParams.get("part") ?? "screen";
  if (isWritten(language) || (part !== "screen" && !Object.hasOwn(lessons["en-IN"], part)))
    return Response.json({ error: "bad_request" }, { status: 400 });
  try {
    return Response.json(await linesToSave(language, part));
  } catch (e) {
    return errorResponse(e);
  }
}
