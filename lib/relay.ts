// Passes sound from the student to Sarvam, and words back. It sits on our
// server so that the API key never reaches the browser.

type Socket = {
  readyState: number;
  send: (data: string | Buffer) => void;
  close: () => void;
  on: (event: "open" | "message" | "close" | "error", listener: (...args: any[]) => void) => unknown;
};

const OPEN = 1;
const MAX_BYTES = 1_000_000; // 25 seconds is about 800 KB
const MAX_MS = 45_000;

export function relay(student: Socket, sarvam: Socket) {
  const heard = new Map<number, string>(); // the text of each part of the answer, in order
  const text = () =>
    [...heard]
      .sort(([a], [b]) => a - b)
      .map(([, t]) => t.trim())
      .filter(Boolean)
      .join(" ");

  let waiting: (string | Buffer)[] = [];
  let bytes = 0;
  let over = false;
  let ended = false;

  const stop = () => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    student.close();
    sarvam.close();
  };
  const timer = setTimeout(stop, MAX_MS);
  const toSarvam = (data: string | Buffer) => {
    if (sarvam.readyState === OPEN) sarvam.send(data);
    else waiting.push(data);
  };
  const toStudent = (message: { words: string } | { text: string }) => {
    if (student.readyState === OPEN) student.send(JSON.stringify(message));
  };

  // The app decides when the student starts and stops, not Sarvam.
  toSarvam(JSON.stringify({ event: "speech_start" }));

  student.on("message", (data: Buffer, isBinary: boolean) => {
    if (over || ended) return;
    if (isBinary) {
      bytes += data.length;
      if (bytes > MAX_BYTES) stop();
      else toSarvam(data);
    } else if (data.toString() === "end") {
      ended = true;
      toSarvam(JSON.stringify({ event: "speech_end" }));
      toSarvam(JSON.stringify({ event: "end" }));
    }
  });
  student.on("close", stop);
  student.on("error", stop);

  sarvam.on("open", () => {
    waiting.forEach((data) => sarvam.send(data));
    waiting = [];
  });
  sarvam.on("message", (data: Buffer) => {
    let e;
    try {
      e = JSON.parse(data.toString());
    } catch {
      return;
    }
    if (e.event === "transcript.partial" && typeof e.text === "string") {
      heard.set(e.utterance_idx ?? 0, e.text);
      toStudent({ words: text() });
    } else if (e.event === "transcript.final" && typeof e.text === "string") {
      heard.set(e.utterance_idx ?? 0, e.text);
    } else if (e.event === "session.end") {
      // Only a session that we ended has the whole answer.
      if (ended) toStudent({ text: text() });
      stop();
    } else if (e.event === "error") {
      console.error("Live words:", e.code, e.message);
      if (e.is_fatal) stop();
    }
  });
  sarvam.on("close", stop);
  sarvam.on("error", (e: Error) => {
    console.error("Live words:", e.message);
    stop();
  });
}
