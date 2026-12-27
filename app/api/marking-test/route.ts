import { lessons } from "@/lessons";
import { samples, type Sample } from "@/lessons/samples";
import { fromOurPage } from "@/lib/http";
import { askMarker, askPrism, SURE_NO, SURE_YES } from "@/lib/marking";
import { newMemory } from "@/lib/memory";
import { chat, decide, MARKING_MODEL } from "@/lib/sarvam";

export const maxDuration = 60;

/** What each model says about one sample. Null if it couldn't be asked. "refused": 105B said yes, but our check on its quote didn't pass. */
export type Result = { prism: number | null; marker: boolean | null; refused?: string };
export type Results = { results: Result[]; sureYes: number; sureNo: number };

async function run({ lesson: name, fact, said }: Sample): Promise<Result> {
  const lesson = lessons["hi-IN"][name];
  const memory = newMemory(lesson);
  memory.now = fact;
  memory.turns.push({ who: "student", text: said });
  const [prism, marker] = await Promise.allSettled([
    askPrism(memory, lesson, decide),
    askMarker(memory, lesson, (messages, options) => chat(MARKING_MODEL, messages, options)),
  ]);
  for (const r of [prism, marker]) if (r.status === "rejected") console.error("Marking test:", String(r.reason));
  return {
    prism: prism.status === "fulfilled" ? (prism.value?.yes[fact] ?? null) : null,
    marker: marker.status === "fulfilled" ? fact in marker.value.explained : null,
    refused: marker.status === "fulfilled" ? marker.value.refused[fact] : undefined,
  };
}

/** Runs our own samples only, so nobody can use this to spend credits on other text. */
export async function POST(req: Request) {
  if (!fromOurPage(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  // A few at a time, so that Sarvam doesn't turn us away
  const results: Result[] = [];
  for (let i = 0; i < samples.length; i += 4) results.push(...(await Promise.all(samples.slice(i, i + 4).map(run))));
  return Response.json({ results, sureYes: SURE_YES, sureNo: SURE_NO } satisfies Results);
}
