// Sends the student's answer and reads Chiku's reply as it is made: first that
// an idea has become clear, then his line, then his voice in small pieces.
import type { Part } from "./layouts";
import type { Memory } from "./memory";
import type { Kind } from "./turn";
import { Sound } from "./sound";

export type Understood = Pick<Memory, "marks" | "page">;
/** Each step has its own voice. "part" is the piece of the drawing that goes with it. */
export type Explanation = {
  whole: boolean; // draw it all, step by step. Otherwise go back to one part of it.
  steps: { text: string; part: number | null }[];
  drawing: Part[][];
};
export type Term = { text: string; fact: string }; // what he says about the word, and the fact it belongs to
export type Reply = {
  text: string;
  kind: Kind;
  hint: boolean;
  terms: Term[]; // the words for what they just explained. Said first
  explain: Explanation | null; // then this is said and drawn, before his line
  memory: Memory;
};
/** One line of the response. The server sends these in this order. */
export type ReplyEvent =
  | { understood: Understood }
  | { reply: Reply }
  | { voice: number | "line"; part: string | null } // a number: the terms, then the steps. null: that voice is complete
  | { error: string };

export type Spoken = { reply: Reply; line: Sound; terms: Sound[]; steps: Sound[] };

export async function askChiku(about: string, body: object, signal: AbortSignal, onUnderstood: (now: Understood) => void): Promise<Spoken> {
  const line = new Sound();
  const first: Sound[] = [];
  const voiceOf = (which: number | "line") => (which === "line" ? line : (first[which] ??= new Sound()));
  const timed = AbortSignal.any ? AbortSignal.any([signal, AbortSignal.timeout(60_000)]) : signal;

  let res: Response;
  try {
    res = await fetch(`/api/reply?${about}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: timed,
    });
  } catch {
    throw new Error(navigator.onLine ? "failed" : "offline");
  }
  if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? (res.status === 429 ? "limit" : "failed"));
  const reader = res.body.getReader();

  // Resolves with his line. The voice keeps arriving in the background.
  return new Promise((resolve, reject) => {
    const read = async () => {
      const decoder = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        const lines = text.split("\n");
        text = lines.pop()!;
        for (const json of lines) {
          const event = JSON.parse(json) as ReplyEvent;
          if ("understood" in event) onUnderstood(event.understood);
          else if ("reply" in event) {
            const { terms, explain } = event.reply;
            const all = [...terms, ...(explain?.steps ?? [])].map((_, i) => voiceOf(i));
            resolve({ reply: event.reply, line, terms: all.slice(0, terms.length), steps: all.slice(terms.length) });
          }
          else if ("error" in event) throw new Error(event.error);
          else if (event.part === null) voiceOf(event.voice).end();
          else voiceOf(event.voice).add(event.part);
        }
      }
      throw new Error("failed"); // only matters if his line never came
    };
    read().catch((e: Error) => {
      for (const voice of [line, ...first]) voice.end();
      const known = /^[a-z_]+$/.test(e.message);
      reject(new Error(known ? e.message : navigator.onLine ? "failed" : "offline"));
    });
  });
}
