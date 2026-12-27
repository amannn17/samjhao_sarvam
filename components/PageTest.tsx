"use client";

// EXPERIMENT, for us and not for students: photograph a textbook page and see the lesson that
// Sarvam makes from it, with how long each step took. Nothing else in the app links here.
import { useEffect, useRef, useState } from "react";
import type { Read, Sent, Written105B } from "@/app/api/page-test/route";
import type { Written } from "@/lib/languages";
import type { NoLesson } from "@/lib/pageLesson";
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

const STEPS = { send: "Sending the photo", read: "Document AI is reading the page", write: "Sarvam-105B is writing the lesson" };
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
  few_words: "There were too few words on this page.",
  not_a_lesson: "Sarvam says this page has nothing to explain in words.",
  failed_checks: "Our checks turned this lesson down twice, so Chiku would ask for another page.",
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
  const copy = () => {
    const all = { seconds: Object.fromEntries(Object.entries(times).map(([k, ms]) => [k, +(ms / 1000).toFixed(1)])), problem, tags: read?.tags, page: read?.text, result };
    navigator.clipboard.writeText(JSON.stringify(all, null, 1)).then(() => setCopied(true), () => {});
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

      {result && "made" in result && lesson && (
        <>
          <h2>{lesson.title}</h2>
          <p>Chiku starts: “{lesson.opening.show}”</p>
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
                  <dd>“{result.made.quotes[idea.id]}”</dd>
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
          {result.made.retried.length > 0 && (
            <details>
              <summary>Sent back by our checks, then fixed: {result.made.retried.length}</summary>
              {result.made.retried.map((r, i) => <p key={i}>{r}</p>)}
            </details>
          )}
        </>
      )}
      {!step && total > 0 && (
        <p>
          <b>{seconds(total)} in all.</b>{" "}
          <button type="button" onClick={copy}>
            {copied ? "Copied" : "Copy results"}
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
