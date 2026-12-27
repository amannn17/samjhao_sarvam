// The only file that talks to Sarvam. It runs on the server, so the API key
// never reaches the browser.
import WebSocket from "ws";
import { VOICES } from "./chiku.ts";
import { isWritten, type Language, type Written } from "./languages.ts";
import type { Translate } from "./translate.ts";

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

/** Leave out the body to only ask for something. */
async function request(path: string, body: FormData | object | null, timeoutMs: number, keep = false): Promise<Response> {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) throw new SarvamError("no_key", "SARVAM_API_KEY is not set");

  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method: body ? "POST" : "GET",
      headers: {
        "api-subscription-key": key,
        ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
      },
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
      cache: keep ? "force-cache" : "no-store", // "keep" saves the answer on Vercel, for every server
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

const call = async (path: string, body: FormData | object | null, timeoutMs: number) => (await request(path, body, timeoutMs)).json();

/**
 * How Saaras writes what it hears. "translit" puts Hindi in English letters, like the rest of
 * the app. Other languages keep their own script, with English words in English letters.
 */
const writing = (language: Language) => (isWritten(language) ? "translit" : "codemix");

/** Saaras: speech to text. */
export async function transcribe(audio: Blob, language: Language, listenFor: string[]): Promise<string> {
  const form = new FormData();
  form.append("file", audio, audio.type.includes("wav") ? "speech.wav" : "speech");
  form.append("model", "saaras:v4");
  form.append("mode", writing(language));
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
    mode: writing(language),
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
// An open model from Sarvam's Token Factory. It reads the lessons that 105B makes from a textbook
// page, because a model rarely sees its own mistakes. https://docs.sarvam.ai/api/token-factory/models/gemma-4-31b
export const CHECKING_MODEL = "gemma4";

// "job" is only needed for requests that aren't part of the chat, so that a refused format there
// doesn't change how the chat asks.
export type AskOptions = { schema: object; temperature: number; job?: string; maxTokens?: number; timeoutMs?: number };
export type Ask = (messages: Message[], options: AskOptions) => Promise<string>;

// How far down the list below each model had to go, so a refused way isn't tried again.
const settled = new Map<string, number>();

/** Reasoning is off so that he answers quickly. */
export async function chat(model: string, messages: Message[], { schema, temperature, job, maxTokens = 1024, timeoutMs = 12_000 }: AskOptions): Promise<string> {
  const way = job ? `${model} ${job}` : model;
  const send = async (name: string, withSchema: boolean) => {
    const data = await call(
      "/v2/chat/completions",
      {
        model: name,
        messages,
        ...(name !== CHECKING_MODEL && { reasoning_effort: null }), // that one doesn't reason unless it is asked to
        temperature,
        max_tokens: maxTokens,
        ...(withSchema && { response_format: { type: "json_schema", json_schema: { name: "reply", schema } } }),
      },
      timeoutMs,
    );
    return data?.choices?.[0]?.message?.content ?? "";
  };
  // If this model or format isn't available, try a plainer way. The prompts ask
  // for JSON too, and every answer is checked.
  const ways = [() => send(model, true), () => send(model, false)];
  if (model !== CHECKING_MODEL) ways.push(() => send(MARKING_MODEL, false)); // 105B can't be its own second reader
  for (let i = settled.get(way) ?? 0; ; i++) {
    try {
      const answer = await ways[i]();
      settled.set(way, i);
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

/**
 * Mayura: translates Chiku's English lines. The same request is only paid for once, because
 * Vercel keeps the answer. https://docs.sarvam.ai/api-reference/text/translate-text
 */
export const translate: Translate = async (input, language, mode, until = Infinity) => {
  const body = { input, source_language_code: "en-IN", target_language_code: language, model: "mayura:v1", mode, speaker_gender: "Male" };
  const data = await inTurn(async () => (await request("/translate", body, 25_000, true)).json(), until);
  if (typeof data?.translated_text !== "string") throw new SarvamError("failed", "/translate: no text");
  return data.translated_text;
};

// A new language needs about ten translations, and Sarvam turns some away if they all come at
// once. So only two go at a time, and one that is turned away waits a little and tries again.
const AT_ONCE = 2;
const WAITS_MS = [1000, 2000, 3000, 5000];
let going = 0;
const queue: (() => void)[] = [];

/** "until": after that, nobody is waiting for the answer any more. */
async function inTurn<T>(send: () => Promise<T>, until: number): Promise<T> {
  if (going >= AT_ONCE) await new Promise<void>((next) => queue.push(next));
  else going++;
  try {
    for (let i = 0; ; i++) {
      if (Date.now() > until) throw new SarvamError("busy", "/translate: no time left");
      try {
        return await send();
      } catch (e) {
        const passing = e instanceof SarvamError && (e.status === 429 || e.status >= 500);
        if (!passing || i === WAITS_MS.length) throw e;
        await new Promise((done) => setTimeout(done, WAITS_MS[i]));
      }
    }
  } finally {
    const next = queue.shift();
    if (next) next(); // it takes this place
    else going--;
  }
}

// Languages that don't take the chosen voice, so that it isn't tried again for every line.
const usualVoice = new Set<Language>();
const voiceOf = (language: Language) => (usualVoice.has(language) ? {} : VOICES[language]);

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
    data = await call("/text-to-speech", { ...base, ...voiceOf(language) }, 12_000);
  } catch (e) {
    // A mistyped or retired voice should not leave Chiku silent.
    if (!(e instanceof SarvamError) || ![400, 422].includes(e.status)) throw e;
    console.error("Chosen voice was refused, using Sarvam's default voice.", e.message);
    data = await call("/text-to-speech", base, 12_000);
    usualVoice.add(language);
  }
  return typeof data?.audios?.[0] === "string" ? data.audios[0] : null;
}

/**
 * Bulbul, streamed: the voice arrives in pieces while the rest is still being made.
 * https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/streaming-api/http-stream
 */
export async function* speakLive(text: string, language: Language): AsyncGenerator<Uint8Array> {
  const res = await request("/text-to-speech/stream", { ...voiceRequest(text, language), ...voiceOf(language) }, 15_000);
  if (!res.body) throw new SarvamError("failed", "/text-to-speech/stream: no sound");
  yield* res.body as unknown as AsyncIterable<Uint8Array>;
}

// Document AI reads a photo of a page. It is a job: send the photo, ask until it is done, then get
// the words. https://docs.sarvam.ai/doc-ai/parse/overview
const JOBS = "/doc-ai/v1/job";

/** Document AI, step 1: send the photo. "book" is the language it is printed in. Returns the job's id. */
export async function sendPage(photo: Blob, book: Written): Promise<string> {
  const form = new FormData();
  form.append("file", photo, "page.jpg");
  form.append("language", book);
  form.append("content_type", "printed");
  form.append("output_format", "md");
  const data = await call(`${JOBS}/parse`, form, 30_000);
  if (typeof data?.job_id !== "string") throw new SarvamError("failed", `${JOBS}/parse: no job`);
  return data.job_id;
}

/** Document AI, step 2: is it done? */
export async function pageStatus(job: string): Promise<"reading" | "done" | "failed"> {
  const { status } = await call(`${JOBS}/${encodeURIComponent(job)}/status`, null, 10_000);
  if (status === "completed" || status === "partially_completed") return "done";
  return status === "failed" || status === "rejected" ? "failed" : "reading";
}

export type PageBlock = { text?: string; layout_tag?: string; reading_order?: number };

/** Document AI, step 3: the blocks of text on the page. */
export async function pageBlocks(job: string): Promise<PageBlock[]> {
  const data = await call(`${JOBS}/${encodeURIComponent(job)}/results`, null, 15_000);
  const pages: { blocks?: PageBlock[] }[] = (data?.documents ?? []).flatMap((d: { pages?: object[] }) => d.pages ?? []);
  return pages.flatMap((p) => [...(p.blocks ?? [])].sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0)));
}
