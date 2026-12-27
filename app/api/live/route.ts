import { upgradeWebSocket } from "@vercel/functions";
import { listeningFor } from "@/lessons";
import { fromOurPage } from "@/lib/http";
import { relay } from "@/lib/relay";
import { openLiveListening } from "@/lib/sarvam";

export const maxDuration = 60;

/** Live words while the student speaks. This needs Vercel; elsewhere the app works without it. */
export async function GET(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const { language, listenFor } = listeningFor(req);
  try {
    return await upgradeWebSocket((student) => relay(student, openLiveListening(language, listenFor)));
  } catch (e) {
    console.error("Live words are off:", e instanceof Error ? e.message : "");
    return Response.json({ error: "failed" }, { status: 501 });
  }
}
