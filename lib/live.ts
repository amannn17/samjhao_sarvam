// Shows the student's words while they speak. The mic's sound goes to our
// server in small pieces, and the words come back. They are only for showing:
// the whole recording is sent at the end, and Chiku goes by that. If the live
// line fails, the app carries on without it.

const FINISH_MS = 2500; // how long to wait for the finished text
const MAX_WAITING = 80; // pieces kept while the line opens, about 8 seconds

let loading: Promise<void> | null = null;
let loaded = false;

/** Load the sound helper early, so the first word isn't missed. */
export function prepareLive(ctx: AudioContext) {
  loading ??= ctx.audioWorklet
    .addModule("/live-audio.js")
    .then(() => void (loaded = true))
    .catch(() => {});
}

export type Live = {
  /** The live line's own finished text, in case the recording can't be read. */
  finish: () => Promise<string | null>;
  cancel: () => void;
};

export function startLive(lesson: string, ctx: AudioContext, source: AudioNode, onWords: (words: string) => void): Live | null {
  if (!loaded) return null; // too late to catch the first words, so skip this turn
  let node: AudioWorkletNode;
  let line: WebSocket;
  try {
    node = new AudioWorkletNode(ctx, "live-audio");
    line = new WebSocket(`${location.origin.replace(/^http/, "ws")}/api/live?lesson=${lesson}`);
  } catch {
    return null;
  }

  let waiting: (ArrayBuffer | string)[] = [];
  let over = false;
  let finishing = false;
  let answer: (text: string | null) => void = () => {};
  const result = new Promise<string | null>((resolve) => (answer = resolve));

  const close = (text: string | null) => {
    if (over) return;
    over = true;
    waiting = [];
    node.disconnect();
    node.port.onmessage = null;
    line.close();
    answer(text);
  };
  const send = (piece: ArrayBuffer | string) => {
    if (over) return;
    if (line.readyState === WebSocket.OPEN) line.send(piece);
    else if (waiting.push(piece) > MAX_WAITING) close(null);
  };

  line.onopen = () => {
    waiting.forEach((piece) => line.send(piece));
    waiting = [];
  };
  line.onmessage = (e) => {
    const message = JSON.parse(e.data as string) as { words?: string; text?: string };
    if (over) return;
    if (message.words) onWords(message.words);
    // Nothing heard live? Let the full recording have a try.
    if (message.text !== undefined) close(message.text || null);
  };
  line.onclose = line.onerror = () => {
    if (!over && !finishing) onWords(""); // don't leave half a sentence frozen on screen
    close(null);
  };

  node.port.onmessage = (e) => send((e.data as ArrayBuffer | null) ?? "end");
  source.connect(node);
  node.connect(ctx.destination); // it is silent, but some browsers only run connected nodes

  return {
    finish: () => {
      finishing = true;
      node.port.postMessage("end");
      setTimeout(() => close(null), FINISH_MS);
      return result;
    },
    cancel: () => close(null),
  };
}
