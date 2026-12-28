import { languageOf } from "@/lessons";
import { SOUNDS } from "@/lib/chiku";
import { errorResponse, fromOurPage } from "@/lib/http";
import { cleanName, exclaim } from "@/lib/name";
import { keepVoice, voiceOnce } from "@/lib/voice";

export const maxDuration = 30;

/** Chiku's short sounds, such as "Hmm…", so they can play without any wait. */
export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const language = languageOf(req);
  const sounds = SOUNDS[language];
  const name = cleanName((await req.json().catch(() => null))?.name);
  try {
    const [wow, thinking, wowName] = await Promise.all(
      [keepVoice(sounds.wow, language), keepVoice(sounds.thinking, language), name ? voiceOnce(exclaim(sounds.wow, name), language) : null].map(
        async (audio) => (await audio)?.toString("base64") ?? null,
      ),
    );
    return Response.json({ wow, thinking, wowName });
  } catch (e) {
    return errorResponse(e);
  }
}
