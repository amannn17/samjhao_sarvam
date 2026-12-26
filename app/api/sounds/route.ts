import { lessonOf } from "@/lessons";
import { SOUNDS } from "@/lib/chiku";
import { errorResponse, fromOurPage } from "@/lib/http";
import { keepVoice } from "@/lib/voice";

export const maxDuration = 30;

/** Chiku's short sounds, such as "Hmm…", so they can play without any wait. */
export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const lesson = lessonOf(req);
  try {
    const [wow, thinking] = await Promise.all(
      [SOUNDS.wow, SOUNDS.thinking].map(async (s) => (await keepVoice(s, lesson.language))?.toString("base64") ?? null),
    );
    return Response.json({ wow, thinking });
  } catch (e) {
    return errorResponse(e);
  }
}
