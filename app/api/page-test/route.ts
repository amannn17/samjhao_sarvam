// EXPERIMENT, only used by /page-test: a photo of a textbook page becomes a lesson.
// The page calls this once for each step, so that no single request has to wait for all of it.
import { errorResponse, fromOurPage } from "@/lib/http";
import type { Written } from "@/lib/languages";
import { arrange, type Part } from "@/lib/layouts";
import { lessonFrom, type NoLesson, type PageLesson } from "@/lib/pageLesson";
import type { PageProblem } from "@/lib/pageProblem";
import { pageText } from "@/lib/pageTools";
import { type Ask, chat, CHECKING_MODEL, MARKING_MODEL, pageBlocks, pageStatus, sendPage } from "@/lib/sarvam";

export const maxDuration = 60;

const MAX_PHOTO = 4_000_000; // Vercel takes 4.5 MB at most
const LOOK_EVERY_MS = 700;
const LOOK_FOR_MS = 20_000;
const WRITE_FOR_MS = 54_000;

export type Sent = { job: string };
export type Read = { state: "reading" | "failed" } | { state: "done"; text: string; tags: string[] };
export type Written105B = { made: PageLesson; drawing: Part[][] } | { solve: PageProblem } | { none: NoLesson };

const written = (x: string | null): Written => (x === "en-IN" ? "en-IN" : "hi-IN");

/** ?step=send with the photo, ?step=read until it is done, then ?step=write. */
export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const params = new URL(req.url).searchParams;
  const step = params.get("step");
  const bad = (error: string) => Response.json({ error }, { status: 400 });

  try {
    if (step === "send") {
      const photo = await req.arrayBuffer();
      const start = new Uint8Array(photo.slice(0, 3));
      if (photo.byteLength > MAX_PHOTO || start[0] !== 0xff || start[1] !== 0xd8 || start[2] !== 0xff) return bad("not_a_photo");
      const job = await sendPage(new Blob([photo], { type: "image/jpeg" }), written(params.get("book")));
      return Response.json({ job } satisfies Sent);
    }

    // The words are fetched from Sarvam by the job's id, so this can't be used to spend credits on any text
    const job = params.get("job") ?? "";
    if (!/^[\w-]{8,80}$/.test(job)) return bad("bad_request");
    if (step === "read") {
      const until = Date.now() + LOOK_FOR_MS;
      for (;;) {
        const state = await pageStatus(job);
        if (state === "failed" || (state === "reading" && Date.now() > until)) return Response.json({ state } satisfies Read);
        if (state === "done") break;
        await new Promise((next) => setTimeout(next, LOOK_EVERY_MS));
      }
      const blocks = await pageBlocks(job);
      const tags = [...new Set(blocks.map((b) => b.layout_tag ?? "none"))];
      return Response.json({ state: "done", text: pageText(blocks), tags } satisfies Read);
    }
    if (step === "write") {
      const until = Date.now() + WRITE_FOR_MS;
      const page = pageText(await pageBlocks(job));
      const by = (model: string): Ask => (messages, options) => chat(model, messages, options);
      const made = await lessonFrom(page, written(params.get("lang")), by(MARKING_MODEL), by(CHECKING_MODEL), until);
      const result = "problem" in made ? { none: made } : "steps" in made ? { solve: made } : { made, drawing: arrange(made.lesson) };
      return Response.json(result satisfies Written105B);
    }
    return bad("bad_request");
  } catch (e) {
    return errorResponse(e);
  }
}
