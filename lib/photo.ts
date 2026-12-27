// Sends a photo of a textbook page to our server, and waits until its words have been read.
import type { Written } from "./languages";
import type { Read, Sent } from "./pageSteps";
import { post } from "./post";

const LONGEST_SIDE = 2000; // pixels: enough to read small print, and quick to send
const GIVE_UP_MS = 60_000;

/** Makes the photo smaller and turns it the right way up. This also drops where it was taken. */
async function shrink(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  const size = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * size);
  canvas.height = Math.round(picture.height * size);
  canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
  if (!blob) throw new Error("not_a_photo");
  return blob;
}

/** Throws "not_a_photo", or one of the problem names in lib/words.ts. */
export async function sendPhoto(url: string, file: File, book: Written, signal: AbortSignal): Promise<string> {
  const photo = await shrink(file).catch(() => {
    throw new Error("not_a_photo");
  });
  return (await post<Sent>(`${url}?step=send&book=${book}`, photo, signal)).job;
}

/** Throws "unreadable" or "slow", or one of the problem names. */
export async function readPhoto(url: string, job: string, signal: AbortSignal) {
  const from = performance.now();
  for (;;) {
    const now = await post<Read>(`${url}?step=read&job=${job}`, {}, signal);
    if (now.state === "done") return now;
    if (now.state === "failed") throw new Error("unreadable");
    if (performance.now() - from > GIVE_UP_MS) throw new Error("slow");
  }
}
