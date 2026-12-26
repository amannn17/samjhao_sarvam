// Sends the student's answer and reads Chiku's reply as it is made: first that
// an idea has become clear, then his line, then his voice in small pieces.
import type { Sketch } from "../lessons/types";
import type { Memory } from "./memory";
import type { Kind } from "./turn";
import { Sound } from "./sound";

export type Understood = Pick<Memory, "marks" | "page">;
export type Reply = {
  text: string;
  kind: Kind;
  hint: boolean;
  answer: { intro: string; text: string; sketch: Sketch } | null; // explained before his line
  memory: Memory;
};
/** One line of the response. The server sends these in this order. */
export type ReplyEvent =
  | { understood: Understood }
  | { reply: Reply }
  | { voice: "answer" | "line"; part: string | null } // null: that voice is complete
  | { error: string };

export type Spoken = { reply: Reply; line: Sound; answer: Sound };

export async function askChiku(body: object, signal: AbortSignal, onUnderstood: (now: Understood) => void): Promise<Spoken> {
  const voices = { line: new Sound(), answer: new Sound() };
  const timed = AbortSignal.any ? AbortSignal.any([signal, AbortSignal.timeout(60_000)]) : signal;

  let res: Response;
  try {
    res = await fetch("/api/reply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: timed,
    });
  } catch {
    throw new Error(navigator.onLine ? "failed" : "offline");
  }
  if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? "failed");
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
        for (const line of lines) {
          const event = JSON.parse(line) as ReplyEvent;
          if ("understood" in event) onUnderstood(event.understood);
          else if ("reply" in event) resolve({ reply: event.reply, ...voices });
          else if ("error" in event) throw new Error(event.error);
          else if (event.part === null) voices[event.voice].end();
          else voices[event.voice].add(event.part);
        }
      }
      throw new Error("failed"); // only matters if his line never came
    };
    read().catch((e: Error) => {
      voices.line.end();
      voices.answer.end();
      const known = /^[a-z_]+$/.test(e.message);
      reject(new Error(known ? e.message : navigator.onLine ? "failed" : "offline"));
    });
  });
}
