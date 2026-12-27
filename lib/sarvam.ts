// The only file that talks to Sarvam. It runs on the server, so the API key
// never reaches the browser.
import WebSocket from "ws";
import { VOICES } from "./chiku.ts";
import type { Language } from "./languages.ts";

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

async function request(path: string, body: FormData | object, timeoutMs: number): Promise<Response> {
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
  return res;
}

const call = async (path: string, body: FormData | object, timeoutMs: number) => (await request(path, body, timeoutMs)).json();

/** Saaras: speech to text. "translit" writes Hindi in English letters, like the rest of the app. */
export async function transcribe(audio: Blob, language: Language, listenFor: string[]): Promise<string> {
  const form = new FormData();
  form.append("file", audio, audio.type.includes("wav") ? "speech.wav" : "speech");
  form.append("model", "saaras:v4");
  form.append("mode", "translit");
  form.append("language_code", language);
  form.append("keyterms", JSON.stringify(listenFor));
  const data = await call("/speech-to-text", form, 20_000);
  return typeof data?.transcript === "string" ? data.transcript.trim() : "";
}

/**
 * Saaras, live: words come back while the student is still speaking, in Hindi
 * script. The finished text comes in English letters, like the rest of the app.
 * https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming
 */
export function openLiveListening(language: Language, listenFor: string[]): WebSocket {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) throw new SarvamError("no_key", "SARVAM_API_KEY is not set");
  const settings = new URLSearchParams({
    model: "saaras:v4",
    language_code: language,
    mode: "translit",
    stream_type: "balanced", // "fast" is quicker but gets more words wrong
    keyterms: JSON.stringify(listenFor),
    endpointing: "manual",
    encoding: "linear16",
    sample_rate: "16000",
  });
  return new WebSocket(`${BASE.replace("https", "wss")}/speech-to-text-realtime/ws?${settings}`, {
    headers: { "Api-Subscription-Key": key },
    handshakeTimeout: 8_000,
  });
}

export type Message = { role: "system" | "user" | "assistant"; content: string };

// Both are Sarvam-105B. The second is tuned for live talk, so Chiku sounds less
// like a textbook. https://docs.sarvam.ai/api/token-factory/models/sarvam-105b
export const MARKING_MODEL = "sarvam-105b";
export const CHIKU_MODEL = "sarvam-105b-conversations";

export type AskOptions = { schema: object; temperature: number };
export type Ask = (messages: Message[], options: AskOptions) => Promise<string>;

// How far down the list below each model had to go, so a refused way isn't tried again.
const settled = new Map<string, number>();

/** Reasoning is off so that he answers quickly. */
export async function chat(model: string, messages: Message[], { schema, temperature }: AskOptions): Promise<string> {
  const send = async (name: string, withSchema: boolean) => {
    const data = await call(
      "/v2/chat/completions",
      {
        model: name,
        messages,
        reasoning_effort: null,
        temperature,
        max_tokens: 1024,
        ...(withSchema && { response_format: { type: "json_schema", json_schema: { name: "reply", schema } } }),
      },
      12_000,
    );
    return data?.choices?.[0]?.message?.content ?? "";
  };
  // If this model or format isn't available, try a plainer way. The prompts ask
  // for JSON too, and every answer is checked.
  const ways = [() => send(model, true), () => send(model, false), () => send(MARKING_MODEL, false)];
  for (let i = settled.get(model) ?? 0; ; i++) {
    try {
      const answer = await ways[i]();
      settled.set(model, i);
      return answer;
    } catch (e) {
      const refused = e instanceof SarvamError && [400, 404, 422].includes(e.status);
      if (!refused || i === ways.length - 1) throw e;
      console.error(`${model} was refused, trying a plainer request.`, e.message);
    }
  }
}

/** One question for Prism. "noul" is Sarvam's name for yes or no. */
export type Question =
  | { type: "noul"; instructions: string; criteria?: { true: string; false: string } }
  | { type: "choice"; instructions: string; criteria: Record<string, string> };
type Answer = { noul?: number; choice?: string; probabilities?: Record<string, number> };
export type Decide = (state: object, questions: Record<string, Question>) => Promise<Record<string, Answer>>;

// The languages Prism decides in. In any other, 105B decides alone.
export const PRISM_LANGUAGES: Language[] = ["hi-IN", "en-IN"];

/**
 * Prism: yes or no, with how likely each is. It writes no text. All questions go
 * in one request. https://docs.sarvam.ai/api/token-factory/decisions-api
 */
export const decide: Decide = async (state, questions) => {
  const data = await call("/v2/systemone", { model: "sarvam-prism", state, questions }, 3_000); // then 105B decides
  return data?.answers ?? {};
};

const voiceRequest = (text: string, language: Language) => ({
  text,
  language_code: language,
  model: "bulbul:v4-flash",
  output_audio_codec: "mp3", // stays small on slow connections
});

/** Bulbul: text to speech. Returns base64 MP3. */
export async function speak(text: string, language: Language): Promise<string | null> {
  const base = voiceRequest(text, language);
  let data;
  try {
    data = await call("/text-to-speech", { ...base, ...VOICES[language] }, 12_000);
  } catch (e) {
    // A mistyped or retired voice should not leave Chiku silent.
    if (!(e instanceof SarvamError) || ![400, 422].includes(e.status)) throw e;
    console.error("Chosen voice was refused, using Sarvam's default voice.", e.message);
    data = await call("/text-to-speech", base, 12_000);
  }
  return typeof data?.audios?.[0] === "string" ? data.audios[0] : null;
}

/**
 * Bulbul, streamed: the voice arrives in pieces while the rest is still being made.
 * https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/streaming-api/http-stream
 */
export async function* speakLive(text: string, language: Language): AsyncGenerator<Uint8Array> {
  const res = await request("/text-to-speech/stream", { ...voiceRequest(text, language), ...VOICES[language] }, 15_000);
  if (!res.body) throw new SarvamError("failed", "/text-to-speech/stream: no sound");
  yield* res.body as unknown as AsyncIterable<Uint8Array>;
}
