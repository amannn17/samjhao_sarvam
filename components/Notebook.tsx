// Chiku's notebook. It belongs to the student: their words in pencil, and blue ink with
// a tick once an idea is clear, with the school-book term if they didn't use it. His
// questions are only in his speech bubble, so nothing is there twice. Words that he has
// just understood turn blue where they stand, before the page moves on.
// When he explains the topic, he draws it on a page of its own. Then the page flips,
// so that his question starts on a clean one, and flips back if they need another
// look. The last page has everything he understood.
import { Fragment, useEffect, useRef, useState } from "react";
import type { Mark, Memory } from "@/lib/memory";
import { effects } from "@/lib/effects";
import type { Topic } from "@/lessons/syllabus";
import { inkIn, schoolWords } from "@/lib/ink";
import type { Words } from "@/lib/words";
import { Sketch, type Drawing } from "./Sketch";
import { Sticker } from "./Sticker";

export type Pencil = { text: string; live: boolean; ink?: boolean }; // live: still speaking. ink: he has just understood some of it

const FLIP_MS = 800;
const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

type Props = {
  words: Words;
  liveLang: string; // of the words that appear while they speak
  topic: string;
  sticker?: Topic; // for the last page, once every fact is clear
  labels: Record<string, string>; // the open question for each fact
  terms: Record<string, string | undefined>; // the word for it in school books
  school?: Record<string, string[]>; // for each fact, words that get a highlight when the student says them
  named: string[]; // the facts whose word he has just said. It gets a highlight
  notes: Memory;
  started: boolean; // before that, the page only has the topic
  ended: boolean; // show the last page
  pencil: Pencil | null;
  drawing: Drawing | null;
};

/** The page he is on. A new one means that the old one flips over. */
function pageOf({ notes, ended, drawing }: Props): string {
  if (drawing) return "drawing";
  if (ended) return "end";
  return `${notes.now} ${notes.question}`;
}

export function Notebook(props: Props) {
  const [open, setOpen] = useState({ page: pageOf(props), props });
  const [old, setOld] = useState<typeof open | null>(null);
  const page = pageOf(props);
  if (props !== open.props) {
    // A page that nobody wrote on isn't worth turning
    const used = open.props.pencil?.text || open.props.drawing || open.props.ended || props.drawing || props.ended;
    if (page !== open.page) setOld(used ? open : null);
    setOpen({ page, props });
  }

  useEffect(() => {
    if (!old) return;
    effects.page();
    const timer = setTimeout(() => setOld(null), FLIP_MS);
    return () => clearTimeout(timer);
  }, [old]);

  return (
    <section className="notebook" aria-label={props.words.notebook}>
      {/* The old page comes first, so that it isn't redrawn. CSS puts it on top. */}
      {old && old.page !== page && <Page key={old.page} {...old.props} flipping={props.drawing?.only == null} />}
      <Page key={page} {...props} back={props.drawing?.only != null} />
    </section>
  );
}

const isClear = (m: Mark) => m.status === "clear";

function Page({ words, liveLang, topic, sticker, labels, terms, school = {}, named, notes, started, ended, pencil: latest, drawing, flipping, back }: Props & { flipping?: boolean; back?: boolean }) {
  // Blue words from the page before stay there, so a new page starts empty
  const [turned] = useState(!!latest?.ink);
  const pencil = turned && latest?.ink ? null : latest;
  const paper = useRef<HTMLDivElement | null>(null);
  const [below, setBelow] = useState(false); // there is more under the edge
  const [moved, setMoved] = useState(false); // they have scrolled, so they know
  const clear = notes.marks.filter(isClear);
  // What was already clear is on an earlier page
  const [before] = useState(() => new Set(clear.map((m) => m.id)));

  // The facts whose words are in the pencil line. Those words turn blue there
  const fresh = clear.filter((m) => !before.has(m.id));
  const { parts, ids } = inkIn(pencil?.ink && !ended ? pencil.text : "", fresh);
  const [inked, setInked] = useState<string[]>([]); // already seen turning blue
  if (ids.some((id) => !inked.includes(id))) setInked([...inked, ...ids]);

  // Keep the newest words in view
  useEffect(() => {
    if (pencil && !ended && paper.current) paper.current.scrollTop = paper.current.scrollHeight;
  }, [pencil, ended]);

  const look = () => {
    const p = paper.current;
    if (!p) return;
    setBelow(p.scrollHeight - p.scrollTop - p.clientHeight > 8);
    if (p.scrollTop > 8) setMoved(true);
  };
  // The room changes with the phone and with a message over the mic
  useEffect(() => {
    const watcher = new ResizeObserver(look);
    for (const e of [paper.current, paper.current?.firstElementChild]) if (e) watcher.observe(e);
    return () => watcher.disconnect();
  }, []);

  const earned = ended && sticker && clear.length === notes.marks.length;

  // A school-book word gets a highlight as soon as they say it. That isn't a tick: he still has to
  // understand the idea. The keys count the words, so that a sweep isn't repeated as the line grows
  const all = Object.values(school).flat();
  const highlight = (text: string, swept = !!pencil?.ink, words = all) =>
    schoolWords(text, words).map((p, i, all) => {
      const key = `${p.on} ${all.slice(0, i).filter((q) => q.on === p.on).length}`;
      return p.on ? (
        <mark key={key} className={swept ? "swept" : ""}>
          {p.text}
        </mark>
      ) : (
        <Fragment key={key}>{p.text}</Fragment>
      );
    });

  const isNamed = (id: string) => !ended && named.includes(id);
  const formsOf = (id: string) => [terms[id] ?? [], school[id] ?? []].flat();
  // They said the word themselves, so it isn't written again, unless he has just told them how it goes
  const said = ({ id, quote }: Mark) => !isNamed(id) && schoolWords(quote, formsOf(id)).some((p) => p.on);
  const term = (mark: Mark, { id } = mark) => terms[id] && !said(mark) && <span className={`term ${isNamed(id) ? "named" : ""}`}>{terms[id]}</span>;
  const row = (mark: Mark, question: string) =>
    isClear(mark) ? (
      // A new key makes a changed line write itself again
      <li key={mark.id + mark.quote} className={`clear ${inked.includes(mark.id) ? "still" : ""}`}>
        <Tick className={`sign ${isNamed(mark.id) ? "pop" : ""}`} />
        <span className="unseen">{words.understood}:</span>
        <span className="words">{highlight(upper(mark.quote), true, [...all, ...formsOf(mark.id)])}</span>{" "}
        {term(mark)}
      </li>
    ) : (
      <li key={mark.id}>
        <span className="sign">?</span>
        <span className="words">{upper(question)}</span>{" "}
        {ended && notes.explained && term(mark)}
      </li>
    );

  const rows = ended
    ? notes.page.map((id) => row(notes.marks.find((m) => m.id === id)!, labels[id]))
    : fresh.filter((m) => !ids.includes(m.id)).map((m) => row(m, ""));

  return (
    <div className={`page ${ended ? "end" : ""} ${flipping ? "flipping" : ""} ${back ? "back" : ""}`} aria-hidden={flipping}>
      <div className="paper" ref={paper} onScroll={look}>
        <div className={`sheet ${drawing ? "drawn" : ""}`}>
          <h2>
            {topic}
            {!ended && clear.length > 0 && (
              <span className="ticks" role="img" aria-label={`${clear.length}: ${words.understood}`}>
                {clear.map((m) => (
                  <Tick key={m.id} />
                ))}
              </span>
            )}
          </h2>
          {earned && <Sticker topic={sticker} label={words.understood} />}
          {started && !drawing && (
            <ul className={`${ended ? "all" : ""} ${earned ? "earned" : ""}`}>
              {rows}
              {pencil?.text && !ended && (
                // Screen readers wait for the finished text
                <li className="pencil" lang={pencil.live ? liveLang : undefined} aria-hidden={pencil.live}>
                  {ids.length
                    ? parts.map(({ text, on, ids: facts }, i) =>
                        on ? (
                          <span key={i}>
                            <Tick className={`sign ${facts?.some(isNamed) ? "pop" : ""}`} />
                            <span className="unseen">{words.understood}:</span>
                            <span className="ink">{highlight(text)}</span>
                          </span>
                        ) : (
                          <Fragment key={i}>{highlight(text)}</Fragment>
                        ),
                      )
                    : highlight(pencil.text)}
                  {fresh.filter((m) => ids.includes(m.id)).map((m) => terms[m.id] && !said(m) && <span key={m.id}> {term(m)}</span>)}
                </li>
              )}
            </ul>
          )}
          {drawing && <Sketch {...drawing} />}
        </div>
      </div>
      {below && !drawing && <div className="fade" />}
      {below && ended && !moved && (
        // Only a cue: the paper itself can be scrolled in every way
        <button type="button" className="more" tabIndex={-1} aria-hidden="true" onClick={() => paper.current?.scrollBy({ top: paper.current.clientHeight * 0.7, behavior: "smooth" })}>
          <svg width="18" height="18" viewBox="0 0 18 18">
            <path d="M3 6 L9 12 L15 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
    </div>
  );
}

const Tick = ({ className }: { className?: string }) => (
  <svg className={className} width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
    <path
      d="M4 14 L10 21 L23 4"
      fill="none"
      stroke="#2450d8"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={1}
    />
  </svg>
);
