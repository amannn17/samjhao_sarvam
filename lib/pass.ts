// A lesson made from a photo isn't stored anywhere. The student's browser keeps it for the chat and
// sends it back with each answer, locked, so that nobody can read the answers in it or send a
// lesson that we didn't make.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import type { Lesson } from "../lessons/types.ts";

const VALID_MS = 12 * 60 * 60 * 1000;
const MAX_LENGTH = 60_000;

/** Made from the Sarvam key, so there is nothing more to set up. */
const lock = () => createHash("sha256").update(`samjhao lesson ${process.env.SARVAM_API_KEY?.trim() ?? ""}`).digest();

export function seal(lesson: Lesson, now = Date.now()): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", lock(), iv);
  const body = Buffer.concat([cipher.update(gzipSync(JSON.stringify({ lesson, until: now + VALID_MS }))), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** Null if it isn't ours, was changed, or is too old. */
export function unseal(pass: unknown, now = Date.now()): Lesson | null {
  if (typeof pass !== "string" || pass.length > MAX_LENGTH) return null;
  try {
    const all = Buffer.from(pass, "base64url");
    const open = createDecipheriv("aes-256-gcm", lock(), all.subarray(0, 12), { authTagLength: 16 });
    open.setAuthTag(all.subarray(12, 28));
    const { lesson, until } = JSON.parse(gunzipSync(Buffer.concat([open.update(all.subarray(28)), open.final()])).toString());
    return now < until ? lesson : null;
  } catch {
    return null;
  }
}
