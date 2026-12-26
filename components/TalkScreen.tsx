"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Chiku, type Mouth, type Pose } from "./Chiku";
import { MicButton } from "./MicButton";
import { Notebook, type Pencil } from "./Notebook";
import { drawingTime, type Drawing } from "./Sketch";
import { askChiku, type Explanation, type Reply, type Spoken, type Understood } from "@/lib/askChiku";
import { Player } from "@/lib/player";
import { startLive, type Live } from "@/lib/live";
import { helpLeft, type Memory } from "@/lib/memory";
import { MAX_SECONDS, PATIENCE_MS, startRecording, wakeMeter, type Recording } from "@/lib/recorder";
import { Sound } from "@/lib/sound";

type Phase = "start" | "greeting" | "ready" | "opening-mic" | "listening" | "thinking" | "reacting" | "speaking" | "done" | "stopped";
type Sounds = { wow: Sound | null; thinking: Sound | null };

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

// If a reply takes longer than this, he says "Hmm…" once.
const HUM_AFTER_MS = 1200;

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

/** On "Pata nahi", while there is still a hint to get. */
const Bulb = () => (
  <svg width="20" height="27" viewBox="0 0 15 20" role="img" aria-label="Hint milega">
    <path
      d="M7.5 1.5 C3.8 1.5 1.5 4.2 1.5 7.3 C1.5 10 4 11.2 4.4 13.5 H10.6 C11 11.2 13.5 10 13.5 7.3 C13.5 4.2 11.2 1.5 7.5 1.5 Z"
      fill="#ffc928"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M5.2 16.4 H9.8 M6 18.8 H9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const Again = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M19 12 a7 7 0 1 1 -2.2 -5.1 M17.5 2.5 V7.3 H12.7"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** A small round button beside the mic. */
const SideButton = ({ label, onTap, children }: { label: string; onTap: () => void; children: ReactNode }) => (
  <button type="button" className="side" onClick={onTap}>
    <span className="round">{children}</span>
    {label}
  </button>
);

type Props = {
  lesson: string; // its name in the link
  topic: string;
  invite: string; // what he says he wants to learn, before the chat starts
  opening: string;
  labels: Record<string, string>; // the open questions in his notebook
  terms: Record<string, string | undefined>; // and the school-book words
  fresh: Memory; // a chat that hasn't started
};

export function TalkScreen({ lesson, topic, invite, opening, labels, terms, fresh }: Props) {
  const [phase, setPhase] = useState<Phase>("start");
  const [bubble, setBubble] = useState(HELLO);
  const [caption, setCaption] = useState(invite);
  const [mouth, setMouth] = useState<Mouth>("closed");
  const [fading, setFading] = useState(false); // the mic is about to stop by itself
  const [retry, setRetry] = useState<(() => void) | null>(null);
  const [lastVoice, setLastVoice] = useState<Sound | null>(null); // for "Phir se suno"

  const [face, setFace] = useState<Pose | null>(null); // a reaction, over his usual pose
  const [isHint, setIsHint] = useState(false);
  const [times, setTimes] = useState("");
  const [closing, setClosing] = useState(false); // from his last line on
  const [drawing, setDrawing] = useState<Drawing | null>(null); // while he explains the topic
  const [pencil, setPencil] = useState<Pencil | null>(null); // what the student is saying
  const [hurry, setHurry] = useState(false); // the recording is nearly full
  const [notes, setNotes] = useState(fresh); // what his notebook shows

  const asked = useRef(opening); // Chiku's latest question
  const memory = useRef(fresh); // the chat so far, sent with each answer
  const sounds = useRef<Sounds>({ wow: null, thinking: null });
  const hum = useRef<{ timer?: ReturnType<typeof setTimeout>; playing?: Promise<unknown> }>({});
  const early = useRef<{ text: Promise<string>; stop: () => void } | null>(null); // the recording, sent during the pause
  const clock = useRef<{ mic: number; heard: number; thought: number } | null>(null); // see showTimes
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
    clearTimeout(hum.current.timer);
    setPhase("ready");
    setFace(null);
    setBubble(asked.current);
    setCaption(MESSAGES[code] ?? MESSAGES.failed);
    setRetry(again ? () => again : null);
  }

  function startThinking(caption: string) {
    setRetry(null);
    setIsHint(false);
    setPhase("thinking");
    setBubble("Hmm…");
    setCaption(caption);
    const { signal } = run.current;
    clearTimeout(hum.current.timer);
    hum.current = {
      timer: setTimeout(() => {
        const { thinking } = sounds.current;
        if (thinking && !signal.aborted) hum.current.playing = player.current!.play(thinking, setMouth);
      }, HUM_AFTER_MS),
    };
  }

  /** Resolves once a "Hmm…" that has started is over, so that it isn't cut off. */
  function stopThinking() {
    clearTimeout(hum.current.timer);
    return hum.current.playing;
  }

  const listenTo = async (audio: Blob, signal: AbortSignal) =>
    (await post<{ transcript: string }>(`/api/listen?lesson=${lesson}`, audio, signal)).transcript;

  /** The student has paused. Send what they said so far, in case that was all of it. */
  function listenEarly(soFar: () => Promise<Blob | null>) {
    const control = new AbortController();
    const text = soFar().then((audio) => (audio ? listenTo(audio, control.signal) : ""));
    text.catch(() => {}); // the whole recording is sent instead
    early.current = { text, stop: () => control.abort() };
  }

  async function sendAudio(audio: Blob, live: Live | null = null, head: Promise<string> | null = null) {
    const { signal } = run.current;
    startThinking(""); // the live words stay until the finished ones come
    clock.current = { mic: performance.now(), heard: 0, thought: 0 };
    try {
      // The recording gives the most reliable text, so the marks rest on that.
      // The live line's own text is only the backup.
      const backup = live?.finish();
      let transcript = (await head?.catch(() => "")) ?? "";
      if (signal.aborted) return;
      if (!transcript) {
        try {
          transcript = await listenTo(audio, signal);
        } catch (e) {
          transcript = (!signal.aborted && (await backup)) || "";
          if (!transcript) throw e;
        }
      }
      transcript ||= (await backup) ?? "";
      if (signal.aborted) return;
      clock.current.heard = performance.now();
      if (transcript) await getReply({ said: transcript }, true);
      else fail("silent");
    } catch (e) {
      if (!signal.aborted) fail((e as Error).message, () => sendAudio(audio));
    }
  }

  async function getReply(input: { said: string } | { dontKnow: true } | { retry: true }, thinking = false) {
    const { signal } = run.current;
    if (!thinking) {
      startThinking("dontKnow" in input ? "“Pata nahi”" : "");
      clock.current = null;
    }
    setPencil("said" in input ? { text: input.said, live: false } : null);
    const thought = () => {
      if (clock.current) clock.current.thought ||= performance.now();
    };
    try {
      let party: Promise<void> | undefined;
      const spoken = await askChiku(lesson, { ...input, memory: memory.current }, signal, (now) => {
        thought();
        party = celebrate(now, signal);
      });
      thought();
      const { reply } = spoken;
      await (party ?? stopThinking());
      if (signal.aborted) return;
      memory.current = reply.memory;
      asked.current = reply.text;

      setPencil(null);
      await nameTerms(reply.terms, spoken.terms, signal);
      if (signal.aborted) return;
      if (reply.explain) await explain(reply.explain, spoken.steps, signal);
      if (signal.aborted) return;
      await sayLine(spoken, signal);
    } catch (e) {
      if (!signal.aborted) fail((e as Error).message, () => getReply(input));
    }
  }

  async function sayLine({ reply, line }: Spoken, signal: AbortSignal) {
    const { kind, hint, text } = reply;
    const { marks } = reply.memory;
    setDrawing(null);
    setNotes(reply.memory);
    setLastVoice(kind === "safety" ? null : line);
    setIsHint(hint);
    setClosing(kind === "done");
    setBubble(text);
    setFace((kind === "done" && marks.some((m) => m.status === "clear")) || hint ? "grin" : null);
    setPhase("speaking");
    const heard = await player.current!.play(line, setMouth, showTimes);
    if (signal.aborted) return;
    setFace(null);
    if (kind === "safety") {
      setPhase("stopped");
      setCaption("");
    } else if (kind === "done") {
      setPhase("done");
      setCaption(marks.every((m) => m.status === "clear") ? ALL_CLEAR : STILL_OPEN);
    } else {
      await yourTurn(heard ? NEXT_HINT : line.empty ? MESSAGES.no_voice : MESSAGES.sound_blocked, heard);
    }
  }

  /** With ?time at the end of the link, show how long the student waited. */
  function showTimes() {
    if (!clock.current || !new URLSearchParams(location.search).has("time")) return;
    const { mic, heard, thought } = clock.current;
    clock.current = null; // only his first words count
    const s = (from: number, to: number) => `${((to - from) / 1000).toFixed(1)}s`;
    const now = performance.now();
    setTimes(`Suna ${s(mic, heard)} · Socha ${s(heard, thought)} · Bola ${s(thought, now)} · Kul ${s(mic, now)}`);
  }

  /** An idea has just become clear: "Ohhh!", then he writes it down. His next line is on its way. */
  async function celebrate({ marks, page }: Understood, signal: AbortSignal) {
    await stopThinking();
    if (signal.aborted) return;
    setPhase("reacting");
    setFace("wow");
    setBubble("Ohhh!");
    const { wow } = sounds.current;
    await Promise.all([wait(600), wow && player.current!.play(wow, setMouth)]);
    if (signal.aborted) return;
    setPencil(null);
    setNotes({ ...memory.current, marks, page }); // his next question comes on the next page
    setFace("write");
    await wait(700);
  }

  /** The word for what they just explained, while it still stands in his notebook. */
  async function nameTerms(terms: string[], voices: Sound[], signal: AbortSignal) {
    for (const [i, text] of terms.entries()) {
      setPhase("speaking");
      setFace("grin");
      setBubble(text);
      const heard = await player.current!.play(voices[i], setMouth, showTimes);
      if (signal.aborted) return;
      await wait(heard ? 250 : 2500); // without his voice, leave time to read
      if (signal.aborted) return;
    }
  }

  /** He explains the topic step by step, and draws each step as he says it. */
  async function explain({ whole, steps, drawing }: Explanation, voices: Sound[], signal: AbortSignal) {
    setPhase("speaking");
    setFace(null);
    setCaption("");
    const last = drawing.length - 1;
    for (const [i, { text, part }] of steps.entries()) {
      setBubble(text);
      setDrawing({ steps: drawing, upTo: whole ? (part ?? -1) : last, only: whole ? null : part });
      const [heard] = await Promise.all([
        player.current!.play(voices[i], setMouth, showTimes),
        wait(part === null ? 0 : drawingTime(drawing[part])),
      ]);
      if (signal.aborted) return;
      await wait(heard ? 300 : 3500); // without his voice, leave time to read
      if (signal.aborted) return;
    }
    await wait(600); // a last look, before the page flips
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
      const { reply, line } = await askChiku(lesson, { opening: true }, signal, () => {});
      if (signal.aborted) return;
      memory.current = reply.memory;
      // His short sounds load while he talks. Without them he just thinks quietly.
      post<Record<keyof Sounds, string | null>>(`/api/sounds?lesson=${lesson}`, {}, signal).then(
        ({ wow, thinking }) => (sounds.current = { wow: wow ? Sound.from(wow) : null, thinking: thinking ? Sound.from(thinking) : null }),
        () => {},
      );
      setBubble(reply.text);
      setLastVoice(line);
      setPhase("speaking");
      heard = await player.current!.play(line, setMouth);
      if (heard) note = HINT;
      else if (!line.empty) note = MESSAGES.sound_blocked;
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
          const head = early.current;
          early.current = null;
          if (signal.aborted || result.kind !== "audio") live?.cancel();
          if (signal.aborted) return;
          if (result.kind === "audio") sendAudio(result.audio, live, head?.text);
          else fail(result.kind === "silent" ? "silent" : "not_started");
        },
        (now, soFar) => {
          setFading(now);
          early.current?.stop(); // they carried on talking
          early.current = null;
          if (now) listenEarly(soFar);
        },
        patience,
        (ctx, source) => {
          live = startLive(lesson, ctx, source, (text) => setPencil({ text, live: true }));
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
    early.current?.stop();
    early.current = null;
    recording.current?.cancel();
    recording.current = null;
    hangUp.current?.();
    setPencil(null);
  }

  async function sayAgain(voice: Sound) {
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
    clearTimeout(hum.current.timer);
    player.current?.stop();
    asked.current = opening;
    memory.current = fresh;
    setPhase("start");
    setBubble(HELLO);
    setCaption(invite);
    setFace(null);
    setNotes(fresh);
    setIsHint(false);
    setClosing(false);
    setTimes("");
    setDrawing(null);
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

  const help = helpLeft(notes); // what "Pata nahi" gets them now
  const theirTurn = (phase === "ready" && !retry) || phase === "listening";
  const allClear = notes.marks.every((m) => m.status === "clear");
  const anyClear = notes.marks.some((m) => m.status === "clear");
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
          {isHint && <span className="tag">Hint</span>}
          {bubble}
        </p>
      </div>

      <div className="book">
        <Notebook
          topic={topic}
          labels={labels}
          terms={terms}
          notes={notes}
          started={phase !== "start"}
          ended={closing}
          pencil={pencil}
          drawing={drawing}
        />

        <div className="controls">
          <p className="caption" role="status">
            {caption && phase !== "listening" && <span>{caption}</span>}
            {pencil && !pencil.live && <span className="unseen">{pencil.text}</span>}
          </p>
          <div className="buttons">
            {tryAgain ? (
              <SideButton label="Shuru se" onTap={startOver}>
                <Again />
              </SideButton>
            ) : phase === "ready" && retry ? (
              <SideButton
                label="Phir se bhejo"
                onTap={() => {
                  unlockSound();
                  retry();
                }}
              >
                <Again />
              </SideButton>
            ) : theirTurn && lastVoice ? (
              <SideButton label="Phir se suno" onTap={() => sayAgain(lastVoice)}>
                <svg width="26" height="26" viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M2 7 H6 L11 3 V17 L6 13 H2 Z" fill="currentColor" />
                  <path
                    d="M14 7 C15.6 8.6 15.6 11.4 14 13"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </SideButton>
            ) : (
              <span className="side" />
            )}
            <MicButton
              state={phase === "done" ? "start" : phase === "start" || phase === "ready" || phase === "listening" ? phase : "busy"}
              invite={phase === "start" || (phase === "ready" && !retry)}
              fading={fading}
              label={micLabel[phase]}
              onTap={phase === "start" ? begin : tryAgain ? tryOpenIdea : phase === "done" ? startOver : tapMic}
              barsRef={bars}
            />
            {theirTurn ? (
              <SideButton
                label={help === "explain" ? "Samjha do" : "Pata nahi"}
                onTap={() => {
                  unlockSound();
                  dropRecording();
                  getReply({ dontKnow: true });
                }}
              >
                {help === "hint" ? <Bulb /> : <b aria-hidden="true">?</b>}
              </SideButton>
            ) : (
              <span className="side" />
            )}
          </div>
        </div>
      </div>
      {times && <p className="times">{times}</p>}
    </main>
  );
}
