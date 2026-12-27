import { languageOf } from "@/lessons";
import { errorResponse, fromOurPage } from "@/lib/http";
import { screenIn } from "@/lib/local";

export const maxDuration = 60;

/** The home screen in one language. The browser asks for it when a student chooses a language that we don't write ourselves. */
export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  try {
    return Response.json(await screenIn(languageOf(req)));
  } catch (e) {
    return errorResponse(e);
  }
}
