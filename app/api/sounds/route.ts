import { languageOf } from "@/lessons";
import { SOUNDS } from "@/lib/chiku";
import { errorResponse, fromOurPage } from "@/lib/http";
import { keepVoice } from "@/lib/voice";

export const maxDuration = 30;

/** Chiku's short sounds, such as "Hmm…", so they can play without any wait. */
export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const language = languageOf(req);
  const sounds = SOUNDS[language];
  try {
    const [wow, thinking] = await Promise.all(
      [sounds.wow, sounds.thinking].map(async (s) => (await keepVoice(s, language))?.toString("base64") ?? null),
    );
    return Response.json({ wow, thinking });
  } catch (e) {
    return errorResponse(e);
  }
}
