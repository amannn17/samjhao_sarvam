// Chiku's notebook, with one line for each idea in the lesson. Clear ideas are
// in blue ink with a tick, shaky ones in grey with a squiggle, both in the
// student's own words. The rest stay as open questions.
import type { Mark } from "@/lib/memory";

const WIDTHS = [190, 150, 200, 165];

const SIGNS = {
  clear: { path: "M4 14 L10 21 L23 4", colour: "#2450d8", says: "Samajh aa gaya:" },
  shaky: { path: "M2 15 C6 6 10 6 13 13 C16 20 20 20 24 11", colour: "#6a6f85", says: "Thoda samjha:" },
};

export function Notebook({ lines, marks, answer }: { lines: number; marks: Mark[]; answer: string | null }) {
  return (
    <section className="notebook" aria-label="Chiku ki copy">
      <h2>Chiku ki copy</h2>
      <ul>
        {Array.from({ length: lines }, (_, i) => {
          const mark = marks[i];
          if (!mark || mark.status === "notyet")
            return (
              <li key={i}>
                <span className="dots" style={{ width: WIDTHS[i % WIDTHS.length] }} />
                <span className="mark">?</span>
              </li>
            );
          const { path, colour, says } = SIGNS[mark.status];
          const words = mark.quote[0].toUpperCase() + mark.quote.slice(1);
          return (
            <li key={i} className={mark.status}>
              <svg className="sign" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
                <path d={path} fill="none" stroke={colour} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="unseen">{says}</span>
              {/* A new key makes a changed line write itself again */}
              <span key={words} className={`words ${words.length > 30 ? "long" : ""}`}>
                {words}
              </span>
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
