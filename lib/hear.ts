// Listens to one short answer on the home screen, and gives back its text.
import { startLive, type Live } from "./live";
import { post } from "./post";
import { startRecording, type Recording } from "./recorder";

export type Heard = { text: string } | { problem: string };

export async function hear(
  about: string,
  patience: number | undefined,
  signal: AbortSignal,
  on: {
    open: (recording: Recording) => void; // the mic is on
    words: (soFar: string) => void; // live
    fading: (fading: boolean) => void; // about to stop by itself
    noisy: () => void; // the room is loud, so they may have to tap when they are done
    sent: () => void; // the mic is off, and the text is on its way
  },
): Promise<Heard> {
  const read = async (audio: Blob) => (await post<{ transcript: string }>(`/api/listen?${about}`, audio, signal)).transcript;
  let live: Live | null = null;
  let early: Promise<string> | null = null; // sent during the pause, in case that was all of it

  const audio = await new Promise<Blob | string>((done, fail) => {
    startRecording(
      (result) => done(result.kind === "audio" ? result.audio : result.kind === "silent" ? "silent" : result.noisy ? "noisy" : "not_started"),
      (fading, soFar) => {
        on.fading(fading);
        early = fading ? soFar().then((a) => (a ? read(a) : "")) : null;
        early?.catch(() => {}); // the whole recording is sent instead
      },
      patience,
      (ctx, source) => (live = startLive(about, ctx, source, on.words)),
      on.noisy,
    ).then((recording) => {
      const stop = () => {
        recording.cancel();
        live?.cancel();
        done("cancelled");
      };
      if (signal.aborted) return stop();
      signal.addEventListener("abort", stop, { once: true });
      on.open(recording);
    }, fail);
  });

  if (typeof audio === "string") {
    (live as Live | null)?.cancel();
    return { problem: audio };
  }
  on.sent();
  const backup = (live as Live | null)?.finish();
  let text = await (early as Promise<string> | null)?.catch(() => "");
  try {
    text ||= await read(audio);
  } catch (e) {
    text = (await backup) || "";
    if (!text) return { problem: (e as Error).message };
  }
  text ||= (await backup) || "";
  return text ? { text } : { problem: "silent" };
}
