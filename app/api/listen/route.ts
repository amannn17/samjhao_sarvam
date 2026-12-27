import { listeningFor } from "@/lessons";
import { errorResponse, fromOurPage } from "@/lib/http";
import { transcribe } from "@/lib/sarvam";

export const maxDuration = 30;

const MAX_BYTES = 2_000_000; // 25 seconds of our audio is about 800 KB

export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES)
    return Response.json({ error: "too_long" }, { status: 413 });

  const audio = await req.blob();
  if (!audio.size || audio.size > MAX_BYTES)
    return Response.json({ error: "bad_request" }, { status: 400 });

  const { language, listenFor } = listeningFor(req);
  try {
    return Response.json({ transcript: await transcribe(audio, language, listenFor) });
  } catch (e) {
    return errorResponse(e);
  }
}
