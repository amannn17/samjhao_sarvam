"use client";

import { useEffect, useRef, useState } from "react";
import { Chiku, type Mouth, type Pose } from "./Chiku";
import { MicButton } from "./MicButton";
import { Notebook } from "./Notebook";
import { Player } from "@/lib/player";
import { startLive, type Live } from "@/lib/live";
import type { Mark, Memory } from "@/lib/memory";
import { MAX_SECONDS, PATIENCE_MS, startRecording, wakeMeter, type Recording } from "@/lib/recorder";

type Phase = "start" | "greeting" | "ready" | "opening-mic" | "listening" | "thinking" | "reacting" | "speaking" | "done" | "stopped";
type Reply = {
  text: string;
  kind: "question" | "opening" | "dontKnow" | "done" | "safety";
  understood: boolean; // an idea has just become clear
  recap: string | null; // a hint to read, if they are stuck
  memory: Memory;
  audio: string | null;
};
type Sounds = { wow: string | null; thinking: string[] };

const HELLO = "Hi! Main Chiku.";
const START_HINT = "Mujhe FD samajhna hai. Sikhaoge?";
const HINT = "Mic khul raha hai. Phone pooche toh allow karo.";
const READ_HINT = "Aaram se padho. Phir apne words mein batao.";
const NEXT_HINT = "Ab tum batao. Apne words mein.";

// Shown at the end, by how many ideas became clear. Never as a score.
const DONE = [
  "Jab mann kare, phir se samjhana.",
  "Chiku ko ek cheez samajh aa gayi!",
  "Chiku ko do cheezein samajh aa gayi!",
  "Chiku ko teen cheezein samajh aa gayi!",
  "Chiku ko sab samajh aa gaya!",
];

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

export function TalkScreen({ title, opening, ideas }: { title: string; opening: string; ideas: number }) {
  const [phase, setPhase] = useState<Phase>("start");
  const [bubble, setBubble] = useState(HELLO);
  const [caption, setCaption] = useState(START_HINT);
  const [mouth, setMouth] = useState<Mouth>("closed");
  const [fading, setFading] = useState(false); // the mic is about to stop by itself
  const [retry, setRetry] = useState<(() => void) | null>(null);
  const [lastVoice, setLastVoice] = useState<string | null>(null); // for "Phir se suno"

  const [face, setFace] = useState<Pose | null>(null); // a reaction, over his usual pose
  const [recap, setRecap] = useState<string | null>(null);
  const [words, setWords] = useState(""); // what the student is saying, live
  const [hurry, setHurry] = useState(false); // the recording is nearly full
  const [marks, setMarks] = useState<Mark[]>([]);

  const asked = useRef(opening); // Chiku's latest question
  const memory = useRef<Memory | null>(null); // the chat so far, sent with each answer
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
    setRecap(null);
    setPhase("thinking");
    setBubble("Hmm… ruko, sochne do.");
    setCaption(caption);
    const { thinking } = sounds.current;
    if (!aloud || !thinking.length) return Promise.resolve();
    return player.current!.play(thinking[Math.floor(Math.random() * thinking.length)], setMouth);
  }

  async function sendAudio(audio: Blob, live: Live | null = null) {
    const { signal } = run.current;
    const hum = startThinking("", true); // the live words stay up until the finished ones come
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

  async function getReply(input: { said: string } | { dontKnow: true }, humming?: Promise<unknown>) {
    const { signal } = run.current;
    const caption = "said" in input ? `“${input.said}”` : "“Pata nahi”";
    const hum = humming ?? startThinking(caption, "said" in input);
    setCaption(caption);
    try {
      const reply = await post<Reply>("/api/reply", { ...input, memory: memory.current }, signal);
      await hum;
      if (signal.aborted) return;
      memory.current = reply.memory;
      asked.current = reply.text;
      if (reply.understood) await celebrate(reply.memory.marks, signal);
      else setMarks(reply.memory.marks);
      if (signal.aborted) return;

      setLastVoice(reply.kind === "safety" ? null : reply.audio);
      setRecap(reply.recap);
      setBubble(reply.text);
      const happy = reply.kind === "done" || (reply.kind === "dontKnow" && reply.memory.stuck === 1);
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
        setCaption(DONE[reply.memory.marks.filter((m) => m.status === "clear").length] ?? DONE[0]);
      } else {
        // With a hint on screen the mic waits, so there is no rush to read it.
        const hint = reply.recap ? READ_HINT : NEXT_HINT;
        const note = heard ? hint : reply.audio ? MESSAGES.sound_blocked : MESSAGES.no_voice;
        await yourTurn(note, heard && !reply.recap);
      }
    } catch (e) {
      if (!signal.aborted) fail((e as Error).message, () => getReply(input));
    }
  }

  /** An idea has just become clear: "Ohhh!", then he writes it down. */
  async function celebrate(next: Mark[], signal: AbortSignal) {
    setPhase("reacting");
    setFace("wow");
    setBubble("Ohhh!");
    const { wow } = sounds.current;
    await Promise.all([wait(900), wow && player.current!.play(wow, setMouth)]);
    if (signal.aborted) return;
    setMarks(next);
    setFace("write");
    setBubble("Ruko, likh leta hoon!");
    await wait(1300);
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

  async function openMic(patience?: number) {
    const { signal } = run.current;
    let live: Live | null = null;
    setRetry(null);
    setRecap(null); // so that they explain it, and don't read it out
    setWords("");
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
          live = startLive(ctx, source, setWords);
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
    setWords("");
  }

  async function sayAgain(voice: string) {
    unlockSound();
    dropRecording();
    const { signal } = run.current;
    setPhase("speaking");
    const heard = await player.current!.play(voice, setMouth);
    if (!signal.aborted) await yourTurn(heard ? (recap ? READ_HINT : NEXT_HINT) : MESSAGES.sound_blocked, heard && !recap);
  }

  function startOver() {
    run.current.abort();
    run.current = new AbortController();
    dropRecording();
    player.current?.stop();
    asked.current = opening;
    memory.current = null;
    setPhase("start");
    setBubble(HELLO);
    setCaption(START_HINT);
    setFace(null);
    setMarks([]);
    setRecap(null);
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

  // The live words show until the finished ones, in English letters, replace them.
  const live = words && (phase === "listening" || (phase === "thinking" && !caption));

  const poses: Partial<Record<Phase, Pose>> = { listening: "listen", thinking: "think", speaking: "speak", done: "grin" };

  const micLabel: Record<Phase, string> = {
    start: "Shuru karo",
    greeting: "Chiku aa raha hai",
    ready: recap ? "Padh liya? Ab samjhao" : "Tap karke samjhao",
    "opening-mic": "Mic khul raha hai",
    listening: fading ? "Bas? Bhej raha hoon…" : hurry ? "Bas 5 second aur…" : "Ho gaya? Tap karo",
    thinking: "Chiku soch raha hai",
    reacting: "Chiku likh raha hai",
    speaking: "Chiku bol raha hai",
    done: "Phir se samjhao",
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
        <Chiku pose={face ?? poses[phase] ?? "wait"} mouth={mouth} />
        <p className={`bubble ${bubble.length > 58 ? "long" : ""}`} aria-live="polite">
          {bubble}
        </p>
      </div>

      <Notebook lines={ideas} marks={marks} hint={recap} />

      <div className="controls">
        {live ? (
          // Newest words stay in view. Screen readers wait for the finished text.
          <p className="caption live" lang="hi" aria-hidden="true">
            <span>{words}</span>
          </p>
        ) : (
          <p className="caption" role="status">
            {caption}
          </p>
        )}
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
              Pata nahi
            </button>
          )}
        </div>
        <MicButton
          state={phase === "done" ? "start" : phase === "start" || phase === "ready" || phase === "listening" ? phase : "busy"}
          invite={phase === "start" || (phase === "ready" && !retry)}
          fading={fading}
          label={micLabel[phase]}
          onTap={phase === "start" ? begin : phase === "done" ? startOver : tapMic}
          barsRef={bars}
        />
      </div>
    </main>
  );
}
