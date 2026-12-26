// Chiku's notebook. Each idea gets its own page: his question with a "?", the
// student's words under it in pencil, and blue ink with a tick once it is clear.
// If he has to explain the answer, he draws it there, and then the page flips so
// that his check question starts on a clean one. The last page has it all.
import { useEffect, useRef, useState } from "react";
import type { Sketch as Drawing } from "@/lessons/types";
import type { Mark, Memory } from "@/lib/memory";
import { Sketch } from "./Sketch";

export type Pencil = { text: string; live: boolean }; // live: still speaking

const FLIP_MS = 800;
const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

type Props = {
  topic: string;
  labels: Record<string, string>; // the open question for each idea
  notes: Memory;
  started: boolean; // before that, the page only has the topic
  ended: boolean; // show the last page
  pencil: Pencil | null;
  drawing: Drawing | null;
};

/** The page he is on. A new one means that the old one flips over. */
function pageOf({ notes, ended }: Props): string {
  if (ended) return "end";
  return `${notes.now} ${notes.marks.find((m) => m.id === notes.now)?.help === 2 ? "check" : "ask"}`;
}

export function Notebook(props: Props) {
  const [open, setOpen] = useState({ page: pageOf(props), props });
  const [old, setOld] = useState<typeof open | null>(null);
  const page = pageOf(props);
  if (props !== open.props) {
    if (page !== open.page) setOld(open);
    setOpen({ page, props });
  }

  useEffect(() => {
    if (!old) return;
    const timer = setTimeout(() => setOld(null), FLIP_MS);
    return () => clearTimeout(timer);
  }, [old]);

  return (
    <section className="notebook" aria-label="Chiku ki copy">
      {/* The old page comes first, so that it isn't redrawn. CSS puts it on top. */}
      {old && old.page !== page && <Page key={old.page} {...old.props} flipping />}
      <Page key={page} {...props} />
    </section>
  );
}

const isClear = (m: Mark) => m.status === "clear";

function Page({ topic, labels, notes, started, ended, pencil, drawing, flipping }: Props & { flipping?: boolean }) {
  const list = useRef<HTMLUListElement | null>(null);
  const clear = notes.marks.filter(isClear);
  // What was already clear is on an earlier page
  const [before] = useState(() => new Set(clear.map((m) => m.id)));
  const now = notes.marks.find((m) => m.id === notes.now)!;
  const checking = now.help === 2;

  // Keep the newest words in view
  useEffect(() => {
    if (pencil && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [pencil]);

  const row = (mark: Mark, question: string) =>
    isClear(mark) ? (
      // A new key makes a changed line write itself again
      <li key={mark.id + mark.quote} className="clear">
        <Tick className="sign" />
        <span className="unseen">Samajh aa gaya:</span>
        <span className="words">{upper(mark.quote)}</span>
      </li>
    ) : (
      <li key={mark.id}>
        <span className="sign">?</span>
        <span className="words">{upper(question)}</span>
      </li>
    );

  const rows = ended
    ? notes.page.map((id) => row(notes.marks.find((m) => m.id === id)!, labels[id]))
    : [
        row(now, checking ? checkQuestion(notes) : labels[now.id]),
        ...clear.filter((m) => m !== now && !before.has(m.id)).map((m) => row(m, "")),
      ];

  return (
    <div className={`page ${flipping ? "flipping" : ""}`} aria-hidden={flipping}>
      <h2>
        {topic}
        {!ended && clear.length > 0 && (
          <span className="ticks" role="img" aria-label={`${clear.length} samajh aa gaya`}>
            {clear.map((m) => (
              <Tick key={m.id} />
            ))}
          </span>
        )}
      </h2>
      {started && (
        <ul ref={list}>
          {rows}
          {pencil?.text && !ended && (
            // Screen readers wait for the finished text
            <li className="pencil" lang={pencil.live ? "hi" : undefined} aria-hidden={pencil.live}>
              {pencil.text}
            </li>
          )}
        </ul>
      )}
      {drawing && !checking && !ended && <Sketch drawing={drawing} />}
    </div>
  );
}

/** What he asked right after explaining the answer. */
function checkQuestion({ turns }: Memory): string {
  return turns[turns.findLastIndex((t) => t.who === "answer") + 1]?.text ?? "";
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
    />
  </svg>
);
