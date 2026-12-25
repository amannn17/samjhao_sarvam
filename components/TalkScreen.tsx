"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Chiku, type Mouth, type Pose } from "./Chiku";
import { MicButton } from "./MicButton";
import { Notebook } from "./Notebook";
import { Player } from "@/lib/player";
import { MAX_SECONDS, startRecording, type Recording } from "@/lib/recorder";

type Phase = "start" | "greeting" | "ready" | "opening-mic" | "listening" | "thinking" | "speaking" | "stopped";
type Reply = { text: string; kind: "question" | "opening" | "dontKnow" | "safety"; audio: string | null };

const HELLO = "Hi! Main Chiku.";
const START_HINT = "Mujhe FD samajhna hai. Sikhaoge?";
const HINT = "Apne words mein bolo. Hindi, English, sab chalega.";
const NEXT_HINT = "Ab tum batao. Apne words mein.";

const MESSAGES: Record<string, string> = {
  not_started: "Aaram se socho. Ready ho toh tap karo.",
  silent: "Kuch sunai nahi diya. Mic ke paas aake phir se bolo?",
  mic_blocked: "Mic band hai. Browser ki settings mein mic allow karo, phir tap karo.",
  mic_missing: "Koi mic nahi mila. Sound settings mein mic check karo, phir tap karo.",
  mic_busy: "Mic khul nahi raha. Doosre app ya call band karke phir tap karo.",
  mic_unsupported: "Is browser mein mic nahi chalta. Link ko Chrome ya Safari mein kholo.",
  offline: "Internet chala gaya. Wapas aaye toh phir se bhejo.",
  busy: "Chiku abhi thoda busy hai. Ek minute baad phir se bhejo.",
  no_key: "Setup baaki hai: SARVAM_API_KEY jodo, phir redeploy karo.",
  bad_key: "Sarvam key kaam nahi kar rahi. SARVAM_API_KEY check karo.",
  failed: "Kuch atak gaya. Tumhari baat yaad hai, phir se bhejo.",
  no_voice: "Awaaz nahi aayi, par Chiku ka sawaal upar likha hai.",
  sound_blocked: "Awaaz nahi chali. “Phir se suno” dabao.",
};

// The browser's name for each mic problem, matched to advice that fixes it.
const MIC_ERRORS: Record<string, string> = {
  NotAllowedError: "mic_blocked",
  SecurityError: "mic_blocked",
  NotFoundError: "mic_missing",
  OverconstrainedError: "mic_missing",
  NotSupportedError: "mic_unsupported",
};

/** A tiny buzz on phones that support it. */
const buzz = () => navigator.vibrate?.(15);

async function post<T>(url: string, body: Blob | object, signal: AbortSignal): Promise<T> {
  const isBlob = body instanceof Blob;
  const timed = new AbortController();
  const cancel = () => timed.abort();
  const timer = setTimeout(cancel, 60_000);
  signal.addEventListener("abort", cancel, { once: true });
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": isBlob ? body.type || "application/octet-stream" : "application/json" },
      body: isBlob ? body : JSON.stringify(body),
      signal: timed.signal,
    });
  } catch {
    throw new Error(navigator.onLine ? "failed" : "offline");
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? "failed");
  return data as T;
}

export function TalkScreen({ title, opening }: { title: string; opening: string }) {
  const [phase, setPhase] = useState<Phase>("start");
  const [bubble, setBubble] = useState(HELLO);
  const [caption, setCaption] = useState(START_HINT);
  const [mouth, setMouth] = useState<Mouth>("closed");
  const [grin, setGrin] = useState(false);
  const [fading, setFading] = useState(false); // the mic is about to stop by itself
  const [retry, setRetry] = useState<(() => void) | null>(null);
  const [lastVoice, setLastVoice] = useState<string | null>(null); // for "Phir se suno"

  const asked = useRef(opening); // Chiku's latest question
  const recording = useRef<Recording | null>(null);
  const player = useRef<Player | null>(null);
  const run = useRef(new AbortController()); // cancelled when the student starts over
  const bars = useRef<HTMLSpanElement | null>(null);

  const unlockSound = () => (player.current ??= new Player()).unlock();

  const fail = useCallback((code: string, again?: () => void) => {
    setPhase("ready");
    setBubble(asked.current);
    setCaption(MESSAGES[code] ?? MESSAGES.failed);
    setRetry(again ? () => again : null);
  }, []);

  const getReply = useCallback(
    async (input: { transcript: string } | { dontKnow: true }) => {
      const { signal } = run.current;
      setRetry(null);
      setPhase("thinking");
      setBubble("Hmm… ruko, sochne do.");
      setCaption("transcript" in input ? `“${input.transcript}”` : "“Pata nahi”");
      try {
        const reply = await post<Reply>("/api/reply", { ...input, asked: asked.current }, signal);
        if (signal.aborted) return;
        asked.current = reply.text;
        setLastVoice(reply.kind === "safety" ? null : reply.audio);
        setBubble(reply.text);
        setGrin(reply.kind === "dontKnow");
        setPhase("speaking");
        const heard = reply.audio ? await player.current!.play(reply.audio, setMouth) : false;
        if (signal.aborted) return;
        setGrin(false);
        if (reply.kind === "safety") {
          setPhase("stopped");
          setCaption("");
        } else {
          setPhase("ready");
          setCaption(heard ? NEXT_HINT : reply.audio ? MESSAGES.sound_blocked : MESSAGES.no_voice);
        }
      } catch (e) {
        if (!signal.aborted) fail((e as Error).message, () => getReply(input));
      }
    },
    [fail],
  );

  const sendAudio = useCallback(
    async (audio: Blob) => {
      const { signal } = run.current;
      setRetry(null);
      setPhase("thinking");
      setBubble("Hmm… ruko, sochne do.");
      setCaption("");
      try {
        const { transcript } = await post<{ transcript: string }>("/api/listen", audio, signal);
        if (signal.aborted) return;
        if (transcript) await getReply({ transcript });
        else fail("silent");
      } catch (e) {
        if (!signal.aborted) fail((e as Error).message, () => sendAudio(audio));
      }
    },
    [fail, getReply],
  );

  // Browsers only allow sound after a tap, so "Shuru karo" lets Chiku speak first.
  async function begin() {
    unlockSound();
    buzz();
    const { signal } = run.current;
    setPhase("greeting");
    setCaption("");
    let note = MESSAGES.no_voice;
    try {
      const reply = await post<Reply>("/api/reply", { opening: true }, signal);
      if (signal.aborted) return;
      setBubble(reply.text);
      setLastVoice(reply.audio);
      if (reply.audio) {
        setPhase("speaking");
        note = (await player.current!.play(reply.audio, setMouth)) ? HINT : MESSAGES.sound_blocked;
      }
    } catch (e) {
      const code = (e as Error).message;
      if (code === "no_key" || code === "bad_key") note = MESSAGES[code];
    }
    if (signal.aborted) return;
    // Even without his voice, the question shows and the student can carry on.
    setBubble(opening);
    setPhase("ready");
    setCaption(note);
  }

  async function tapMic() {
    unlockSound();
    buzz();
    if (phase === "listening") {
      recording.current?.stop();
      return;
    }
    const { signal } = run.current;
    setRetry(null);
    setPhase("opening-mic");
    try {
      const rec = await startRecording((result) => {
        recording.current = null;
        if (signal.aborted) return;
        if (result.kind === "audio") sendAudio(result.audio);
        else fail(result.kind === "silent" ? "silent" : "not_started");
      }, setFading);
      if (signal.aborted) {
        rec.cancel();
        return;
      }
      recording.current = rec;
      setPhase("listening");
      setCaption("Sun raha hoon. Aaram se bolo.");
    } catch (e) {
      if (signal.aborted) return;
      console.warn("Mic problem:", (e as Error).name);
      fail(MIC_ERRORS[(e as Error).name] ?? "mic_busy");
    }
  }

  async function sayAgain(voice: string) {
    const { signal } = run.current;
    setPhase("speaking");
    const heard = await player.current!.play(voice, setMouth);
    if (signal.aborted) return;
    setPhase("ready");
    setCaption(heard ? NEXT_HINT : MESSAGES.sound_blocked);
  }

  function startOver() {
    run.current.abort();
    run.current = new AbortController();
    recording.current?.cancel();
    recording.current = null;
    player.current?.stop();
    asked.current = opening;
    setPhase("start");
    setBubble(HELLO);
    setCaption(START_HINT);
    setGrin(false);
    setMouth("closed");
    setRetry(null);
    setLastVoice(null);
  }

  // Move the bars with the student's voice, and warn before time runs out.
  useEffect(() => {
    if (phase !== "listening") return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const meter = setInterval(() => {
      if (still || !bars.current || !recording.current) return;
      bars.current.style.transform = `scaleY(${0.35 + 0.65 * recording.current.level()})`;
    }, 80);
    const warning = setTimeout(() => setCaption("Bas 5 second aur."), (MAX_SECONDS - 5) * 1000);
    return () => {
      clearInterval(meter);
      clearTimeout(warning);
      setFading(false);
    };
  }, [phase]);

  // Let go of the mic and stop the voice if the page is closed.
  useEffect(() => {
    const leave = () => {
      recording.current?.cancel();
      player.current?.stop();
    };
    return leave;
  }, []);

  const pose: Pose = grin
    ? "grin"
    : phase === "listening"
      ? "listen"
      : phase === "thinking"
        ? "think"
        : phase === "speaking"
          ? "speak"
          : "wait";

  const micLabel: Record<Phase, string> = {
    start: "Shuru karo",
    greeting: "Chiku aa raha hai",
    ready: "Tap karke samjhao",
    "opening-mic": "Mic khul raha hai",
    listening: fading ? "Bas? Bhej raha hoon…" : "Ho gaya? Tap karo",
    thinking: "Chiku soch raha hai",
    speaking: "Chiku bol raha hai",
    stopped: "Khel ruk gaya hai",
  };

  return (
    <main className={`screen ${phase}`}>
      <header>
        <h1>{title}</h1>
        <button type="button" className="close" aria-label="Band karke shuru se karo" onClick={startOver}>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M4 4 L18 18 M18 4 L4 18" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <div className="stage">
        <Chiku pose={pose} mouth={mouth} />
        <p className={`bubble ${bubble.length > 58 ? "long" : ""}`} aria-live="polite">
          {bubble}
        </p>
      </div>

      <Notebook />

      <div className="controls">
        <p className="caption" role="status">
          {caption}
        </p>
        <div className="choice">
          {phase === "ready" && retry && (
            <button
              type="button"
              className="pill"
              onClick={() => {
                unlockSound();
                retry();
              }}
            >
              Phir se bhejo
            </button>
          )}
          {phase === "ready" && !retry && lastVoice && (
            <button type="button" className="pill" onClick={() => sayAgain(lastVoice)}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M2 7 H6 L11 3 V17 L6 13 H2 Z" fill="currentColor" />
                <path
                  d="M14 7 C15.6 8.6 15.6 11.4 14 13"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              Phir se suno
            </button>
          )}
          {((phase === "ready" && !retry) || phase === "listening") && (
            <button
              type="button"
              className="pill"
              onClick={() => {
                unlockSound();
                recording.current?.cancel();
                recording.current = null;
                getReply({ dontKnow: true });
              }}
            >
              Pata nahi
            </button>
          )}
        </div>
        <MicButton
          state={phase === "start" || phase === "ready" || phase === "listening" ? phase : "busy"}
          invite={phase === "start" || (phase === "ready" && !retry)}
          fading={fading}
          label={micLabel[phase]}
          onTap={phase === "start" ? begin : tapMic}
          barsRef={bars}
        />
      </div>
    </main>
  );
}
