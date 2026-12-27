"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Chiku, type Mouth, type Pose } from "./Chiku";
import { MicButton, showLevel } from "./MicButton";
import { PhotoButtons, PhotoPage, PhotoRow } from "./PhotoPage";
import { Again, List, SideButton, Speaker } from "./SideButton";
import { Sticker } from "./Sticker";
import { TalkScreen } from "./TalkScreen";
import { CLASSES, SUBJECTS, TOPICS, topicsFor, type Subject, type Topic } from "@/lessons/syllabus";
import { COVERS } from "@/lib/covers";
import { hear } from "@/lib/hear";
import type { HomeLine } from "@/lib/homeLines";
import { DEFAULT_LANGUAGE, htmlLang, isWritten, LANGUAGES, liveLang, type Language, type Translated, type Written } from "@/lib/languages";
import type { Screen, Talk } from "@/lib/local";
import type { PhotoLesson } from "@/app/api/page/route";
import type { NoLesson } from "@/lib/pageLesson";
import { readPhoto, sendPhoto } from "@/lib/photo";
import { PHOTO_LINES, PHOTO_WORDS, type PhotoLine } from "@/lib/photoWords";
import { player } from "@/lib/player";
import { post } from "@/lib/post";
import { readLearned, readProfile, savedScreen, saveProfile, saveScreen, type Profile } from "@/lib/profile";
import { micProblem, PATIENCE_MS, wakeMeter, type Recording } from "@/lib/recorder";
import { Sound } from "@/lib/sound";
import { hearClass, hearLanguage, hearSubject, hearTopic, needsHelp, soundsLow } from "@/lib/understand";
import { problem, type Words } from "@/lib/words";

// Chiku asks for these in turn, and writes each answer on the cover of his notebook.
type Field = "language" | "cls" | "subject";
type Step = "start" | "hello" | Field | "topic" | "photo" | "reading" | "ready" | "stopped";
type Spoken = HomeLine | PhotoLine | "safety" | "wait";
type Phase = "idle" | "speaking" | "opening-mic" | "listening" | "thinking";

const EDIT = { language: "editLanguage", cls: "editClass", subject: "editSubject" } as const;

/** The first thing that he doesn't know yet. */
const nextStep = (p: Profile): Field | "topic" => (!p.language ? "language" : !p.cls ? "cls" : !p.subject ? "subject" : "topic");

const PICKED_MS = 240;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export function HomeScreen({ written }: { written: Record<Written, Screen> }) {
  const [profile, setProfile] = useState<Profile>({});
  const [step, setStep] = useState<Step>("start");
  const [phase, setPhase] = useState<Phase>("idle");
  const [bubble, setBubble] = useState("");
  const [tip, setTip] = useState(""); // a small line above the buttons
  const [heard, setHeard] = useState(""); // the student's words
  const [choices, setChoices] = useState(false); // show the answers to tap
  const [picked, setPicked] = useState<string | null>(null); // just tapped, and shown in blue for a moment
  const [fading, setFading] = useState(false);
  const [canHear, setCanHear] = useState(false); // his last line has a voice
  const [topic, setTopic] = useState<Topic | null>(null);
  const [mouth, setMouth] = useState<Mouth>("closed");
  const [talking, setTalking] = useState(false); // the lesson is open
  const [photo, setPhoto] = useState<string | null>(null); // what they photographed, only on this screen
  const [own, setOwn] = useState<PhotoLesson | null>(null); // the lesson made from it. It lasts for one chat
  const [learned, setLearned] = useState<string[]>([]); // lessons with a sticker

  const known = useRef<Profile>({}); // the same as profile, for the steps below
  const turn = useRef(new AbortController()); // one question and its answer. A tap ends it early
  const recording = useRef<Recording | null>(null);
  const bars = useRef<HTMLSpanElement | null>(null);
  const voices = useRef(new Map<string, Promise<Sound | null>>());
  const lastVoice = useRef<Sound | null>(null);
  const handsFree = useRef(true); // the mic opens by itself, unless it had a problem

  const screens = useRef<Partial<Record<Language, Screen>>>(written);
  const coming = useRef(new Map<string, Promise<string | null>>()); // screens and lessons on their way

  const missed = useRef(0); // answers in a row that he couldn't use

  const language = profile.language ?? DEFAULT_LANGUAGE;
  const screen = screenOf(language);
  const { words } = screen;

  // The phone's own memory can only be read once the page is open
  useEffect(() => {
    known.current = readProfile();
    const { language: last } = known.current;
    if (last && !isWritten(last)) {
      screens.current[last] = savedScreen(last);
      load(last); // the newest, for next time or if none was saved
    }
    setProfile(known.current);
    setLearned(readLearned());
  }, []);

  // The phone's back button closes the lesson, not the app
  useEffect(() => {
    const back = () => {
      setTalking(false);
      setLearned(readLearned());
      setTopic(null);
      setOwn(null);
      setStep("topic");
      setBubble(now().home.topic);
      setCanHear(false);
      setTip("");
    };
    window.addEventListener("popstate", back);
    return () => {
      window.removeEventListener("popstate", back);
      turn.current.abort();
      player.stop();
    };
  }, []);

  useEffect(() => {
    if (phase !== "listening" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const meter = setInterval(() => {
      if (recording.current) showLevel(bars.current, recording.current.level());
    }, 80);
    return () => clearInterval(meter);
  }, [phase]);

  /** Call this in every tap: it lets the sound and the mic work later on. */
  function tapped() {
    player.unlock();
    wakeMeter();
    navigator.vibrate?.(15);
  }

  function remember(change: Profile) {
    known.current = { ...known.current, ...change };
    setProfile(known.current);
    saveProfile(known.current);
  }

  // These run while the screen may still show the old language, so they read the newest one
  const speaks = () => known.current.language ?? DEFAULT_LANGUAGE;
  const now = () => screenOf(speaks());

  /** The app in a language. Until it has come, its cover is there, and the rest is in English. */
  function screenOf(id: Language): Screen {
    const here = screens.current[id];
    if (here || isWritten(id)) return here ?? written[id as Written];
    const english = written["en-IN"];
    return { ...english, words: { ...english.words, ...COVERS[id].words } };
  }
  const showProblem = (code: string) => setTip(problem(now().words, code));

  /** Ask until every line is there. A new language or lesson can take a few requests the first time. */
  async function whole<T extends { complete: boolean }>(url: string): Promise<T> {
    for (let left = 4; ; left--) {
      try {
        const part = await post<T>(url, {}, new AbortController().signal);
        if (part.complete || !left) return part;
      } catch (e) {
        if (!left || (e as Error).message !== "failed") throw e;
      }
      await wait(1500);
    }
  }

  /** Do something once, unless it fails. Resolves with the problem, if there is one. */
  function once(name: string, get: () => Promise<void>): Promise<string | null> {
    let loading = coming.current.get(name);
    if (!loading) {
      loading = get().then(
        () => null,
        (e: Error) => {
          coming.current.delete(name); // try again next time
          return e.message;
        },
      );
      coming.current.set(name, loading);
    }
    return loading;
  }

  /** Get the home screen in a language that we don't write ourselves. Its lessons follow, one by one. */
  const load = (id: Language) =>
    once(id, async () => {
      const screen = await whole<Screen>(`/api/screen?lang=${id}`);
      screens.current[id] = { ...screen, talks: { ...screens.current[id]?.talks } };
      if (screen.complete) saveScreen(id, screens.current[id]);
      void (async () => {
        for (const { topic } of TOPICS) await loadTalk(id, topic.lesson.name);
      })();
    });

  const loadTalk = (id: Language, name: string) =>
    once(`${id} ${name}`, async () => {
      const { talk, complete } = await whole<{ talk: Talk; complete: boolean }>(`/api/talk?lang=${id}&lesson=${name}`);
      const screen = screens.current[id]!;
      screens.current[id] = { ...screen, talks: { ...screen.talks, [name]: talk } };
      if (complete && screen.complete) saveScreen(id, screens.current[id]);
    });

  /** Wait for something in his new language. If it takes a moment, he says so. */
  async function bring(loading: Promise<string | null>, id: Translated, signal: AbortSignal): Promise<string | null> {
    setPhase("thinking");
    const slow = await Promise.race([loading.then(() => false), wait(500).then(() => true)]);
    if (slow && !signal.aborted) {
      await say("wait", COVERS[id].wait, signal);
      if (signal.aborted) return null;
      setTip("");
      setCanHear(false);
      setPhase("thinking");
    }
    return loading;
  }

  /** His voice for a line. Asked for early where possible, so that there is no wait. */
  function voiceFor(line: Spoken, lesson = "", pass?: string): Promise<Sound | null> {
    const query = `line=${line}&lang=${speaks()}&lesson=${lesson}`;
    const key = query + (pass ?? "");
    let voice = voices.current.get(key);
    if (!voice) {
      voice = post<{ audio: string | null }>(`/api/home-voice?${query}`, { pass }, new AbortController().signal).then(
        ({ audio }) => (audio ? Sound.from(audio) : null),
      );
      voices.current.set(key, voice);
      const forget = () => voices.current.delete(key); // try again next time
      voice.then((v) => v ?? forget(), forget);
    }
    return voice;
  }

  const prepare = (...lines: Spoken[]) => lines.forEach((line) => voiceFor(line).catch(() => {}));

  function newTurn(): AbortSignal {
    turn.current.abort();
    turn.current = new AbortController();
    recording.current = null;
    player.stop();
    setFading(false);
    setPicked(null);
    return turn.current.signal;
  }

  /** Chiku says a line. Resolves with whether it was heard, or null if a tap ended the turn. */
  async function say(line: Spoken, text: string, signal: AbortSignal, lesson = "", pass?: string): Promise<boolean | null> {
    setPhase("speaking");
    setBubble(text);
    setTip("");
    lastVoice.current = null;
    setCanHear(false);
    let problemName = "no_voice";
    const voice = await voiceFor(line, lesson, pass).catch((e: Error) => {
      if (e.message === "no_key" || e.message === "bad_key" || e.message === "limit" || e.message === "offline") problemName = e.message;
      return null;
    });
    if (signal.aborted) return null;
    lastVoice.current = voice;
    setCanHear(!!voice);
    const played = voice ? await player.play(voice, setMouth) : false;
    if (signal.aborted) return null;
    if (!played) showProblem(voice ? "sound_blocked" : problemName);
    return played;
  }

  /** He asks, then the mic opens by itself. */
  async function ask(at: Step, line: HomeLine, showChoices = at === "language") {
    const signal = newTurn();
    if (line !== "again") missed.current = 0;
    setStep(at);
    setHeard("");
    setPhoto(null);
    setChoices(showChoices);
    if (at === "hello") prepare("language", "comfort");
    if (at === "language") prepare("cls");
    if (at === "cls") prepare("subject");
    if (at === "subject") prepare("topic");
    const spoken = await say(line, now().home[line], signal);
    if (spoken === null) return;
    setPhase("idle");
    if (spoken && handsFree.current && !document.hidden) await listen(at, signal, PATIENCE_MS);
    else setChoices(at !== "hello");
  }

  async function listen(at: Step, signal: AbortSignal, patience?: number) {
    setPhase("opening-mic");
    setHeard("");
    setTip("");
    if (patience) await wait(250); // let his voice fade out of the room first
    if (signal.aborted) return;
    try {
      const answer = await hear(`lesson=home&lang=${speaks()}`, patience, signal, {
        open: (rec) => {
          recording.current = rec;
          handsFree.current = true;
          setPhase("listening");
        },
        words: (text) => !signal.aborted && setHeard(text),
        fading: (now) => !signal.aborted && setFading(now),
        noisy: () => !signal.aborted && setTip(now().words.problems.noisy),
        sent: () => !signal.aborted && setPhase("thinking"),
      });
      if (signal.aborted) return;
      setFading(false);
      if ("text" in answer) {
        setHeard(answer.text);
        await wait(350); // a moment to see their finished words
        if (!signal.aborted) understand(at, answer.text);
        return;
      }
      setPhase("idle");
      setHeard("");
      if (at === "hello" && (answer.problem === "not_started" || answer.problem === "noisy")) return void ask("language", "comfort");
      showProblem(answer.problem === "failed" ? "not_heard" : answer.problem);
      setChoices(at !== "hello");
    } catch (e) {
      if (signal.aborted) return;
      console.warn("Mic problem:", (e as Error).name);
      handsFree.current = false; // wait for a tap next time
      setPhase("idle");
      showProblem(micProblem(e));
      setChoices(at !== "hello");
    }
  }

  function understand(at: Step, said: string) {
    if (needsHelp(said)) return void stopForSafety();
    if (at === "hello") return void moveOn(soundsLow(said) ? "comfort" : "language");
    if (at === "language") {
      const found = hearLanguage(said);
      if (found) return answer({ language: found });
    }
    if (at === "cls") {
      const found = hearClass(said);
      if (found) return answer({ cls: found });
    }
    if (at === "subject") {
      const found = hearSubject(said);
      if (found) return answer({ subject: found });
    }
    if (at === "topic") {
      const found = hearTopic(said, topicsFor(known.current.subject).map((t) => t.topic));
      if (found) return void choose(found);
    }
    if (missed.current++) {
      // He has already said so once. Now the choices wait for a tap
      setPhase("idle");
      setHeard("");
      setChoices(true);
      showProblem("not_heard");
    } else ask(at, "again", true);
  }

  /** After hello, unless he already knows the language. */
  function moveOn(line: "language" | "comfort" = "language") {
    const next = nextStep(known.current);
    if (next === "language") ask("language", line);
    else goOn();
  }

  async function answer(change: Profile) {
    if (change.language && !screens.current[change.language]) {
      const signal = newTurn();
      const before = known.current;
      setTip("");
      setHeard("");
      setChoices(false);
      setBubble(COVERS[change.language as Translated]?.wait ?? "");
      known.current = { ...before, ...change };
      setProfile(known.current);
      const trouble = await bring(load(change.language), change.language as Translated, signal);
      if (signal.aborted) return;
      if (trouble) {
        known.current = before;
        setProfile(before);
        setPhase("idle");
        setChoices(true);
        setBubble(now().home.editLanguage);
        return showProblem(trouble);
      }
    }
    const moved = (change.cls && change.cls !== known.current.cls) || (change.subject && change.subject !== known.current.subject);
    if (moved) {
      setTopic(null);
      setOwn(null);
    }
    remember(change);
    if (topic && !moved) choose(topic);
    else goOn();
  }

  /** On to the next thing he doesn't know. */
  function goOn() {
    const next = nextStep(known.current);
    if (next === "topic") ask("topic", "topic");
    else ask(next, next);
  }

  async function choose(chosen: Topic) {
    const signal = newTurn();
    const { name } = chosen.lesson;
    setChoices(false);
    setHeard("");
    if (!now().talks[name]) {
      // Still on its way, so stay on this page until it is here
      const trouble = await bring(loadTalk(speaks(), name), speaks() as Translated, signal);
      if (signal.aborted) return;
      if (trouble) {
        setPhase("idle");
        return showProblem(trouble);
      }
    }
    setOwn(null);
    setTopic(chosen);
    setStep("ready");
    const spoken = await say("yes", `${now().home.yes} ${now().talks[name].opening}`, signal, name);
    if (spoken !== null) setPhase("idle");
  }

  // ---- Teaching from a photo of their own book

  /** He asks for a photo, or for another one. */
  async function askPhoto(line: PhotoLine = "photo-ask", note = "") {
    const signal = newTurn();
    setStep("photo");
    setHeard("");
    setChoices(false);
    prepare("photo-reading");
    const text = PHOTO_LINES[speaks() as Written][line].show;
    if ((await say(line, text, signal)) === null) return;
    setPhase("idle");
    if (note) setTip(note);
  }

  async function usePhoto(file: File) {
    const signal = newTurn();
    const speaking = speaks() as Written;
    const ours = PHOTO_WORDS[speaking];
    setPhoto(URL.createObjectURL(file));
    setStep("reading");
    void say("photo-reading", PHOTO_LINES[speaking]["photo-reading"].show, signal).then((s) => s !== null && setPhase("thinking"));
    const slow = setTimeout(() => !signal.aborted && setTip(ours.slow), 12_000);
    try {
      const job = await sendPhoto("/api/page", file, known.current.subject === "Hindi" ? "hi-IN" : "en-IN", signal);
      await readPhoto("/api/page", job, signal);
      const write = () => post<PhotoLesson | { none: NoLesson["problem"] }>(`/api/page?step=write&job=${job}&lang=${speaking}`, {}, signal);
      let made = await write();
      // The page was fine and only the lesson wasn't, so he tries once more himself, with the same photo
      if ("none" in made && made.none === "failed_checks") made = await write();
      if (signal.aborted) return;
      if ("none" in made) return void askPhoto(made.none === "few_words" ? "photo-unclear" : made.none === "not_a_lesson" ? "photo-other" : "photo-failed");
      const then = newTurn();
      setTopic(null);
      setOwn(made);
      setStep("ready");
      const spoken = await say("photo-yes", `${PHOTO_LINES[speaking]["photo-yes"].show} ${made.talk.opening}`, then, "", made.pass);
      if (spoken === null) return;
      setPhase("idle");
      if (spoken) setTip(made.problem ? `“${made.problem}”` : ours.byAI);
    } catch (e) {
      if (signal.aborted) return;
      const code = (e as Error).message;
      if (code === "unreadable" || code === "not_a_photo") return void askPhoto("photo-unclear");
      const { problems } = now().words;
      const known = code === "offline" || code === "busy" || code === "limit" || code === "no_key" || code === "bad_key";
      askPhoto("photo-failed", known ? problems[code] : ours.again);
    } finally {
      clearTimeout(slow);
    }
  }

  // The photo is only kept while it is on the screen
  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo);
  }, [photo]);

  async function stopForSafety() {
    const signal = newTurn();
    setStep("stopped");
    setChoices(false);
    setHeard("");
    await say("safety", now().home.safety, signal);
    if (!signal.aborted) setPhase("idle");
  }

  async function begin() {
    tapped();
    if (!screens.current[speaks()]) {
      const signal = newTurn();
      const trouble = await bring(load(speaks()), speaks() as Translated, signal);
      if (signal.aborted) return;
      if (trouble) {
        known.current = { ...known.current, language: undefined }; // then he asks again
        setProfile(known.current);
      }
    }
    if (nextStep(known.current) === "topic") ask("topic", "back");
    else ask("hello", "hello");
  }

  function edit(field: Field) {
    tapped();
    ask(field, EDIT[field], true);
  }

  function pick(run: () => void) {
    tapped();
    run();
  }

  /** A tapped answer turns blue first, so that they see it was taken. */
  async function take(answer: string | number, run: () => void) {
    tapped();
    const signal = newTurn();
    setPicked(String(answer));
    await wait(PICKED_MS);
    if (signal.aborted) return;
    setPicked(null);
    run();
  }

  const isOn = (option: string | number, saved?: string | number) => (picked ?? String(saved)) === String(option);

  function tapMic() {
    tapped();
    if (phase === "listening") recording.current?.stop();
    else listen(step, newTurn());
  }

  async function hearAgain() {
    const voice = lastVoice.current;
    if (!voice) return;
    tapped();
    const at = step;
    const signal = newTurn();
    setPhase("speaking");
    setTip("");
    const played = await player.play(voice, setMouth);
    if (signal.aborted) return;
    setPhase("idle");
    if (!played) showProblem("sound_blocked");
    else if (at !== "ready" && handsFree.current) await listen(at, signal, PATIENCE_MS);
  }

  function openLesson() {
    tapped();
    newTurn();
    setPhase("idle");
    history.pushState(null, ""); // so that "back" returns here
    setTalking(true);
  }

  if (talking && own) return <TalkScreen {...own.talk} pass={own.pass} asked={{ voice: lastVoice.current }} onExit={() => history.back()} />;
  if (talking && topic?.lesson)
    return <TalkScreen {...screen.talks[topic.lesson.name]} asked={{ voice: lastVoice.current }} onExit={() => history.back()} />;

  const asking = step === "language" || step === "cls" || step === "subject";
  const onPage = step === "topic";
  const snapping = step === "photo" || step === "reading";
  const ours = isWritten(language) ? PHOTO_WORDS[language] : null; // other languages don't have it yet
  const waiting = phase === "idle" && !snapping && step !== "start" && step !== "ready" && step !== "stopped";
  const yourTurn = waiting || phase === "listening";
  const note =
    tip || (step === "photo" ? ours!.tip : step === "reading" ? ours!.reading : step === "start" ? words.volume : !yourTurn || heard ? "" : onPage ? words.sayTopic : asking && choices ? words.sayOrPick : phase === "listening" ? words.justSay : "");
  const pose: Pose = step === "ready" ? "grin" : phase === "listening" ? "listen" : phase === "thinking" ? "think" : phase === "speaking" ? "speak" : "wait";

  const values: Record<Field, string | undefined> = {
    language: LANGUAGES.find((l) => l.id === profile.language)?.onCover,
    cls: profile.cls ? String(profile.cls) : undefined,
    subject: profile.subject && words.subjects[profile.subject],
  };
  const label =
    step === "start" && phase === "idle" ? words.start
    : step === "stopped" ? words.stopped
    : phase === "speaking" ? words.speaking
    : step === "ready" ? words.teach
    : phase === "opening-mic" ? words.openingMic
    : phase === "listening" ? (fading ? words.sending : words.listening)
    : phase === "thinking" ? words.thinking
    : words.sayAnswer;
  // Once the topic is chosen, there is nothing left to hear, so they can start at once
  const ready = step === "ready" || waiting;

  return (
    <div className="fit">
    <main className={`screen home at-${step} ${phase}`} lang={htmlLang(language)}>
      <header>
        <h1>Samjhao</h1>
      </header>

      <div className="stage">
        <Chiku pose={pose} mouth={mouth} />
        {bubble && (
          <p className={`bubble ${bubble.length > 58 ? "long" : ""} ${bubble.length > 105 ? "longer" : ""}`} aria-live="polite">
            {bubble}
          </p>
        )}
      </div>

      <div className="copy">
        {snapping ? (
          <PhotoPage words={ours!} photo={photo} reading={step === "reading"} />
        ) : onPage ? (
          <TopicPage photoRow={ours && <PhotoRow words={ours} onTap={() => pick(askPhoto)} />} profile={profile} words={words} questions={screen.questions} picked={picked} learned={learned} onEdit={edit} onPick={(t) => take(t.chapter, () => choose(t))} />
        ) : (
          <section className="cover" aria-label={words.notebook}>
            <div className="sticker">
              <h2>{words.notebook}</h2>
              <dl>
                {(["language", "cls", "subject"] as const).map((field) => (
                  <Row key={field} name={words.fields[field]} value={values[field]} now={step === field} change={`${words.change}: ${words.fields[field]}`} onEdit={() => edit(field)} />
                ))}
                {own && <Row name={words.fields.topic} value={own.talk.topic} change={`${words.change}: ${words.fields.topic}`} onEdit={() => pick(goOn)} />}
                {topic && (
                  <Row name={words.fields.topic} value={screen.questions[topic.lesson.name]} change={`${words.change}: ${words.fields.topic}`} onEdit={() => pick(goOn)} />
                )}
              </dl>
            </div>
          </section>
        )}

        <div className="answer">
          <div className={`said ${asking && choices ? "picking" : ""}`}>
            {heard ? (
              <p className="heard" lang={phase === "listening" ? liveLang(language) : undefined}>{heard}</p>
            ) : (
              note && <p role="status">{note}</p>
            )}
            {asking && choices && (
              <div className={`choices ${step}`} role="group" aria-label={words.fields[step]}>
                {step === "language" &&
                  LANGUAGES.map((l) => (
                    <Choice key={l.id} on={isOn(l.id, profile.language)} onTap={() => take(l.id, () => answer({ language: l.id }))}>
                      <span lang={l.html}>{l.name}</span>
                    </Choice>
                  ))}
                {step === "cls" &&
                  CLASSES.map((c) => (
                    <Choice key={c} on={isOn(c, profile.cls)} onTap={() => take(c, () => answer({ cls: c }))}>
                      {String(c)}
                    </Choice>
                  ))}
                {step === "subject" &&
                  SUBJECTS.map((s) => (
                    <Choice key={s} on={isOn(s, profile.subject)} onTap={() => take(s, () => answer({ subject: s }))}>
                      {words.subjects[s]}
                    </Choice>
                  ))}
              </div>
            )}
          </div>
          {snapping ? (
            <PhotoButtons
              words={ours!}
              reading={step === "reading"}
              onTap={() => {
                tapped();
                newTurn(); // quiet, while the camera is open
                setPhase("idle");
              }}
              onPhoto={usePhoto}
              onBack={() => pick(goOn)}
            />
          ) : (
          <div className="buttons">
            {canHear && (yourTurn || step === "ready") && phase !== "speaking" ? (
              <SideButton label={words.hearAgain} onTap={hearAgain}>
                <Speaker />
              </SideButton>
            ) : (
              <span className="side" />
            )}
            <MicButton
              state={step === "start" && phase === "idle" ? "start" : ready ? "ready" : phase === "listening" ? "listening" : "busy"}
              invite={(step === "start" && phase === "idle") || (ready && phase === "idle")}
              fading={fading}
              voice={phase === "speaking" ? mouth : null}
              label={label}
              quiet={phase === "listening" && !fading}
              onTap={step === "start" ? begin : step === "ready" ? openLesson : tapMic}
              barsRef={bars}
            />
            {step === "stopped" ? (
              <SideButton label={words.startAgain} onTap={begin}>
                <Again />
              </SideButton>
            ) : step === "hello" && phase !== "thinking" ? (
              <SideButton label={words.skip} onTap={() => pick(() => moveOn("comfort"))}>
                <List />
              </SideButton>
            ) : asking && !choices && screens.current[language] ? (
              <SideButton
                label={words.pick}
                onTap={() => {
                  tapped();
                  newTurn();
                  setPhase("idle");
                  setHeard("");
                  setTip("");
                  setChoices(true);
                }}
              >
                <List />
              </SideButton>
            ) : (
              <span className="side" />
            )}
          </div>
          )}
        </div>
      </div>
    </main>
    </div>
  );
}

function TopicPage({
  profile,
  words,
  questions,
  picked,
  learned,
  photoRow,
  onEdit,
  onPick,
}: {
  photoRow: ReactNode;
  profile: Profile;
  words: Words;
  questions: Record<string, string>;
  picked: string | null;
  learned: string[];
  onEdit: (field: Field) => void;
  onPick: (topic: Topic) => void;
}) {
  const subject = profile.subject && words.subjects[profile.subject];
  return (
    <section className="topics" aria-label={words.notebook}>
      <div className="where">
        <button type="button" onClick={() => onEdit("cls")} aria-label={`${words.fields.cls} ${profile.cls}. ${words.change}: ${words.fields.cls}`}>
          {words.fields.cls} {profile.cls} <Pencil />
        </button>
        <button type="button" onClick={() => onEdit("subject")} aria-label={`${subject}. ${words.change}: ${words.fields.subject}`}>
          {subject} <Pencil />
        </button>
      </div>
      <ul>
        {photoRow}
        {topicsFor(profile.subject).map(({ topic, subject: of }) => (
          <li key={topic.chapter} className={learned.includes(topic.lesson.name) ? "learned" : ""}>
            <button type="button" className={picked === topic.chapter ? "picked" : ""} onClick={() => onPick(topic)}>
              <b>{questions[topic.lesson.name]}</b>
              <span>{words.subjects[of]}</span>
            </button>
            {learned.includes(topic.lesson.name) && <Sticker icon={topic.lesson.sticker} label={words.understood} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Row({ name, value, now, change, onEdit }: { name: string; value?: string; now?: boolean; change: string; onEdit: () => void }) {
  return (
    <div className={now ? "now" : ""}>
      <dt>{name}</dt>
      <dd>
        {value ? (
          <>
            <span key={value} className="words">
              {value}
            </span>
            <button type="button" aria-label={change} onClick={onEdit}>
              <Pencil />
            </button>
          </>
        ) : (
          <i aria-hidden="true" />
        )}
      </dd>
    </div>
  );
}

const Choice = ({ on, onTap, children }: { on: boolean; onTap: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onTap}>
    {children}
  </button>
);

const Pencil = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 13 L4 9.5 L11 2.5 L13.5 5 L6.5 12 Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);
