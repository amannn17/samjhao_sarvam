import { SarvamError } from "./sarvam.ts";

/** Only our own page may use these routes, so other sites can't spend the Sarvam credits. */
export function fromOurPage(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return false;
  }
}

export function errorResponse(e: unknown): Response {
  const code = e instanceof SarvamError ? e.code : "failed";
  // Logs the technical reason only, never what the student said.
  console.error("Samjhao error:", code, e instanceof Error ? e.message : "");
  return Response.json({ error: code }, { status: 502 });
}
