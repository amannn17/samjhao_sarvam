"use client";

import { useEffect, useRef, useState } from "react";
import { Chiku, type Mouth, type Pose } from "./Chiku";
import { MicButton } from "./MicButton";
import { Notebook, type Pencil } from "./Notebook";
import { Player } from "@/lib/player";
import { startLive, type Live } from "@/lib/live";
import { HINTS, hintsLeft, type Memory } from "@/lib/memory";
import { MAX_SECONDS, PATIENCE_MS, startRecording, wakeMeter, type Recording } from "@/lib/recorder";

type Phase = "start" | "greeting" | "ready" | "opening-mic" | "listening" | "thinking" | "reacting" | "speaking" | "done" | "stopped";
type Reply = {
  text: string;
  kind: "question" | "opening" | "help" | "done" | "safety";
  understood: boolean; // an idea has just become clear
  hint: number | null; // which hint this is
  answer: { intro: string; text: string; audio: string | null } | null; // read out before his question
  memory: Memory;
  audio: string | null;
};
type Sounds = { wow: string | null; thinking: string[] };

const HELLO = "Hi! Main Chiku.";
const HINT = "Mic khul raha hai. Phone pooche toh allow karo.";
const NEXT_HINT = "Ab tum batao. Apne words mein.";

// Shown at the end. Never a score.
const ALL_CLEAR = "Tumne Chiku ko sab samjha diya!";
const STILL_OPEN = "Copy mein jahan ? hai, woh abhi baaki hai.";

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

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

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

/** One for each hint. It goes dark once the hint is used. */
const Bulb = ({ lit }: { lit: boolean }) => (
  <svg width="15" height="20" viewBox="0 0 15 20" aria-hidden="true">
    <path
      d="M7.5 1.5 C3.8 1.5 1.5 4.2 1.5 7.3 C1.5 10 4 11.2 4.4 13.5 H10.6 C11 11.2 13.5 10 13.5 7.3 C13.5 4.2 11.2 1.5 7.5 1.5 Z"
      fill={lit ? "#ffc928" : "#fff"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M5.2 16.4 H9.8 M6 18.8 H9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

type Props = {
  topic: string;
  invite: string; // what he says he wants to learn, before the chat starts
  opening: string;
  labels: Record<string, string>; // the open questions in his notebook
  fresh: Memory; // a chat that hasn't started
};

export function TalkScreen({ topic, invite, opening, labels, fresh }: Props) {
  const [phase, setPhase] = useState<Phase>("start");
  const [bubble, setBubble] = useState(HELLO);
  const [caption, setCaption] = useState(invite);
  const [mouth, setMouth] = useState<Mouth>("closed");
  const [fading, setFading] = useState(false); // the mic is about to stop by itself
  const [retry, setRetry] = useState<(() => void) | null>(null);
  const [lastVoice, setLastVoice] = useState<string | null>(null); // for "Phir se suno"

  const [face, setFace] = useState<Pose | null>(null); // a reaction, over his usual pose
  const [hint, setHint] = useState<number | null>(null);
  const [left, setLeft] = useState<number | null>(HINTS); // hints left for this question
  const [answer, setAnswer] = useState<string | null>(null); // on a note, over the notebook
  const [pencil, setPencil] = useState<Pencil | null>(null); // what the student is saying
  const [hurry, setHurry] = useState(false); // the recording is nearly full
  const [notes, setNotes] = useState<Memory | null>(null); // what his notebook shows

  const asked = useRef(opening); // Chiku's latest question
  const memory = useRef(fresh); // the chat so far, sent with each answer
  const sounds = useRef<Sounds>({ wow: null, thinking: [] });
  const handsFree = useRef(true); // the mic opens by itself, unless it had a problem
  const recording = useRef<Recording | null>(null);
  const hangUp = useRef<(() => void) | null>(null); // stops the live words
  const player = useRef<Player | null>(null);
  const run = useRef(new AbortController()); // cancelled when the student starts over
  const bars = useRef<HTMLSpanElement | null>(null);

  const unlockSound = () => {
    (player.current ??= new Player()).unlock();
    wakeMeter();
  };

  function fail(code: string, again?: () => void) {
    setPhase("ready");
    setFace(null);
    setBubble(asked.current);
    setCaption(MESSAGES[code] ?? MESSAGES.failed);
    setRetry(again ? () => again : null);
  }

  /** Resolves once his short "Hmm…" is over, so that it never cuts into his answer. */
  function startThinking(caption: string, aloud: boolean): Promise<unknown> {
    setRetry(null);
    setHint(null);
    setAnswer(null);
    setPhase("thinking");
    setBubble("Hmm… ruko, sochne do.");
    setCaption(caption);
    const { thinking } = sounds.current;
    if (!aloud || !thinking.length) return Promise.resolve();
    return player.current!.play(thinking[Math.floor(Math.random() * thinking.length)], setMouth);
  }

  async function sendAudio(audio: Blob, live: Live | null = null) {
    const { signal } = run.current;
    const hum = startThinking("", true); // the live words stay until the finished ones come
    try {
      // The full recording gives the most reliable text, so the marks rest on that.
      // The live line's own text is only the backup.
      const backup = live?.finish();
      let transcript = "";
      try {
        ({ transcript } = await post<{ transcript: string }>("/api/listen", audio, signal));
      } catch (e) {
        transcript = (!signal.aborted && (await backup)) || "";
        if (!transcript) throw e;
      }
      transcript ||= (await backup) ?? "";
      if (signal.aborted) return;
      if (transcript) await getReply({ said: transcript }, hum);
      else fail("silent");
    } catch (e) {
      if (!signal.aborted) fail((e as Error).message, () => sendAudio(audio));
    }
  }

  async function getReply(input: { said: string } | { dontKnow: true } | { retry: true }, humming?: Promise<unknown>) {
    const { signal } = run.current;
    const hum = humming ?? startThinking("dontKnow" in input ? "“Pata nahi”" : "", "said" in input);
    setPencil("said" in input ? { text: input.said, live: false } : null);
    try {
      const reply = await post<Reply>("/api/reply", { ...input, memory: memory.current }, signal);
      await hum;
      if (signal.aborted) return;
      memory.current = reply.memory;
      asked.current = reply.text;
      if (reply.understood) await celebrate(reply.memory, signal);
      if (signal.aborted) return;

      setPencil(null);
      if (reply.answer) await readAnswer(reply.answer);
      if (signal.aborted) return;

      setNotes(reply.memory);
      setLastVoice(reply.kind === "safety" ? null : reply.audio);
      setHint(reply.hint);
      setLeft(hintsLeft(reply.memory));
      setBubble(reply.text);
      const marks = reply.memory.marks;
      const happy =
        reply.kind === "done" ? marks.some((m) => m.status === "clear") : reply.kind === "help" && reply.hint === 1;
      setFace(happy ? "grin" : null);
      setPhase("speaking");
      const heard = reply.audio ? await player.current!.play(reply.audio, setMouth) : false;
      if (signal.aborted) return;
      setFace(null);
      if (reply.kind === "safety") {
        setPhase("stopped");
        setCaption("");
      } else if (reply.kind === "done") {
        setPhase("done");
        setCaption(marks.every((m) => m.status === "clear") ? ALL_CLEAR : STILL_OPEN);
      } else {
        await yourTurn(heard ? NEXT_HINT : reply.audio ? MESSAGES.sound_blocked : MESSAGES.no_voice, heard);
      }
    } catch (e) {
      if (!signal.aborted) fail((e as Error).message, () => getReply(input));
    }
  }

  /** An idea has just become clear: "Ohhh!", then he writes it down. */
  async function celebrate({ marks, page }: Memory, signal: AbortSignal) {
    setPhase("reacting");
    setFace("wow");
    setBubble("Ohhh!");
    const { wow } = sounds.current;
    await Promise.all([wait(900), wow && player.current!.play(wow, setMouth)]);
    if (signal.aborted) return;
    setPencil(null);
    // Only what has become clear. His next question goes in when he asks it.
    setNotes((now) => ({
      ...memory.current,
      page: page.filter((id) => now?.page.includes(id) || marks.find((m) => m.id === id)?.status === "clear"),
    }));
    setFace("write");
    setBubble("Ruko, likh leta hoon!");
    await wait(1300);
  }

  /** Two hints weren't enough: he looks it up, and reads it out from a note. */
  async function readAnswer({ intro, text, audio }: NonNullable<Reply["answer"]>) {
    setBubble(intro);
    setAnswer(text);
    setPhase("speaking");
    const heard = audio ? await player.current!.play(audio, setMouth) : false;
    await wait(heard ? 700 : 6000); // without his voice, leave time to read
  }

  /** Chiku has finished, so the mic opens by itself. */
  async function yourTurn(caption: string, heard: boolean) {
    const { signal } = run.current;
    setPhase("ready");
    setCaption(caption);
    if (!heard || !handsFree.current || document.hidden) return;
    setPhase("opening-mic");
    await wait(250); // let his voice fade out of the room first
    if (!signal.aborted) await openMic(PATIENCE_MS);
  }

  // Browsers only allow sound after a tap, so "Shuru karo" lets Chiku speak first.
  async function begin() {
    unlockSound();
    buzz();
    const { signal } = run.current;
    setPhase("greeting");
    setCaption("");
    setNotes(fresh);
    let note = MESSAGES.no_voice;
    let heard = false;
    try {
      const reply = await post<Reply>("/api/reply", { opening: true }, signal);
      if (signal.aborted) return;
      memory.current = reply.memory;
      // His short sounds load while he talks. Without them he just thinks quietly.
      post<Sounds>("/api/sounds", {}, signal).then((s) => (sounds.current = s), () => {});
      setBubble(reply.text);
      setLastVoice(reply.audio);
      if (reply.audio) {
        setPhase("speaking");
        heard = await player.current!.play(reply.audio, setMouth);
        note = heard ? HINT : MESSAGES.sound_blocked;
      }
    } catch (e) {
      const code = (e as Error).message;
      if (code === "no_key" || code === "bad_key") note = MESSAGES[code];
    }
    if (signal.aborted) return;
    // Even without his voice, the question shows and the student can carry on.
    setBubble(opening);
    await yourTurn(note, heard);
  }

  function tapMic() {
    unlockSound();
    buzz();
    if (phase === "listening") recording.current?.stop();
    else openMic();
  }

  /** At the end, "yes" to trying the open idea again. */
  function tryOpenIdea() {
    unlockSound();
    buzz();
    getReply({ retry: true });
  }

  async function openMic(patience?: number) {
    const { signal } = run.current;
    let live: Live | null = null;
    setRetry(null);
    setPencil(null);
    setPhase("opening-mic");
    try {
      const rec = await startRecording(
        (result) => {
          recording.current = null;
          if (signal.aborted || result.kind !== "audio") live?.cancel();
          if (signal.aborted) return;
          if (result.kind === "audio") sendAudio(result.audio, live);
          else fail(result.kind === "silent" ? "silent" : "not_started");
        },
        setFading,
        patience,
        (ctx, source) => {
          live = startLive(ctx, source, (text) => setPencil({ text, live: true }));
          hangUp.current = () => live?.cancel();
        },
      );
      if (signal.aborted) {
        rec.cancel();
        hangUp.current?.();
        return;
      }
      recording.current = rec;
      handsFree.current = true;
      setPhase("listening");
      setCaption("Sun raha hoon. Aaram se bolo.");
    } catch (e) {
      if (signal.aborted) return;
      console.warn("Mic problem:", (e as Error).name);
      handsFree.current = false; // wait for a tap next time
      fail(MIC_ERRORS[(e as Error).name] ?? "mic_busy");
    }
  }

  function dropRecording() {
    recording.current?.cancel();
    recording.current = null;
    hangUp.current?.();
    setPencil(null);
  }

  async function sayAgain(voice: string) {
    unlockSound();
    dropRecording();
    const { signal } = run.current;
    setPhase("speaking");
    const heard = await player.current!.play(voice, setMouth);
    if (!signal.aborted) await yourTurn(heard ? NEXT_HINT : MESSAGES.sound_blocked, heard);
  }

  function startOver() {
    run.current.abort();
    run.current = new AbortController();
    dropRecording();
    player.current?.stop();
    asked.current = opening;
    memory.current = fresh;
    setPhase("start");
    setBubble(HELLO);
    setCaption(invite);
    setFace(null);
    setNotes(null);
    setHint(null);
    setLeft(HINTS);
    setAnswer(null);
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
    const warning = setTimeout(() => setHurry(true), (MAX_SECONDS - 5) * 1000);
    return () => {
      clearInterval(meter);
      clearTimeout(warning);
      setFading(false);
      setHurry(false);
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

  const allClear = !!notes?.marks.every((m) => m.status === "clear");
  const anyClear = !!notes?.marks.some((m) => m.status === "clear");
  const tryAgain = phase === "done" && !allClear; // he has offered to try the open one again

  const poses: Partial<Record<Phase, Pose>> = { listening: "listen", thinking: "think", speaking: "speak", done: anyClear ? "grin" : "wait" };

  const micLabel: Record<Phase, string> = {
    start: "Shuru karo",
    greeting: "Chiku aa raha hai",
    ready: "Tap karke samjhao",
    "opening-mic": "Mic khul raha hai",
    listening: fading ? "Bas? Bhej raha hoon…" : hurry ? "Bas 5 second aur…" : "Ho gaya? Tap karo",
    thinking: "Chiku soch raha hai",
    reacting: "Chiku likh raha hai",
    speaking: "Chiku bol raha hai",
    done: tryAgain ? "Haan, try karte hain" : "Phir se samjhao",
    stopped: "Khel ruk gaya hai",
  };

  return (
    <main className={`screen ${phase}`}>
      <header>
        <h1>Chiku ki copy</h1>
        <button type="button" className="close" aria-label="Band karke shuru se karo" onClick={startOver}>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M4 4 L18 18 M18 4 L4 18" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <div className="stage">
        <Chiku pose={face ?? poses[phase] ?? "wait"} mouth={mouth} />
        <p className={`bubble ${bubble.length > 58 ? "long" : ""}`} aria-live="polite">
          {hint && phase !== "thinking" && (
            <span className="tag">
              Hint {hint} / {HINTS}
            </span>
          )}
          {bubble}
        </p>
      </div>

      <Notebook
        topic={topic}
        labels={labels}
        notes={notes}
        pencil={pencil}
        answer={phase === "listening" || phase === "opening-mic" ? null : answer}
      />

      <div className="controls">
        <p className="caption" role="status">
          {caption}
          {pencil && !pencil.live && <span className="unseen">{pencil.text}</span>}
        </p>
        <div className="choice">
          {tryAgain && (
            <button type="button" className="pill" onClick={startOver}>
              Shuru se karo
            </button>
          )}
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
          {((phase === "ready" && !retry) || phase === "listening") && lastVoice && (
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
                dropRecording();
                getReply({ dontKnow: true });
              }}
            >
              {left === 0 ? "Jawab batao" : "Pata nahi"}
              {!!left && (
                <span className="left" role="img" aria-label={`${left} hint baaki`}>
                  {Array.from({ length: HINTS }, (_, i) => (
                    <Bulb key={i} lit={i < left} />
                  ))}
                </span>
              )}
            </button>
          )}
        </div>
        <MicButton
          state={phase === "done" ? "start" : phase === "start" || phase === "ready" || phase === "listening" ? phase : "busy"}
          invite={phase === "start" || (phase === "ready" && !retry)}
          fading={fading}
          label={micLabel[phase]}
          onTap={phase === "start" ? begin : tryAgain ? tryOpenIdea : phase === "done" ? startOver : tapMic}
          barsRef={bars}
        />
      </div>
    </main>
  );
}
