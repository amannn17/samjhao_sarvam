"use client";

import { useEffect, useRef, useState } from "react";
import { Chiku, type Mouth, type Pose } from "./Chiku";
import { MicButton, showLevel } from "./MicButton";
import { Notebook, type Pencil } from "./Notebook";
import { Again, List, SideButton, Speaker } from "./SideButton";
import { drawingTime, type Drawing } from "./Sketch";
import { askChiku, type Explanation, type Reply, type Spoken, type Term, type Understood } from "@/lib/askChiku";
import { htmlLang, isWritten, liveLang } from "@/lib/languages";
import { player } from "@/lib/player";
import { effects } from "@/lib/effects";
import { exclaim } from "@/lib/name";
import { readProfile, saveLearned } from "@/lib/profile";
import { useBarColour } from "@/lib/barColour";
import { topicOf } from "@/lessons/syllabus";
import { startLive, type Live } from "@/lib/live";
import type { Talk } from "@/lib/local";
import { helpLeft, type Mark } from "@/lib/memory";
import { PHOTO_WORDS } from "@/lib/photoWords";
import { post } from "@/lib/post";
import { MAX_SECONDS, micProblem, PATIENCE_MS, startRecording, wakeMeter, type Recording } from "@/lib/recorder";
import { Sound } from "@/lib/sound";
import { problem } from "@/lib/words";

type Phase = "start" | "greeting" | "ready" | "opening-mic" | "listening" | "thinking" | "reacting" | "speaking" | "done" | "stopped";
type Sounds = { wow: Sound | null; thinking: Sound | null; wowName: Sound | null };

// If a reply takes longer than this, he says "Hmm…" once.
const HUM_AFTER_MS = 1200;
// Time for the words to turn blue and get their tick, before he goes on.
const INK_MS = 1100;
// The highlighted word stays this long after he has said it, before the page turns.
const TERM_MS = 1750;
// When the student is quiet for this long, he gets a little distracted, once.
const IDLE_AFTER_MS = 6000;
const IDLE_MS = 2600; // the same as in globals.css
const VOICE_LEVEL = 0.15; // louder than this may be the student, so he pays attention

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** A tiny buzz on phones that support it. */
const buzz = () => navigator.vibrate?.(15);

/** On "Pata nahi", while there is still a hint to get. */
const Bulb = ({ label }: { label: string }) => (
  <svg width="20" height="27" viewBox="0 0 15 20" role="img" aria-label={label}>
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

type Props = Talk & {
  // From the home screen, where he has already asked his first question. Then the mic opens at once.
  asked?: { voice: Sound | null };
  onExit?: (toNext?: boolean) => void; // back to the topics, to choose the next one or not
  pass?: string; // the lesson itself, locked, if it was made from a photo
};

export function TalkScreen({ language, lesson, words, topic, invite, opening, labels, terms, school, fresh, asked: fromHome, onExit, pass }: Props) {
  const about = `lesson=${lesson}&lang=${language}${pass ? `&topic=${encodeURIComponent(topic)}` : ""}`; // for our server
  const [phase, setPhase] = useState<Phase>(fromHome ? "opening-mic" : "start");
  const [bubble, setBubble] = useState(words.hello);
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
  const [named, setNamed] = useState<string[]>([]); // facts whose school-book word he has said
  const [pencil, setPencil] = useState<Pencil | null>(null); // what the student is saying
  const [hurry, setHurry] = useState(false); // the recording is nearly full
  const [notes, setNotes] = useState(fresh); // what his notebook shows

  const [idle, setIdle] = useState<Pose | null>(null); // hair twirl, or the falling pencil
  const idles = useRef(0); // so that they take turns

  const asked = useRef(opening); // Chiku's latest question
  const memory = useRef(fresh); // the chat so far, sent with each answer
  const sounds = useRef<Sounds>({ wow: null, thinking: null, wowName: null });
  const name = useRef(""); // the student's, if they gave one
  const called = useRef(false); // he says it at his first "Ohhh!" and at the end, not every time
  const hum = useRef<{ timer?: ReturnType<typeof setTimeout>; playing?: Promise<unknown> }>({});
  const early = useRef<{ text: Promise<string>; stop: () => void } | null>(null); // the recording, sent during the pause
  const clock = useRef<{ mic: number; heard: number; thought: number } | null>(null); // see showTimes
  const handsFree = useRef(true); // the mic opens by itself, unless it had a problem
  const recording = useRef<Recording | null>(null);
  const hangUp = useRef<(() => void) | null>(null); // stops the live words
  const run = useRef(new AbortController()); // cancelled when the student starts over
  const bars = useRef<HTMLSpanElement | null>(null);

  const unlockSound = () => {
    player.unlock();
    wakeMeter();
  };

  function fail(code: string, again?: () => void) {
    clearTimeout(hum.current.timer);
    setPhase("ready");
    setFace(null);
    setBubble(asked.current);
    setCaption(problem(words, code));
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
        if (thinking && !signal.aborted) hum.current.playing = player.play(thinking, setMouth);
      }, HUM_AFTER_MS),
    };
  }

  /** Resolves once a "Hmm…" that has started is over, so that it isn't cut off. */
  function stopThinking() {
    clearTimeout(hum.current.timer);
    return hum.current.playing;
  }

  const listenTo = async (audio: Blob, signal: AbortSignal) =>
    (await post<{ transcript: string }>(`/api/listen?${about}`, audio, signal)).transcript;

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
      startThinking("dontKnow" in input ? `“${words.dontKnow}”` : "");
      clock.current = null;
    }
    setPencil("said" in input ? { text: input.said, live: false } : null);
    const thought = () => {
      if (clock.current) clock.current.thought ||= performance.now();
    };
    try {
      let party: Promise<void> | undefined;
      const spoken = await askChiku(about, { ...input, memory: memory.current, pass, name: name.current }, signal, (now) => {
        thought();
        party = celebrate(now, signal);
      });
      thought();
      const { reply } = spoken;
      await (party ?? stopThinking());
      if (signal.aborted) return;
      memory.current = reply.memory;
      asked.current = reply.text;

      setPencil((p) => (p?.ink ? p : null)); // the blue words stay until the next answer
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
    if (kind === "done" && !pass && marks.every((m) => m.status === "clear")) saveLearned(lesson);
    setBubble(text);
    setFace(kind === "done" && marks.some((m) => m.status === "clear") ? "grin" : hint ? "kind" : null);
    setPhase("speaking");
    const heard = await player.play(line, setMouth, showTimes);
    if (signal.aborted) return;
    setFace(null);
    if (kind === "safety") {
      setPencil(null);
      setPhase("stopped");
      setCaption("");
    } else if (kind === "done") {
      setPhase("done");
      setCaption(reply.memory.guide && isWritten(language) ? PHOTO_WORDS[language].checkAnswer : marks.every((m) => m.status === "clear") ? words.allClear : words.stillOpen);
    } else {
      await yourTurn(heard ? words.yourTurn : line.empty ? words.problems.no_voice : words.problems.sound_blocked, heard);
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
    const byName = !called.current && !!name.current;
    called.current = true;
    setBubble(exclaim("Ohhh!", byName ? name.current : ""));
    const wow = (byName && sounds.current.wowName) || sounds.current.wow;
    await Promise.all([wait(600), wow && player.play(wow, setMouth)]);
    if (signal.aborted) return;
    const isClear = (m: Mark) => m.status === "clear";
    effects.ink(marks.filter(isClear).length - memory.current.marks.filter(isClear).length);
    setPencil((p) => p && { ...p, ink: true });
    setNotes({ ...memory.current, marks, page }); // his next question comes on the next page
    setFace("write");
    await wait(INK_MS);
  }

  /** The word for what they just explained, while it still stands in his notebook. */
  async function nameTerms(terms: Term[], voices: Sound[], signal: AbortSignal) {
    for (const [i, { text, fact }] of terms.entries()) {
      setPhase("speaking");
      setFace("grin");
      setBubble(text);
      setNamed((before) => [...before, fact]);
      effects.term();
      const heard = await player.play(voices[i], setMouth, showTimes);
      if (signal.aborted) return;
      // The last one stays longest. The earlier ones are still on the page by then
      await wait(i === terms.length - 1 ? (heard ? TERM_MS : TERM_MS + 1500) : heard ? 500 : 2500); // without his voice, leave time to read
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
      setFace(part === null ? null : "show"); // he looks at what he draws
      setDrawing({ steps: drawing, upTo: whole ? (part ?? -1) : last, only: whole ? null : part });
      const [heard] = await Promise.all([
        player.play(voices[i], setMouth, showTimes),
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

  /** His short sounds load while he talks. Without them he just thinks quietly. */
  function loadSounds(signal: AbortSignal) {
    post<Record<keyof Sounds, string | null>>(`/api/sounds?${about}`, { name: name.current }, signal).then(
      ({ wow, thinking, wowName }) => {
        const sound = (audio: string | null) => (audio ? Sound.from(audio) : null);
        sounds.current = { wow: sound(wow), thinking: sound(thinking), wowName: sound(wowName) };
      },
      () => {},
    );
  }

  /** He has asked his first question on the home screen, and they said yes. */
  function carryOn(voice: Sound | null) {
    loadSounds(run.current.signal);
    setBubble(opening);
    setLastVoice(voice);
    yourTurn(words.micTip, true);
  }

  // Browsers only allow sound after a tap, so "Shuru karo" lets Chiku speak first.
  async function begin() {
    unlockSound();
    buzz();
    const { signal } = run.current;
    setPhase("greeting");
    setCaption("");
    setNotes(fresh);
    let note = words.problems.no_voice;
    let heard = false;
    try {
      const { reply, line } = await askChiku(about, { opening: true, pass }, signal, () => {});
      if (signal.aborted) return;
      memory.current = reply.memory;
      loadSounds(signal);
      setBubble(reply.text);
      setLastVoice(line);
      setPhase("speaking");
      heard = await player.play(line, setMouth);
      if (heard) note = words.micTip;
      else if (!line.empty) note = words.problems.sound_blocked;
    } catch (e) {
      const code = (e as Error).message;
      if (code === "no_key" || code === "bad_key" || code === "limit") note = words.problems[code];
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
          else fail(result.kind === "silent" ? "silent" : result.noisy ? "noisy" : "not_started");
        },
        (now, soFar) => {
          setFading(now);
          early.current?.stop(); // they carried on talking
          early.current = null;
          if (now) listenEarly(soFar);
        },
        patience,
        (ctx, source) => {
          live = startLive(about, ctx, source, (text) => setPencil((p) => (p && !p.live ? p : { text, live: true }))); // a late word must not replace the finished text
          hangUp.current = () => live?.cancel();
        },
        () => !signal.aborted && setCaption(words.problems.noisy),
      );
      if (signal.aborted) {
        rec.cancel();
        hangUp.current?.();
        return;
      }
      recording.current = rec;
      handsFree.current = true;
      setPhase("listening");
      setCaption(words.listeningTip);
    } catch (e) {
      if (signal.aborted) return;
      console.warn("Mic problem:", (e as Error).name);
      handsFree.current = false; // wait for a tap next time
      fail(micProblem(e));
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
    const heard = await player.play(voice, setMouth);
    if (!signal.aborted) await yourTurn(heard ? words.yourTurn : words.problems.sound_blocked, heard);
  }

  function startOver() {
    run.current.abort();
    run.current = new AbortController();
    dropRecording();
    clearTimeout(hum.current.timer);
    player.stop();
    asked.current = opening;
    memory.current = fresh;
    called.current = false;
    setPhase("start");
    setBubble(words.hello);
    setCaption(invite);
    setFace(null);
    setNotes(fresh);
    setNamed([]);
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
      if (!still && recording.current) showLevel(bars.current, recording.current.level());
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
    if (run.current.signal.aborted) run.current = new AbortController();
    name.current = readProfile().name ?? "";
    if (fromHome) carryOn(fromHome.voice);
    return () => {
      run.current.abort();
      clearTimeout(hum.current.timer);
      dropRecording();
      player.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the screen opens
  }, []);

  const help = helpLeft(notes); // what "Pata nahi" gets them now
  const theirTurn = (phase === "ready" && !retry) || phase === "listening";
  const speaking = !!(pencil?.live && pencil.text); // it is empty when the live line is down

  // He only gets distracted in silence. The first sound from the student brings him back.
  useEffect(() => {
    if (!theirTurn || speaking) return;
    let quiet = 0;
    let loud = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      if ((recording.current?.level() ?? 0) > VOICE_LEVEL) {
        // A click or a cough only starts the wait again. A voice ends it for this turn
        if (++loud >= 3 || quiet >= IDLE_AFTER_MS) {
          clearInterval(timer);
          setIdle(null);
        }
        quiet = 0;
        return;
      }
      quiet += 100;
      if (quiet === IDLE_AFTER_MS) {
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        setIdle(!still && idles.current++ % 2 ? "drop" : "twirl");
      }
      if (quiet === IDLE_AFTER_MS + IDLE_MS) {
        clearInterval(timer);
        setIdle(null);
      }
    }, 100);
    return () => {
      clearInterval(timer);
      setIdle(null);
    };
  }, [theirTurn, speaking]);

  // Over the mic, only what needs fixing. Everything else he says himself, and screen readers still get it
  const trouble = Object.values(words.problems).includes(caption) || phase === "start";
  const allClear = notes.marks.every((m) => m.status === "clear");
  const anyClear = notes.marks.some((m) => m.status === "clear");
  const tryAgain = phase === "done" && !allClear; // he has offered to try the open one again
  const onward = phase === "done" && allClear && onExit; // on to the next topic
  const shape = topicOf(lesson);
  const tint = shape ? `tint-${shape.colour}` : "";
  useBarColour(tint);

  const poses: Partial<Record<Phase, Pose>> = { listening: "listen", thinking: "think", speaking: "speak", done: anyClear ? "grin" : "wait" };

  const micLabel: Record<Phase, string> = {
    start: words.start,
    greeting: words.greeting,
    ready: words.ready,
    "opening-mic": words.openingMic,
    listening: fading ? words.sending : hurry ? words.hurry : words.listening,
    thinking: words.thinking,
    reacting: words.reacting,
    speaking: words.speaking,
    done: tryAgain ? words.tryAgain : onward ? words.nextTopic : words.teachAgain,
    stopped: words.stopped,
  };

  return (
    <main className={`screen ${tint} ${phase}`} lang={htmlLang(language)}>
      <header>
        <h1>{words.notebook}</h1>
        <button type="button" className="close" aria-label={onExit ? words.close : words.startAgain} onClick={onExit ? () => onExit() : startOver}>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M4 4 L18 18 M18 4 L4 18" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <div className="stage">
        <Chiku pose={idle ?? face ?? poses[phase] ?? "wait"} mouth={mouth} />
        <p className={`bubble ${bubble.length > 58 ? "long" : ""} ${bubble.length > 105 ? "longer" : ""}`} aria-live="polite">
          {isHint && <span className="tag">Hint</span>}
          {bubble}
        </p>
      </div>

      <div className="book">
        <Notebook
          words={words}
          liveLang={liveLang(language)}
          topic={topic}
          sticker={shape}
          labels={labels}
          terms={terms}
          school={school}
          named={named}
          notes={notes}
          started={phase !== "start"}
          ended={closing}
          pencil={pencil}
          drawing={drawing}
        />

        <div className="controls">
          <p className="caption" role="status">
            {caption && phase !== "listening" && !trouble && <span className="unseen">{caption}</span>}
            {caption && trouble && <span className={phase === "start" ? "" : "trouble"}>{caption}</span>}
            {pencil && !pencil.live && <span className="unseen">{pencil.text}</span>}
          </p>
          <div className="buttons">
            {tryAgain ? (
              <SideButton label={words.startAgain} onTap={startOver}>
                <Again />
              </SideButton>
            ) : phase === "ready" && retry ? (
              <SideButton
                label={words.sendAgain}
                onTap={() => {
                  unlockSound();
                  retry();
                }}
              >
                <Again />
              </SideButton>
            ) : theirTurn && lastVoice ? (
              <SideButton label={words.hearAgain} onTap={() => sayAgain(lastVoice)}>
                <Speaker />
              </SideButton>
            ) : (
              <span className="side" />
            )}
            <MicButton
              state={phase === "done" ? "start" : phase === "start" || phase === "ready" || phase === "listening" ? phase : "busy"}
              invite={phase === "start" || (phase === "ready" && !retry)}
              fading={fading}
              voice={phase === "speaking" ? mouth : null}
              label={micLabel[phase]}
              quiet={phase === "listening" && !fading && !hurry}
              onTap={phase === "start" ? begin : tryAgain ? tryOpenIdea : onward ? () => onward(true) : phase === "done" ? startOver : tapMic}
              barsRef={bars}
            />
            {theirTurn ? (
              <SideButton
                label={help === "explain" ? words.explain : words.dontKnow}
                onTap={() => {
                  unlockSound();
                  dropRecording();
                  getReply({ dontKnow: true });
                }}
              >
                {help === "hint" ? <Bulb label={words.hintComing} /> : <b aria-hidden="true">?</b>}
              </SideButton>
            ) : onward ? (
              <SideButton label={words.teachAgain} onTap={startOver}>
                <Again />
              </SideButton>
            ) : onExit && (phase === "done" || phase === "stopped") ? (
              <SideButton label={words.otherTopics} onTap={() => onExit()}>
                <List />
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
