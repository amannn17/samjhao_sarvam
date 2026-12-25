// The only file that talks to Sarvam. It runs on the server, so the API key
// never reaches the browser.
import { VOICE } from "./chiku.ts";

const BASE = "https://api.sarvam.ai";

export type ErrorCode = "no_key" | "bad_key" | "busy" | "failed";

export class SarvamError extends Error {
  code: ErrorCode;
  status: number;
  constructor(code: ErrorCode, message: string, status = 0) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function call(path: string, body: FormData | object, timeoutMs: number) {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) throw new SarvamError("no_key", "SARVAM_API_KEY is not set");

  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method: "POST",
      headers: {
        "api-subscription-key": key,
        ...(isForm ? {} : { "Content-Type": "application/json" }),
      },
      body: isForm ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
  } catch (e) {
    throw new SarvamError("failed", `${path}: ${e instanceof Error ? e.message : "network error"}`);
  }

  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    const code: ErrorCode =
      res.status === 401 || res.status === 403
        ? "bad_key"
        : [402, 429, 503].includes(res.status)
          ? "busy"
          : "failed";
    throw new SarvamError(code, `${path} ${res.status}: ${detail}`, res.status);
  }
  return res.json();
}

/** Saaras: speech to text. "translit" writes Hindi in English letters, like the rest of the app. */
export async function transcribe(audio: Blob, language: string): Promise<string> {
  const form = new FormData();
  form.append("file", audio, audio.type.includes("wav") ? "speech.wav" : "speech");
  form.append("model", "saaras:v4");
  form.append("mode", "translit");
  form.append("language_code", language);
  const data = await call("/speech-to-text", form, 20_000);
  return typeof data?.transcript === "string" ? data.transcript.trim() : "";
}

export type Message = { role: "system" | "user" | "assistant"; content: string };

/** Sarvam-105B: writes Chiku's question. Reasoning is off so that he answers quickly. */
export async function chat(messages: Message[]): Promise<string> {
  const data = await call(
    "/v2/chat/completions",
    {
      model: "sarvam-105b",
      messages,
      reasoning_effort: null,
      temperature: 0.6,
      max_tokens: 1024,
    },
    12_000,
  );
  return data?.choices?.[0]?.message?.content ?? "";
}

/** Bulbul: text to speech. Returns base64 MP3, which stays small on slow connections. */
export async function speak(text: string, language: string): Promise<string | null> {
  const base = {
    text,
    language_code: language,
    model: "bulbul:v4-flash",
    output_audio_codec: "mp3",
  };
  let data;
  try {
    data = await call("/text-to-speech", { ...base, ...VOICE }, 12_000);
  } catch (e) {
    // A mistyped or retired voice should not leave Chiku silent.
    if (!(e instanceof SarvamError) || ![400, 422].includes(e.status)) throw e;
    console.error("Chosen voice was refused, using Sarvam's default voice.", e.message);
    data = await call("/text-to-speech", base, 12_000);
  }
  return typeof data?.audios?.[0] === "string" ? data.audios[0] : null;
}
