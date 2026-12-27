import { languageOf, lessonName } from "@/lessons";
import { errorResponse, fromOurPage } from "@/lib/http";
import { talkPart } from "@/lib/local";

export const maxDuration = 60;

/** One lesson in one language. Each lesson comes on its own, so that a new one never holds up the rest. */
export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  try {
    return Response.json(await talkPart(languageOf(req), lessonName(req)));
  } catch (e) {
    return errorResponse(e);
  }
}
