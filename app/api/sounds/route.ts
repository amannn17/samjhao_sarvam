import { fixedDeposit } from "@/lessons/fixed-deposit";
import { SOUNDS } from "@/lib/chiku";
import { errorResponse, fromOurPage } from "@/lib/http";
import { voice } from "@/lib/voice";

export const maxDuration = 30;

/** Chiku's short sounds, such as "Hmm…", so they can play without any wait. */
export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  try {
    const [wow, ...thinking] = await Promise.all(
      [SOUNDS.wow, ...SOUNDS.thinking].map((s) => voice(s, fixedDeposit.language, true)),
    );
    return Response.json({ wow, thinking: thinking.filter(Boolean) });
  } catch (e) {
    return errorResponse(e);
  }
}
