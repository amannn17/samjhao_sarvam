// Chiku's notebook. It starts with only the topic, and fills in as they talk.
// An open question has a "?" beside it. The student's words appear under the
// one he is asking about, in pencil while they speak. Once an idea is clear, it turns into blue ink with a
// tick, in their own words.
import { Fragment, useEffect, useRef } from "react";
import type { Memory } from "@/lib/memory";

export type Pencil = { text: string; live: boolean }; // live: still speaking

const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

type Props = {
  topic: string;
  labels: Record<string, string>; // the open question for each idea
  notes: Pick<Memory, "page" | "marks" | "now"> | null; // null before the chat starts
  pencil: Pencil | null;
  answer: string | null; // on a sticky note, over the page
};

export function Notebook({ topic, labels, notes, pencil, answer }: Props) {
  const page = useRef<HTMLUListElement | null>(null);
  const now = notes?.page.includes(notes.now) ? notes.now : notes?.page.at(-1);

  // Keep the line he is on in view, and the newest words under it.
  useEffect(() => {
    const ul = page.current;
    const line = ul?.querySelector<HTMLElement>(".pencil") ?? ul?.querySelector<HTMLElement>(".now");
    if (ul && line) ul.scrollTop = line.offsetTop + line.offsetHeight - ul.clientHeight;
  }, [notes, pencil]);

  const writing = pencil?.text && (
    // Screen readers wait for the finished text
    <li className="pencil" lang={pencil.live ? "hi" : undefined} aria-hidden={pencil.live}>
      {pencil.text}
    </li>
  );

  return (
    <section className="notebook" aria-label="Chiku ki copy">
      <h2>{topic}</h2>
      <ul ref={page}>
        {notes?.page.map((id) => {
          const mark = notes.marks.find((m) => m.id === id);
          const here = id === now ? "now" : "";
          if (mark?.status !== "clear")
            return (
              <Fragment key={id}>
                <li className={here}>
                  <span className="sign">?</span>
                  <span className="words">{upper(labels[id])}</span>
                </li>
                {here && writing}
              </Fragment>
            );
          return (
            // A new key makes a changed line write itself again
            <li key={id + mark.quote} className={`clear ${here}`}>
              <svg className="sign" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
                <path
                  d="M4 14 L10 21 L23 4"
                  fill="none"
                  stroke="#2450d8"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="unseen">Samajh aa gaya:</span>
              <span className={`words ${mark.quote.length > 30 ? "long" : ""}`}>{upper(mark.quote)}</span>
            </li>
          );
        })}
      </ul>
      {answer && (
        <div className="note" role="note">
          <h3>Jawab</h3>
          <p>{answer}</p>
        </div>
      )}
    </section>
  );
}
