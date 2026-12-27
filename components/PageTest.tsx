"use client";

// EXPERIMENT, for us and not for students: photograph a textbook page and see the lesson that
// Sarvam makes from it, with how long each step took. Nothing else in the app links here.
import { useEffect, useRef, useState } from "react";
import type { Read, Sent, Written105B } from "@/app/api/page-test/route";
import type { Written } from "@/lib/languages";
import type { NoLesson, Second } from "@/lib/pageLesson";
import type { PageProblem } from "@/lib/pageProblem";
import { post } from "@/lib/post";
import { Sketch } from "./Sketch";

const LONGEST_SIDE = 2000; // pixels: enough to read small print, and quick to send
const GIVE_UP_MS = 120_000;

/** Makes the photo smaller and turns it the right way up. This also drops where it was taken. */
async function shrink(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  const size = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * size);
  canvas.height = Math.round(picture.height * size);
  canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
  if (!blob) throw new Error("not_a_photo");
  return blob;
}

const STEPS = { send: "Sending the photo", read: "Document AI is reading the page", write: "Sarvam-105B is writing it, and Gemma is checking it" };
type Step = keyof typeof STEPS;

const PROBLEMS: Record<string, string> = {
  not_a_photo: "That file couldn't be opened as a photo. Try a JPEG or PNG.",
  unreadable: "Document AI couldn't read this photo. Try again in better light, with the page flat.",
  slow: "Document AI took longer than 2 minutes, so I stopped waiting.",
  offline: "The internet is gone. Try again when it's back.",
  busy: "Sarvam is busy, or the credits have run out. Try again in a minute.",
  limit: "Too many tries from this connection. Wait a few minutes.",
  bad_key: "The Sarvam key isn't working. Check SARVAM_API_KEY.",
  no_key: "Setup isn't finished: add SARVAM_API_KEY, then redeploy.",
  failed: "Something failed at this step. Try once more.",
};
const NO_LESSON: Record<NoLesson["problem"], string> = {
  few_words: "There were almost no words in this photo.",
  not_a_lesson: "This doesn’t look like a page from a school book, or it has no topic.",
  failed_checks: "It didn’t pass our checks, even after starting again from the core concept. Try the same page once more.",
};

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

function Choice({ label, value, options, onChange, off }: { label: string; value: Written; options: [Written, string][]; onChange: (v: Written) => void; off: boolean }) {
  return (
    <div role="group" aria-label={label} className="choice">
      <small>{label}</small>
      {options.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={value === id} disabled={off} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** "camera" opens the camera at once. Some phones leave it out of the usual chooser. */
function Photo({ label, camera, off, onPhoto }: { label: string; camera?: boolean; off: boolean; onPhoto: (file: File) => void }) {
  return (
    <label className={off ? "photo off" : "photo"}>
      {label}
      <input
        type="file"
        accept="image/jpeg,image/png"
        capture={camera ? "environment" : undefined}
        disabled={off}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // so that the same photo can be chosen again
          if (file) onPhoto(file);
        }}
      />
    </label>
  );
}

const Notes = ({ title, notes }: { title: string; notes: string[] }) =>
  notes.length > 0 && (
    <details>
      <summary>
        {title}: {notes.length}
      </summary>
      {notes.map((n, i) => (
        <p key={i}>{n}</p>
      ))}
    </details>
  );

/** What the second model did. */
const SecondReader = ({ found }: { found: Second }) =>
  found?.length ? <Notes title="Found by the second reader, then fixed or left out" notes={found} /> : <p>{found ? "The second reader found no problems." : "The second reader couldn’t be asked, so only our own checks have run."}</p>;

/** A problem to solve: only questions, and never an answer. */
function Solve({ solve }: { solve: PageProblem }) {
  return (
    <>
      <h2>{solve.title}</h2>
      <p>The problem on the page: “{solve.text}”</p>
      <p>Chiku starts: “{solve.lines.opening.show}”</p>
      <ol>
        {solve.steps.map((s, i) => (
          <li key={s.id}>
            <small>Step {i + 1}</small>
            <p>{s.step}</p>
            <dl>
              <dt>In his notebook</dt>
              <dd>{s.label.show}?</dd>
              <dt>Hint</dt>
              <dd>{s.hint.show}</dd>
              <dt>If that isn’t enough</dt>
              <dd>{s.smaller.show}</dd>
              <dt>The easiest question</dt>
              <dd>{s.smallest.show}</dd>
              <dt>Counts as explained</dt>
              <dd>{s.counts}</dd>
              <dt>Doesn’t count</dt>
              <dd>{s.not}</dd>
            </dl>
          </li>
        ))}
        <li>
          <small>The same in every problem</small>
          <p>Chiku never knows the answer</p>
          <dl>
            <dt>If they ask him for it</dt>
            <dd>{solve.lines.askedForAnswer.show}</dd>
            <dt>If they are still stuck</dt>
            <dd>{solve.lines.stillStuck.show}</dd>
            <dt>If they tell him their answer</dt>
            <dd>{solve.lines.finalAnswer.show}</dd>
            <dt>On the last page</dt>
            <dd>{solve.lines.lastPage.show}</dd>
          </dl>
        </li>
      </ol>
      <SecondReader found={solve.second} />
      <Notes title="Small things still there" notes={solve.letThrough} />
      <Notes title="Sent back by our checks" notes={solve.retried} />
    </>
  );
}

export function PageTest() {
  const [book, setBook] = useState<Written>("en-IN");
  const [lang, setLang] = useState<Written>("hi-IN");
  const [step, setStep] = useState<Step | null>(null);
  const [times, setTimes] = useState<Partial<Record<Step, number>>>({});
  const [read, setRead] = useState<Extract<Read, { state: "done" }> | null>(null);
  const [result, setResult] = useState<Written105B | null>(null);
  const [problem, setProblem] = useState("");
  const [copied, setCopied] = useState(false);
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);

  async function run(file: File) {
    const { signal } = (stop.current = new AbortController());
    setTimes({});
    setRead(null);
    setResult(null);
    setProblem("");
    setCopied(false);
    const timed = async <T,>(name: Step, work: () => Promise<T>): Promise<T> => {
      setStep(name);
      const from = performance.now();
      try {
        return await work();
      } finally {
        setTimes((t) => ({ ...t, [name]: performance.now() - from }));
      }
    };
    try {
      const { job } = await timed("send", async () => {
        const photo = await shrink(file).catch(() => {
          throw new Error("not_a_photo");
        });
        return post<Sent>(`/api/page-test?step=send&book=${book}`, photo, signal);
      });
      const words = await timed("read", async () => {
        const from = performance.now();
        for (;;) {
          const now = await post<Read>(`/api/page-test?step=read&job=${job}`, {}, signal);
          if (now.state === "done") return now;
          if (now.state === "failed") throw new Error("unreadable");
          if (performance.now() - from > GIVE_UP_MS) throw new Error("slow");
        }
      });
      setRead(words);
      setResult(await timed("write", () => post<Written105B>(`/api/page-test?step=write&job=${job}&lang=${lang}`, {}, signal)));
    } catch (e) {
      if (!signal.aborted) setProblem(e instanceof Error && e.message in PROBLEMS ? e.message : "failed");
    } finally {
      setStep(null);
    }
  }

  const total = Object.values(times).reduce((a, b) => a + b, 0);
  const lesson = result && "made" in result ? result.made.lesson : null;
  /** On a phone this opens the usual share sheet, so that it can go to a chat or an email. */
  const share = async () => {
    // The result comes first, in case an app cuts off a long text
    const all = { seconds: Object.fromEntries(Object.entries(times).map(([k, ms]) => [k, +(ms / 1000).toFixed(1)])), problem, result, tags: read?.tags, page: read?.text };
    const text = JSON.stringify(all, null, 1);
    if (navigator.share && matchMedia("(pointer: coarse)").matches) return navigator.share({ text }).catch(() => {}); // they closed it
    await navigator.clipboard.writeText(text).then(() => setCopied(true), () => {});
  };

  return (
    <main className="test page-test">
      <h1>Can a textbook page become a lesson?</h1>
      <p>
        Photograph one page, flat and in good light, with no person in the picture. The photo goes to Sarvam, who keep it for
        45 days by default. This app doesn’t save it.
      </p>
      <Choice label="The book is in" value={book} onChange={setBook} off={!!step} options={[["en-IN", "English"], ["hi-IN", "Hindi"]]} />
      <Choice label="Chiku talks in" value={lang} onChange={setLang} off={!!step} options={[["hi-IN", "Hinglish"], ["en-IN", "English"]]} />

      <div role="status">
        {(Object.keys(STEPS) as Step[]).map((s) =>
          s in times || s === step ? (
            <p key={s} className="same">
              {STEPS[s]}
              {s in times ? `: ${seconds(times[s]!)}` : "…"}
            </p>
          ) : null,
        )}
        {problem && <p className="differs">{PROBLEMS[problem]}</p>}
        {result && "none" in result && (
          <div className="differs">
            <b>{NO_LESSON[result.none.problem]}</b>
            {result.none.details.map((d, i) => <p key={i}>{d}</p>)}
          </div>
        )}
      </div>

      {result && "solve" in result && <Solve solve={result.solve} />}
      {result && "made" in result && lesson && (
        <>
          <h2>{lesson.title}</h2>
          <p>Chiku starts: “{lesson.opening.show}”</p>
          <p className={result.made.from === "page" ? "same" : "differs"}>
            {result.made.from === "page"
              ? "The page explains this, so every fact comes from it."
              : "The page doesn’t explain this, so Sarvam-105B wrote the facts from the core concept. Gemma agreed with them, but no person has checked them."}
          </p>
          <div className="drawn">
            <Sketch steps={result.drawing} upTo={result.drawing.length - 1} only={null} />
          </div>
          <ol>
            {lesson.ideas.map((idea, i) => (
              <li key={idea.id}>
                <small>Key fact {i + 1}</small>
                <p>{idea.fact}</p>
                <dl>
                  <dt>From the page</dt>
                  <dd>{result.made.quotes[idea.id] ? `“${result.made.quotes[idea.id]}”` : "Nothing"}</dd>
                  <dt>Key term</dt>
                  <dd>{idea.term ? `${idea.term.name}. “${idea.term.line.show}”` : "None"}</dd>
                  <dt>In his notebook</dt>
                  <dd>{idea.label.show}?</dd>
                  <dt>Hint</dt>
                  <dd>{idea.hint.show}</dd>
                  <dt>He explains</dt>
                  <dd>{idea.tell.show}</dd>
                  <dt>Then he asks</dt>
                  <dd>{idea.check.show}</dd>
                  <dt>Easier question</dt>
                  <dd>{idea.easy.show}</dd>
                  <dt>Answer</dt>
                  <dd>{idea.answer.show}</dd>
                  <dt>Counts as explained</dt>
                  <dd>{idea.counts}</dd>
                  <dt>Doesn’t count</dt>
                  <dd>{idea.not}</dd>
                </dl>
              </li>
            ))}
          </ol>
          <SecondReader found={result.made.second} />
          <Notes title="Facts left out" notes={result.made.leftOut} />
          <Notes title="Small things still there" notes={result.made.letThrough} />
          <Notes title="Sent back by our checks" notes={result.made.retried} />
        </>
      )}
      {!step && total > 0 && (
        <p>
          <b>{seconds(total)} in all.</b>{" "}
          <button type="button" onClick={share}>
            {copied ? "Copied" : "Send results"}
          </button>
        </p>
      )}
      {read && (
        <details>
          <summary>The words Document AI read</summary>
          <p className="read">{read.text || "None"}</p>
        </details>
      )}

      <div className="bottom">
        <Photo label={step ? "Working…" : "Take a photo"} camera off={!!step} onPhoto={run} />
        {!step && <Photo label="Choose one" off={false} onPhoto={run} />}
      </div>
    </main>
  );
}
