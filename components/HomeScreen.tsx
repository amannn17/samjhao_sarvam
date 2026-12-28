"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { Character } from "./Character";
import { Chiku, type Mouth, type Pose } from "./Chiku";
import { BookLanguage, PhotoButtons, PhotoLink, PhotoPage } from "./PhotoPage";
import { List, Pencil, Speaker } from "./SideButton";
import { TalkScreen } from "./TalkScreen";
import type { PhotoLesson } from "@/app/api/page/route";
import { TOPICS, type Topic } from "@/lessons/syllabus";
import { useBarColour } from "@/lib/barColour";
import { COVERS } from "@/lib/covers";
import { effects } from "@/lib/effects";
import { WITH_NAME, type HomeLine } from "@/lib/homeLines";
import { DEFAULT_LANGUAGE, htmlLang, isWritten, LANGUAGES, type Language, type Translated, type Written } from "@/lib/languages";
import type { Screen, Talk } from "@/lib/local";
import { calling, cleanName, LONGEST_NAME } from "@/lib/name";
import type { NoLesson } from "@/lib/pageLesson";
import { readPhoto, sendPhoto } from "@/lib/photo";
import { PHOTO_LINES, PHOTO_WORDS, type PhotoLine } from "@/lib/photoWords";
import { player } from "@/lib/player";
import { post } from "@/lib/post";
import { readLearned, readProfile, savedScreen, saveProfile, saveScreen, type Profile } from "@/lib/profile";
import { wakeMeter } from "@/lib/recorder";
import { Sound } from "@/lib/sound";
import { problem } from "@/lib/words";

// His hair wakes him up, then he asks for the first two things he doesn't know yet.
type Field = "language" | "name";
type Step = "start" | "wake" | Field | "topic" | "ready" | "photo" | "reading";
type Phase = "idle" | "speaking" | "thinking";
type Spoken = HomeLine | PhotoLine | "ask" | "wait";
type Said = { line: Spoken; text: string; lesson?: string; pass?: string };

const nextStep = (p: Profile): Field | "topic" => (!p.language ? "language" : p.name === undefined ? "name" : "topic");

const PICKED_MS = 240;
const SURPRISE_MS = 750; // his hair springs up into a "!"
const READ_MS = 2200; // for a line that has no voice

const FULL_PULL = 90; // pixels
const TAP = 8; // less than this is a tap

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function HomeScreen({ written }: { written: Record<Written, Screen> }) {
  const [profile, setProfile] = useState<Profile>({});
  const [step, setStep] = useState<Step>("start");
  const [phase, setPhase] = useState<Phase>("idle");
  const [line, setLine] = useState(""); // what he says now
  const [tip, setTip] = useState(""); // a small line, such as a problem
  const [picked, setPicked] = useState<Language | null>(null); // just tapped, and shown in blue for a moment
  const [topic, setTopic] = useState<Topic | null>(null);
  const [surprised, setSurprised] = useState(false);
  const [mouth, setMouth] = useState<Mouth>("closed");
  const [talking, setTalking] = useState(false); // the lesson is open
  const [photo, setPhoto] = useState<string | null>(null); // what they photographed, only on this screen
  const [book, setBook] = useState<Written>("en-IN"); // the language it is printed in
  const [own, setOwn] = useState<PhotoLesson | null>(null); // the lesson made from it. It lasts for one chat
  const [learned, setLearned] = useState<string[]>([]); // lessons that he has understood completely

  const known = useRef<Profile>({}); // the same as profile, for the steps below
  const turn = useRef(new AbortController()); // one line and what follows. A tap ends it early
  const voices = useRef(new Map<string, Promise<Sound | null>>());
  const lastVoice = useRef<Sound | null>(null);
  const last = useRef<Said | null>(null); // to hear again
  const finished = useRef(false); // they come back from a lesson for the next one

  const screens = useRef<Partial<Record<Language, Screen>>>(written);
  const coming = useRef(new Map<string, Promise<string | null>>()); // screens and lessons on their way

  const root = useRef<HTMLElement | null>(null);
  const body = useRef<HTMLDivElement | null>(null);

  const language = profile.language ?? DEFAULT_LANGUAGE;
  const screen = screenOf(language);
  const { words } = screen;

  // The phone's own memory can only be read once the page is open
  useLayoutEffect(() => {
    known.current = readProfile();
    const { language: saved } = known.current;
    if (saved && !isWritten(saved)) {
      screens.current[saved] = savedScreen(saved);
      const none = !screens.current[saved];
      load(saved).then(() => none && last.current?.line === "back" && showTopics("back")); // the newest, for next time or if none was saved
    }
    setProfile(known.current);
    setLearned(readLearned());
    if (nextStep(known.current) === "topic") showTopics("back");
    delete document.documentElement.dataset.back;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the page opens
  }, []);

  // The phone's back button closes the lesson, not the app
  useEffect(() => {
    const back = () => {
      setTalking(false);
      setLearned(readLearned());
      setTopic(null);
      setOwn(null);
      if (finished.current) ask("topic", "next");
      else showTopics("topic");
      finished.current = false;
    };
    window.addEventListener("popstate", back);
    return () => {
      window.removeEventListener("popstate", back);
      turn.current.abort();
      player.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it only reads refs
  }, []);

  // He glides from his old place to the new one
  const place = useRef<DOMRect | null>(null);
  useLayoutEffect(() => {
    const [from, to] = [place.current, body.current?.getBoundingClientRect()];
    place.current = to ?? null;
    if (!from?.height || !to?.height || still()) return;
    const move = `translate(${from.x + from.width / 2 - to.x - to.width / 2}px, ${from.y + from.height / 2 - to.y - to.height / 2}px)`;
    body.current!.animate([{ transform: `${move} scale(${from.height / to.height})` }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(0.3, 1.25, 0.5, 1)" });
  }, [step, talking]);
  useLayoutEffect(() => {
    if (!body.current?.getAnimations().length) place.current = body.current?.getBoundingClientRect() ?? null;
  });

  // The keyboard covers the page on some phones, so there the screen shrinks to what is left above it
  useEffect(() => {
    const view = window.visualViewport;
    if (step !== "name" || !view) return;
    const box = root.current?.parentElement;
    const fit = () => {
      if (!box) return;
      box.style.height = view.height < window.innerHeight - 80 ? `${view.height}px` : "";
      if (box.style.height) window.scrollTo(0, 0);
    };
    view.addEventListener("resize", fit);
    return () => {
      view.removeEventListener("resize", fit);
      if (box) box.style.height = "";
    };
  }, [step]);

  const tint = step === "language" || step === "name" ? "tint-pink" : step === "ready" && topic ? `tint-${topic.colour}` : "tint-yellow";
  useBarColour(talking ? "lesson" : tint);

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
  const lineIn = (name: HomeLine) => calling(WITH_NAME.includes(name) ? (known.current.name ?? "") : "", now().home[name]);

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
  function load(id: Language) {
    return once(id, async () => {
      const screen = await whole<Screen>(`/api/screen?lang=${id}`);
      screens.current[id] = { ...screen, talks: { ...screens.current[id]?.talks } };
      if (screen.complete) saveScreen(id, screens.current[id]);
      void (async () => {
        for (const { lesson } of TOPICS) await loadTalk(id, lesson);
      })();
    });
  }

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
      await say({ line: "wait", text: COVERS[id].wait }, signal);
      if (signal.aborted) return null;
      setTip("");
      setPhase("thinking");
    }
    return loading;
  }

  /** His voice for a line. Asked for early where possible, so that there is no wait. */
  function voiceFor(line: Spoken, lesson = "", pass?: string): Promise<Sound | null> {
    const query = `line=${line}&lang=${speaks()}&lesson=${lesson}`;
    const name = WITH_NAME.includes(line as HomeLine) ? known.current.name : undefined;
    const key = [query, pass, name].join();
    let voice = voices.current.get(key);
    if (!voice) {
      voice = post<{ audio: string | null }>(`/api/home-voice?${query}`, { pass, name }, new AbortController().signal).then(({ audio }) => (audio ? Sound.from(audio) : null));
      voices.current.set(key, voice);
      const forget = () => voices.current.delete(key); // try again next time
      voice.then((v) => v ?? forget(), forget);
    }
    return voice;
  }

  const prepare = (line: Spoken) => void voiceFor(line).catch(() => {});

  function newTurn(): AbortSignal {
    turn.current.abort();
    turn.current = new AbortController();
    player.stop();
    setPicked(null);
    setSurprised(false);
    return turn.current.signal;
  }

  /** Chiku says a line. Resolves with whether it was heard, or null if a tap ended the turn. */
  async function say(said: Said, signal: AbortSignal): Promise<boolean | null> {
    last.current = said;
    lastVoice.current = null;
    setPhase("speaking");
    setLine(said.text);
    setTip("");
    let trouble = "no_voice";
    const voice = await voiceFor(said.line, said.lesson, said.pass).catch((e: Error) => {
      if (e.message === "no_key" || e.message === "bad_key" || e.message === "limit" || e.message === "offline") trouble = e.message;
      return null;
    });
    if (signal.aborted) return null;
    lastVoice.current = voice;
    const played = voice ? await player.play(voice, setMouth) : false;
    if (signal.aborted) return null;
    if (!played) showProblem(voice ? "sound_blocked" : trouble);
    return played;
  }

  /** He asks, and they answer with a tap. */
  async function ask(at: Step, line: HomeLine) {
    const signal = newTurn();
    setStep(at);
    setPhoto(null);
    const spoken = await say({ line, text: lineIn(line) }, signal);
    if (spoken !== null) setPhase("idle");
  }

  /** The topics, without a word. Browsers have no sound before a tap, and he doesn't talk over a lesson that was closed. */
  function showTopics(line: HomeLine) {
    newTurn();
    setStep("topic");
    setPhase("idle");
    setTip("");
    last.current = { line, text: lineIn(line) };
    setLine(last.current.text);
  }

  async function hearAgain() {
    if (!last.current) return;
    tapped();
    const signal = newTurn();
    if ((await say(last.current, signal)) !== null) setPhase("idle");
  }

  // ---- The opening

  async function wakeUp() {
    tapped();
    effects.boing();
    const signal = newTurn();
    setStep("wake");
    setSurprised(true);
    setPhase("idle");
    setLine(now().home.wake);
    prepare("wake");
    if (nextStep(known.current) === "language") prepare("language");
    await wait(SURPRISE_MS);
    if (signal.aborted) return;
    setSurprised(false);
    const spoken = await say({ line: "wake", text: now().home.wake }, signal);
    if (spoken === null) return;
    setPhase("idle");
    await wait(spoken ? 250 : READ_MS);
    if (!signal.aborted) goOn();
  }

  /** On to the next thing he doesn't know. */
  function goOn() {
    const next = nextStep(known.current);
    ask(next, next);
  }

  /** A tapped language turns blue first, so that they see it was taken. */
  async function pickLanguage(chosen: Language) {
    tapped();
    const signal = newTurn();
    setPicked(chosen);
    await wait(PICKED_MS);
    if (signal.aborted) return;
    const before = known.current;
    if (!screens.current[chosen]) {
      setTip("");
      setLine(COVERS[chosen as Translated].wait);
      known.current = { ...before, language: chosen };
      const trouble = await bring(load(chosen), chosen as Translated, signal);
      if (signal.aborted) return void (known.current = before);
      if (trouble) {
        known.current = before;
        setPicked(null);
        setPhase("idle");
        setLine(now().home.language);
        return showProblem(trouble);
      }
    }
    remember({ language: chosen });
    goOn();
  }

  function giveName(name: string) {
    tapped();
    (document.activeElement as HTMLElement | null)?.blur(); // closes the keyboard
    remember({ name: cleanName(name) });
    goOn();
  }

  // ---- A topic

  async function choose(chosen: Topic) {
    tapped();
    const signal = newTurn();
    const { lesson } = chosen;
    if (!now().talks[lesson]) {
      // Still on its way, so stay on this page until it is here
      const trouble = (!screens.current[speaks()] && (await bring(load(speaks()), speaks() as Translated, signal))) || (await bring(loadTalk(speaks(), lesson), speaks() as Translated, signal));
      if (signal.aborted) return;
      if (trouble) {
        setPhase("idle");
        return showProblem(trouble);
      }
    }
    setOwn(null);
    setTopic(chosen);
    setStep("ready");
    const spoken = await say({ line: "ask", text: now().asks[lesson], lesson }, signal);
    if (spoken !== null) setPhase("idle");
  }

  function openLesson() {
    tapped();
    newTurn();
    setPhase("idle");
    finished.current = false;
    history.pushState(null, ""); // so that "back" returns here
    setTalking(true);
  }

  function closeLesson(toNext = false) {
    finished.current = toNext;
    if (toNext) tapped();
    history.back();
  }

  // ---- Teaching from a photo of their own book

  /** He asks for a photo, or for another one. */
  async function askPhoto(line: PhotoLine = "photo-ask", note = "") {
    const signal = newTurn();
    setStep("photo");
    prepare("photo-reading");
    if ((await say({ line, text: PHOTO_LINES[speaks() as Written][line].show }, signal)) === null) return;
    setPhase("idle");
    if (note) setTip(note);
  }

  async function usePhoto(file: File) {
    const signal = newTurn();
    const speaking = speaks() as Written;
    const ours = PHOTO_WORDS[speaking];
    setPhoto(URL.createObjectURL(file));
    setStep("reading");
    void say({ line: "photo-reading", text: PHOTO_LINES[speaking]["photo-reading"].show }, signal).then((s) => s !== null && setPhase("thinking"));
    const slow = setTimeout(() => !signal.aborted && setTip(ours.slow), 12_000);
    try {
      const job = await sendPhoto("/api/page", file, book, signal);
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
      const spoken = await say({ line: "photo-yes", text: `${PHOTO_LINES[speaking]["photo-yes"].show} ${made.talk.opening}`, pass: made.pass }, then);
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

  /** His eyes go to a place on the screen. */
  function lookAt(x: number, y: number) {
    const face = body.current?.getBoundingClientRect();
    if (!root.current || !face?.width) return;
    const [dx, dy] = [(x - face.x) / face.width - 0.5, (y - face.y) / face.height - 0.54];
    const far = Math.max(0.35, Math.hypot(dx, dy));
    root.current.style.setProperty("--look-x", `${((10 * dx) / far).toFixed(1)}px`);
    root.current.style.setProperty("--look-y", `${((11 * dy) / far).toFixed(1)}px`);
  }

  const lesson = own?.talk ?? (topic && screen.talks[topic.lesson]);
  if (talking && lesson) return <TalkScreen {...lesson} pass={own?.pass} asked={{ voice: lastVoice.current }} onExit={closeLesson} />;

  const ours = isWritten(language) ? PHOTO_WORDS[language] : null; // other languages don't have it yet
  const pose: Pose = surprised ? "wow" : phase === "thinking" ? "think" : step === "ready" ? "grin" : phase === "speaking" ? "speak" : "wait";
  const chiku = (
    <div className="stage">
      <div className="body" ref={body}>
        <Chiku pose={pose} mouth={mouth} />
      </div>
      {step === "start" && <Tug label={words.pull} onGrab={() => prepare("wake")} onPull={wakeUp} />}
    </div>
  );

  if (step === "photo" || step === "reading")
    return (
      <div className="fit">
        <main ref={root} className={`screen home at-${step} ${phase}`} lang={htmlLang(language)}>
          <header>
            <h1>Samjhao</h1>
          </header>
          {chiku}
          <p className={`bubble ${line.length > 58 ? "long" : ""}`} aria-live="polite">
            {line}
          </p>
          <div className="copy">
            <PhotoPage words={ours!} photo={photo} reading={step === "reading"} />
            <div className="answer">
              <div className="said">
                <p role="status">{tip || (step === "photo" ? ours!.tip : ours!.reading)}</p>
                {step === "photo" && <BookLanguage words={ours!} book={book} onPick={setBook} />}
              </div>
              <PhotoButtons
                words={ours!}
                reading={step === "reading"}
                onTap={() => {
                  tapped();
                  newTurn(); // quiet, while the camera is open
                  setPhase("idle");
                }}
                onPhoto={usePhoto}
                onBack={() => {
                  tapped();
                  ask("topic", "topic");
                }}
              />
            </div>
          </div>
        </main>
      </div>
    );

  const opening = step === "start" || step === "wake";
  return (
    <div className="fit">
      <main
        ref={root}
        className={`screen open at-${step} ${tint} ${phase}`}
        lang={htmlLang(language)}
        onPointerMove={(e) => lookAt(e.clientX, e.clientY)}
        onPointerDown={(e) => lookAt(e.clientX, e.clientY)}
      >
        <header>
          {step === "ready" ? (
            <button type="button" className="chip" onClick={() => showTopics("topic")}>
              <List />
              <span>{words.otherTopics}</span>
            </button>
          ) : (
            <h1>Samjhao</h1>
          )}
          {opening ? (
            <button
              type="button"
              className="chip"
              onClick={() => {
                tapped();
                goOn();
              }}
            >
              {step === "start" ? words.start : words.goOn}
            </button>
          ) : (
            <button type="button" className="chip round-chip" aria-label={words.hearAgain} disabled={phase !== "idle"} onClick={hearAgain}>
              <Speaker />
            </button>
          )}
        </header>

        {!opening && <Headline text={line} big={step === "ready" && !own} latin={isWritten(language)} />}
        {tip && !opening && (
          <p className="tip" role="status">
            {tip}
          </p>
        )}

        {chiku}

        {opening && (
          <div className="panel">
            <Headline text={step === "start" ? words.pull : line} latin={isWritten(language)} />
            {(step === "start" || tip) && <p>{step === "start" ? words.orTap : tip}</p>}
          </div>
        )}

        {step === "language" && (
          <div className="panel languages">
            {LANGUAGES.map((l) => (
              <button key={l.id} type="button" lang={l.html} aria-pressed={(picked ?? profile.language) === l.id} disabled={phase === "thinking"} onClick={() => pickLanguage(l.id)}>
                {l.name}
              </button>
            ))}
          </div>
        )}

        {step === "name" && <NameForm saved={profile.name ?? ""} label={words.yourName} skip={words.notNow} next={words.goOn} onName={giveName} lookAt={lookAt} />}

        {step === "topic" && (
          <>
            <ul className={`topics ${TOPICS.length > 3 ? "many" : ""}`} style={{ "--rows": Math.max(3, TOPICS.length) } as CSSProperties}>
              {TOPICS.map((t) => (
                <li key={t.lesson}>
                  <button type="button" aria-label={`${t.short}${learned.includes(t.lesson) ? `. ${words.understood}` : ""}`} disabled={phase === "thinking"} onClick={() => choose(t)}>
                    <Character topic={t} named />
                    {learned.includes(t.lesson) && <Tick />}
                  </button>
                </li>
              ))}
            </ul>
            <div className="chips">
              <Edit label={words.changeName} onTap={() => ask("name", "name")} tapped={tapped}>
                {profile.name || words.yourName}
              </Edit>
              <Edit label={words.changeLanguage} onTap={() => ask("language", "language")} tapped={tapped}>
                {LANGUAGES.find((l) => l.id === language)!.onCover}
              </Edit>
              {ours && (
                <PhotoLink
                  words={ours}
                  onTap={() => {
                    tapped();
                    askPhoto();
                  }}
                />
              )}
            </div>
          </>
        )}

        {step === "ready" && (
          <div className="panel">
            <button type="button" className="go" onClick={openLesson}>
              {words.listen}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

/** What he says, as large as it fits. The longest word decides, because words are never broken. */
function Headline({ text, big = false, latin }: { text: string; big?: boolean; latin: boolean }) {
  const all = text.split(/\s+/);
  const letters = (word: string) => word.replace(/\p{Mn}/gu, "").length; // signs above and below a letter take no room
  const size = { "--longest": Math.max(4, ...all.map(letters)), "--words": all.length, "--letters": letters(text) } as CSSProperties;
  return (
    <p className={`headline ${big ? "big" : ""} ${latin ? "" : "tall"}`} style={size} aria-live="polite">
      {text}
    </p>
  );
}

/** His hair. Pull it and let go, or tap anywhere on him. */
function Tug({ label, onGrab, onPull }: { label: string; onGrab: () => void; onPull: () => void }) {
  const from = useRef<{ x: number; y: number } | null>(null);
  const pulled = useRef(false); // so that the click after a pull doesn't count again
  const stage = (e: PointerEvent) => e.currentTarget.parentElement!;

  function move(e: PointerEvent) {
    if (!from.current) return;
    const [x, y] = [e.clientX - from.current.x, e.clientY - from.current.y];
    const far = Math.min(1, Math.hypot(x, y) / FULL_PULL);
    if (Math.hypot(x, y) > TAP) pulled.current = true;
    stage(e).style.setProperty("--bend", `${Math.max(-50, Math.min(50, x * 0.45)).toFixed(1)}deg`);
    stage(e).style.setProperty("--stretch", (y > 0 && y > Math.abs(x) ? 1 - 0.45 * far : 1 + 0.55 * far).toFixed(2));
  }

  function letGo(e: PointerEvent) {
    if (!from.current) return;
    from.current = null;
    stage(e).classList.remove("pulling");
    if (pulled.current && e.type === "pointerup") onPull();
  }

  return (
    <button
      type="button"
      className="tug"
      aria-label={label}
      onPointerDown={(e) => {
        from.current = { x: e.clientX, y: e.clientY };
        pulled.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
        stage(e).classList.add("pulling");
        stage(e).style.setProperty("--bend", "0deg");
        stage(e).style.setProperty("--stretch", "1.08");
        onGrab();
      }}
      onPointerMove={move}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onClick={() => !pulled.current && onPull()}
    />
  );
}

function NameForm({ saved, label, skip, next, onName, lookAt }: { saved: string; label: string; skip: string; next: string; onName: (name: string) => void; lookAt: (x: number, y: number) => void }) {
  const [name, setName] = useState(saved);
  const field = useRef<HTMLInputElement | null>(null);

  // On a phone this would open the keyboard over him before he has asked
  useEffect(() => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) field.current?.focus({ preventScroll: true });
  }, []);

  /** He reads along as they type. */
  function read(typed: string) {
    const box = field.current!.getBoundingClientRect();
    lookAt(box.x + 30 + (box.width - 60) * Math.min(1, typed.length / LONGEST_NAME), box.y + box.height / 2);
  }

  return (
    <form
      className="panel naming"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        onName(name);
      }}
    >
      <label htmlFor="name">{label}</label>
      <input
        ref={field}
        id="name"
        value={name}
        maxLength={LONGEST_NAME}
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        enterKeyHint="go"
        onFocus={() => read(name)}
        onChange={(e) => {
          setName(e.target.value);
          read(e.target.value);
        }}
      />
      <div>
        <button type="button" onClick={() => onName(saved)}>
          {skip}
        </button>
        <button type="submit" disabled={!cleanName(name) && !saved}>
          {next}
        </button>
      </div>
    </form>
  );
}

const Edit = ({ label, tapped, onTap, children }: { label: string; tapped: () => void; onTap: () => void; children: ReactNode }) => (
  <button
    type="button"
    className="chip"
    aria-label={`${children}. ${label}`}
    onClick={() => {
      tapped();
      onTap();
    }}
  >
    <span>{children}</span>
    <Pencil />
  </button>
);

/** On a topic that he has understood completely. */
const Tick = () => (
  <svg className="tick" viewBox="0 0 60 60" aria-hidden="true">
    <circle cx="30" cy="30" r="30" fill="#ffffff" />
    <path d="M16 31 L26 41 L45 19" fill="none" stroke="var(--blue)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
