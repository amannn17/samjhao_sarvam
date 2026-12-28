"use client";

import Link from "next/link";
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { Character } from "../Character";
import { Chiku, type Pose } from "../Chiku";
import { QuestionMark } from "../QuestionMark";
import { Sketch } from "../Sketch";
import { Blanket, Classroom, Desk, Landscape, Ribbons, Rooftops, Shelf, Sky, TornEdge, Wall } from "./Scenery";
import css from "./story.module.css";
import { TOPICS, type Topic } from "@/lessons/syllabus";
import { effects } from "@/lib/effects";
import { HEARD } from "@/lib/heard";
import { htmlLang, LANGUAGES, type Language } from "@/lib/languages";
import type { Part } from "@/lib/layouts";
import { wakeMeter } from "@/lib/recorder";

// The homepage: seven sheets of cut paper. Each one slides over the last, and most have one thing to try.
// They are placed in "units": see story.module.css.
const SHEETS = ["#ffc928", "#ff9a52", "#ffa9cf", "#4db5ff", "#eca25d", "#bfeaff", "#161c46"];
const LAST = SHEETS.length - 1;
const TAP = 8; // pixels. Less than this is a tap

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Where something stands on the 1440 by 900 picture: its middle, its bottom, and its width. */
const at = (x: number, y: number, w?: number) => ({ "--x": x, "--y": y, ...(w && { "--w": w }) }) as CSSProperties;

/** Does the thing to try on a sheet, for people who present it with the arrow keys. False once it has been done. */
type Demo = () => boolean;
type SheetProps = { here: boolean; demo?: Ref<Demo> };

/** False once the homepage has closed, so that what was on its way stops. */
function useAlive() {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  return alive;
}

function Him({ pose, place, mark, className = "" }: { pose: Pose; place: CSSProperties; mark?: number; className?: string }) {
  const box = useRef<HTMLDivElement | null>(null);
  const before = useRef(pose);
  // He hops when he is amazed
  useEffect(() => {
    if (pose === "wow" && before.current !== pose && !still())
      box.current?.animate([{ translate: "-50% 0" }, { translate: "-50% -9%", offset: 0.4 }, { translate: "-50% 0" }], { duration: 500, easing: "ease" });
    before.current = pose;
  }, [pose]);
  return (
    <div ref={box} className={`${css.at} ${css.him} ${className}`} style={place} data-him>
      <Chiku pose={pose} mark={mark} />
    </div>
  );
}

const Words = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className={css.words}>
    <h2>{title}</h2>
    <p aria-live="polite">{children}</p>
  </div>
);

export function Story({ drawing, onEnter }: { drawing: Part[][]; onEnter: () => void }) {
  const [now, setNow] = useState(0); // the sheet on top
  const [turned, setTurned] = useState(false); // the last "?" is a "!"
  const root = useRef<HTMLElement | null>(null);
  const demos = useRef<(Demo | null)[]>([]);

  const go = (i: number) => {
    const box = root.current!;
    box.scrollTo({ top: Math.max(0, Math.min(LAST, i)) * box.clientHeight, behavior: still() ? "auto" : "smooth" });
  };

  function enter(e: MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // a new tab, as they asked
    e.preventDefault();
    onEnter();
  }

  // The layers move at different speeds, with the page and with the mouse. This runs on every
  // frame of a scroll, so it writes to the page itself and React only hears of a new sheet.
  useLayoutEffect(() => {
    const box = root.current!;
    const sheets = [...box.querySelectorAll<HTMLElement>("[data-sheet]")];
    const layers = sheets.map((s) => [...s.querySelectorAll<SVGElement>("[data-depth]")]);
    const calm = still();
    let mouse = 0;
    let frame = 0;

    const move = () => {
      frame = 0;
      const top = box.scrollTop / box.clientHeight;
      sheets.forEach((sheet, i) => {
        const away = i - top; // above 0, it is still to come
        const off = away > 1.02 || away < -0.99; // the phone draws only the sheets that can be seen soon
        sheet.toggleAttribute("data-off", off);
        if (off || calm) return;
        for (const layer of layers[i]) {
          const depth = Number(layer.dataset.depth);
          layer.style.transform = `translate3d(${(mouse * depth * -26).toFixed(1)}px, ${(away * depth * (away > 0 ? 110 : -60)).toFixed(1)}px, 0)`;
        }
      });
      setNow(Math.max(0, Math.min(LAST, Math.round(top))));
    };
    const soon = () => {
      frame ||= requestAnimationFrame(move);
    };
    /** His eyes follow the finger or the mouse. */
    const look = (e: globalThis.PointerEvent) => {
      if (e.pointerType === "mouse") {
        mouse = e.clientX / window.innerWidth - 0.5;
        soon();
      }
      const him = sheets[Math.round(box.scrollTop / box.clientHeight)]?.querySelector<HTMLElement>("[data-him]");
      if (!him) return;
      const face = him.getBoundingClientRect();
      const [dx, dy] = [(e.clientX - face.x) / face.width - 0.5, (e.clientY - face.y) / face.height - 0.54];
      const far = Math.max(0.35, Math.hypot(dx, dy));
      him.style.setProperty("--look-x", `${((10 * dx) / far).toFixed(1)}px`);
      him.style.setProperty("--look-y", `${((11 * dy) / far).toFixed(1)}px`);
    };

    move();
    box.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    window.addEventListener("pointermove", look);
    return () => {
      cancelAnimationFrame(frame);
      box.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
      window.removeEventListener("pointermove", look);
    };
  }, []);

  // The arrow keys and a presenter's clicker: first the thing to try, then the next sheet
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const on = ["ArrowRight", "ArrowDown", "PageDown"].includes(e.key);
      if (!on && !["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) return;
      e.preventDefault();
      if (e.repeat) return;
      if (!on) go(now - 1);
      else if (!demos.current[now]?.()) go(now + 1);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [now]);

  // The phone's own bar takes the colour of the sheet
  const bar = now === LAST && turned ? SHEETS[0] : SHEETS[now];
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bar);
  }, [bar]);

  const demo = (i: number) => (d: Demo | null) => {
    demos.current[i] = d;
  };
  const sheets = [
    <Landing key={0} onNext={() => go(1)} />,
    <Class key={1} here={now === 1} />,
    <Pick key={2} here={now === 2} demo={demo(2)} />,
    <Speak key={3} here={now === 3} />,
    <Answer key={4} here={now === 4} demo={demo(4)} />,
    <Stuck key={5} here={now === 5} demo={demo(5)} drawing={drawing} />,
    <Turn key={6} here={now === 6} demo={demo(6)} turned={turned} onTurned={() => setTurned(true)} onEnter={enter} />,
  ];

  return (
    <main ref={root} className={`front ${css.story}`} lang="en" tabIndex={-1}>
      <div className={`${css.top} ${now === LAST && !turned ? css.light : ""}`}>
        <button type="button" onClick={() => go(0)} aria-label="Samjhao, back to the top">
          Samjhao
        </button>
        <Link href="/start" prefetch={false} onClick={enter}>
          Shuru karo
        </Link>
      </div>
      {SHEETS.map((colour, i) => (
        <i key={colour} className={css.stop} style={{ top: `${i * 100}dvh` }} />
      ))}
      {SHEETS.map((colour, i) => (
        <section key={colour} className={css.sheet} data-sheet={i} data-off={i > 1 ? "" : undefined} style={{ "--paper": colour } as CSSProperties} suppressHydrationWarning>
          {i > 0 && <TornEdge colour={colour} seed={i} />}
          {sheets[i]}
        </section>
      ))}
      <button type="button" className={css.next} data-hidden={now === 0 || now === LAST || undefined} onClick={() => go(now + 1)} aria-label="Next screen">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 4 v16 M5 13 l7 7 7 -7" />
        </svg>
      </button>
    </main>
  );
}

function Landing({ onNext }: { onNext: () => void }) {
  return (
    <div className={`${css.in} ${css.roof}`}>
      <Rooftops />
      <Him pose="wait" place={at(720, 672, 370)} />
      <Wall />
      <div className={css.words}>
        <h1>You learn it when you teach it.</h1>
        <p>Meet Chiku. He’s 8, he’s curious, and he needs you to explain things to him.</p>
      </div>
      <div className={css.actions}>
        <button type="button" className={css.pill} onClick={onNext}>
          See how it works
        </button>
      </div>
    </div>
  );
}

/** Every hand is up. Then someone asks why, and the hands go down. */
function Class({ here }: SheetProps) {
  const [lost, setLost] = useState(false);
  useEffect(() => {
    if (!here) return;
    const soon = setTimeout(() => setLost(true), 1300);
    return () => {
      clearTimeout(soon);
      setLost(false);
    };
  }, [here]);
  return (
    <div className={`${css.in} ${css.class} ${lost ? css.lost : ""}`}>
      <Classroom />
      <div className={css.board}>
        <h2>They were taught it. They couldn’t explain it.</h2>
        <p>I saw this in a room full of engaged students. So here, the student is the teacher.</p>
      </div>
    </div>
  );
}

const ON_SHELF = [at(602, 496, 138), at(850, 496, 124), at(590, 711, 146)];

function Pick({ demo }: SheetProps) {
  const [picked, setPicked] = useState<{ topic: Topic; times: number } | null>(null);
  const [amazed, setAmazed] = useState(false);
  useEffect(() => {
    if (!picked) return;
    setAmazed(true);
    const calm = setTimeout(() => setAmazed(false), 1500);
    return () => clearTimeout(calm);
  }, [picked]);

  const pick = (topic: Topic) => setPicked((p) => ({ topic, times: (p?.times ?? 0) + 1 }));
  useImperativeHandle(demo, () => () => {
    if (picked) return false;
    pick(TOPICS[2]);
    return true;
  });

  return (
    <div className={css.in}>
      <Shelf />
      {TOPICS.map((topic, i) => (
        <button key={topic.lesson} type="button" className={`${css.at} ${css.topic}`} style={ON_SHELF[i]} aria-label={topic.short} onClick={() => pick(topic)}>
          <span key={picked?.topic === topic ? picked.times : 0} className={picked?.topic === topic ? css.jump : ""}>
            <Character topic={topic} named />
          </span>
        </button>
      ))}
      <p className={`${css.at} ${css.note}`} style={at(842, 664, 186)}>
        More lessons coming soon
      </p>
      <Him pose={amazed ? "wow" : "wait"} place={at(825, 958, 250)} />
      <Blanket />
      <p key={picked?.times} className={`${css.at} ${css.bubble} ${picked ? css.pop : ""}`} style={at(592, 848, 200)} aria-live="polite" lang="hi-Latn">
        {picked ? picked.topic.ask["hi-IN"].show : "Mujhe kya samjhaoge?"}
      </p>
      <Words title="Pick what you’ll teach.">Tap one. Chiku will beg you to explain it.</Words>
    </div>
  );
}

function Speak({ here }: SheetProps) {
  const [language, setLanguage] = useState<Language>("hi-IN");
  const [heard, setHeard] = useState(0); // how many words he has heard so far
  const [started, setStarted] = useState(false);
  const words = HEARD[language].split(" ");
  const talking = started && heard < words.length;

  useEffect(() => {
    if (here) setStarted(true);
  }, [here]);
  useEffect(() => {
    if (!talking) return;
    const next = setTimeout(() => setHeard((n) => n + 1), still() ? 0 : 210);
    return () => clearTimeout(next);
  }, [talking, heard, language]);

  function hear(id: Language) {
    setStarted(true);
    setLanguage(id);
    setHeard(0);
  }
  const following = LANGUAGES[(LANGUAGES.findIndex((l) => l.id === language) + 1) % LANGUAGES.length];

  return (
    <div className={`${css.in} ${talking ? css.talking : ""}`}>
      <Sky />
      <Him pose="listen" place={at(625, 752, 310)} />
      <Ribbons />
      <p className={`${css.at} ${css.bubble} ${css.said}`} style={at(720, 440, 420)} lang={htmlLang(language)}>
        <span aria-label={HEARD[language]}>
          {words.map((word, i) => (
            <span key={`${language}${i}`} className={i < heard ? "" : css.unheard} aria-hidden="true">
              {word}{" "}
            </span>
          ))}
        </span>
      </p>
      <button type="button" className={`${css.at} ${css.mic}`} style={at(852, 690, 118)} aria-label={`Hear it in ${following.name}`} onClick={() => hear(following.id)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="#fff" />
          <path d="M5 11.5 a7 7 0 0 0 14 0 M12 18.5 V22" />
        </svg>
      </button>
      <Words title="Explain it aloud, your way.">Eleven languages. Your words appear as you speak.</Words>
      <div className={css.chips}>
        {LANGUAGES.map((l) => (
          <button key={l.id} type="button" lang={htmlLang(l.id)} aria-pressed={l.id === language} onClick={() => hear(l.id)}>
            {l.name}
          </button>
        ))}
      </div>
    </div>
  );
}

const ANSWER = "Bhaap thandi hokar boondein banti hai";
const QUESTION = "Baadal kaise bante hain?";

/** Drag the answer into his notebook, or tap it. */
function Answer({ demo }: SheetProps) {
  const [given, setGiven] = useState(false);
  const [idle, setIdle] = useState(true); // it wiggles, to be taken
  const [pose, setPose] = useState<Pose>("speak");
  const strip = useRef<HTMLButtonElement | null>(null);
  const slot = useRef<HTMLParagraphElement | null>(null);
  const book = useRef<HTMLDivElement | null>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);
  const giving = useRef(false);
  const alive = useAlive();

  async function give() {
    if (giving.current) return;
    giving.current = true;
    setIdle(false);
    const [a, b] = [strip.current!.getBoundingClientRect(), slot.current!.getBoundingClientRect()];
    const now = new DOMMatrix(getComputedStyle(strip.current!).transform);
    const to = `translate(${now.e + b.x + b.width / 2 - a.x - a.width / 2}px, ${now.f + b.y + b.height / 2 - a.y - a.height / 2}px) scale(0.9)`;
    await strip.current!.animate([{}, { opacity: 1, offset: 0.8 }, { transform: to, opacity: 0 }], { duration: still() ? 1 : 420, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
    if (!alive.current) return;
    setGiven(true);
    setPose("wow");
    await wait(1900);
    if (alive.current) setPose("grin");
  }
  useImperativeHandle(demo, () => () => {
    if (giving.current) return false;
    give();
    return true;
  });

  function letGo(e: PointerEvent) {
    if (!from.current) return;
    from.current = null;
    if (!moved.current) return; // its click gives it
    const page = book.current!.getBoundingClientRect();
    if (e.type === "pointerup" && e.clientX > page.left && e.clientX < page.right && e.clientY > page.top && e.clientY < page.bottom) give();
    else {
      strip.current!.style.transform = "";
      setIdle(true);
    }
  }

  return (
    <div className={css.in}>
      <Desk />
      <div ref={book} className={`${css.at} ${css.book} ${given ? css.inked : ""}`} style={at(720, 622, 430)} lang="hi-Latn">
        <svg viewBox="0 0 400 26" aria-hidden="true">
          <path d={Array.from({ length: 13 }, (_, i) => `M${20 + i * 30} 22 V9 q0 -7 6 -7 t6 7 v5`).join(" ")} fill="none" stroke="#1b2350" strokeWidth="4" strokeLinecap="round" />
        </svg>
        <p>Water cycle</p>
        <p>
          <b>✓</b>Dhoop se paani bhaap banta hai
        </p>
        <p>
          <em className={css.marked}>Evaporation</em>
        </p>
        <p ref={slot} className={given ? "" : css.slot}>
          {given && <b>✓</b>}
          {given ? ANSWER : QUESTION}
        </p>
        <p>{given && <em className={css.marking}>Condensation</em>}</p>
      </div>
      <Him pose={pose} place={at(845, 925, 215)} />
      <p key={String(given)} className={`${css.at} ${css.bubble} ${given ? css.pop : ""}`} style={at(610, 826, 210)} aria-live="polite" lang="hi-Latn">
        {given ? "Ohhh! Ise condensation kehte hain." : QUESTION}
      </p>
      {!given && (
        <button
          ref={strip}
          type="button"
          className={`${css.at} ${css.strip} ${idle ? css.idle : ""}`}
          style={at(720, 706, 384)}
          lang="hi-Latn"
          onPointerDown={(e) => {
            if (giving.current) return;
            from.current = { x: e.clientX, y: e.clientY };
            moved.current = false;
            e.currentTarget.setPointerCapture(e.pointerId);
            setIdle(false);
          }}
          onPointerMove={(e) => {
            if (!from.current) return;
            const [x, y] = [e.clientX - from.current.x, e.clientY - from.current.y];
            if (Math.hypot(x, y) > TAP) moved.current = true;
            e.currentTarget.style.transform = `translate(${x}px, ${y}px)`;
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onClick={(e) => (e.detail === 0 || !moved.current) && give()}
        >
          {ANSWER}
        </button>
      )}
      <Words title="He asks what you missed.">What you explain, he writes in ink. What’s missing, he asks about. Give him the answer.</Words>
    </div>
  );
}

/** He imagines the whole idea, and then it is a drawing in his notebook: the same one as in the lesson. */
function Stuck({ demo, drawing }: SheetProps & { drawing: Part[][] }) {
  const [thought, setThought] = useState(0); // how many of the steps he has imagined
  const [drawn, setDrawn] = useState(0); // and how many he has drawn
  const [pose, setPose] = useState<Pose>("kind");
  const started = useRef(false);
  const alive = useAlive();

  async function explain() {
    if (started.current) return;
    started.current = true;
    setPose("think");
    for (let i = 1; i <= drawing.length; i++) {
      setThought(i);
      await wait(750);
      if (!alive.current) return;
    }
    await wait(500);
    setPose("show");
    for (let i = 1; i <= drawing.length; i++) {
      if (!alive.current) return;
      setDrawn(i);
      await wait(900);
    }
    if (alive.current) setPose("kind");
  }
  useImperativeHandle(demo, () => () => {
    if (started.current) return false;
    explain();
    return true;
  });

  return (
    <div className={`${css.in} ${css.view} ${drawn ? css.drawn : ""}`}>
      <Landscape upTo={thought} />
      <Him pose={pose} place={drawn ? at(720, 556, 285) : at(835, 915, 190)} className={css.thinker} />
      <div className={`${css.at} ${css.copy}`} style={at(720, 905, 446)} role="img" aria-label={drawn ? "Chiku’s drawing of the water cycle, in his notebook" : undefined} aria-hidden={!drawn}>
        <p>Water cycle</p>
        {drawn > 0 && <Sketch steps={drawing} upTo={drawn - 1} only={null} />}
      </div>
      {thought === 0 && (
        <button type="button" className={`${css.at} ${css.pill} ${css.unsure}`} style={at(720, 590)} onClick={explain} lang="hi-Latn">
          Pata nahi
        </button>
      )}
      <Words title="Stuck? Say “pata nahi”.">
        {drawn ? "…and draws it in his notebook, step by step. Then you try again." : thought ? "Chiku thinks the whole idea through…" : "It’s never a wrong answer here. Tap it and see."}
      </Words>
    </div>
  );
}

// Where the topics fly to, in units from the middle of him
const FLY = [[-215, 80], [207, 104], [-190, -55]];

function Turn({ demo, turned, onTurned, onEnter }: SheetProps & { turned: boolean; onTurned: () => void; onEnter: (e: MouseEvent) => void }) {
  const [mark, setMark] = useState(0);
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    if (!turned) return;
    const later = setTimeout(() => setCalm(true), 2000);
    return () => clearTimeout(later);
  }, [turned]);

  function shout() {
    wakeMeter();
    effects.boing();
    navigator.vibrate?.(15);
    onTurned();
  }
  useImperativeHandle(demo, () => () => {
    if (!turned) shout();
    return true;
  });

  return (
    <div className={`${css.in} ${css.roof} ${turned ? "" : css.night}`}>
      <Rooftops />
      <Him pose={turned ? (calm ? "grin" : "wow") : "wait"} mark={mark} place={at(720, 672, 370)} />
      <Wall />
      {turned &&
        TOPICS.map((topic, i) => (
          <div key={topic.lesson} className={css.sticker} style={{ "--fly-x": FLY[i][0], "--fly-y": FLY[i][1], animationDelay: `${i * 90}ms` } as CSSProperties}>
            <Character topic={topic} named />
          </div>
        ))}
      {!turned && (
        <>
          <svg className={`${css.at} ${css.hint}`} style={at(812, 400, 42)} viewBox="0 0 40 90" aria-hidden="true">
            <path d="M20 84 V8 M5 24 L20 7 L35 24" fill="none" stroke="#1b2350" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className={`${css.at} ${css.mark}`} style={at(725, 405, 190)}>
            <QuestionMark className={css.grab} label="Turn the question mark into an exclamation mark" onTurn={setMark} onDone={shout} />
          </div>
        </>
      )}
      <Words title={turned ? "Ohhh! That’s the feeling." : "If Chiku gets it, you’ve got it."}>
        {turned ? "Yours, every time Chiku understands." : "Now you try. Drag his “?” up into a “!”"}
      </Words>
      <div className={css.actions}>
        {turned && (
          <Link href="/start" prefetch={false} className={`${css.pill} ${css.pop}`} onClick={onEnter} lang="hi-Latn">
            Chiku ko samjhao
          </Link>
        )}
        <p className={css.foot}>
          Made for the Sarvam Year-End Hackathon 2026
          <br />
          <a href="https://github.com/amannn17/samjhao_sarvam#readme" target="_blank" rel="noopener">
            How it was made
          </a>
        </p>
      </div>
    </div>
  );
}
