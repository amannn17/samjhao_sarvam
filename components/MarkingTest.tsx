"use client";

// Our fairness test: a person marks each new sample first, and only then sees what
// Prism and Sarvam-105B say about it, and about the ones from the first round.
import { useState } from "react";
import type { Results } from "@/app/api/marking-test/route";
import { samples, type Sample } from "@/lessons/samples";

const word = (yes: boolean | null) => (yes === null ? "no answer" : yes ? "yes" : "no");
const percent = (p: number) => `${Math.round(p * 100)}%`;

const isOld = (s: Sample) => s.person !== undefined;

export function MarkingTest() {
  const [mine, setMine] = useState<(boolean | null)[]>(() => samples.map((s) => s.person ?? null));
  const [data, setData] = useState<Results | null>(null);
  const [state, setState] = useState<"" | "busy" | "failed" | "copied">("");
  const left = mine.filter((m) => m === null).length;

  async function run() {
    setState("busy");
    try {
      const res = await fetch("/api/marking-test", { method: "POST" });
      if (!res.ok) throw new Error();
      setData(await res.json());
      setState("");
    } catch {
      setState("failed");
    }
  }

  const prismSays = (i: number) => {
    const p = data!.results[i].prism;
    if (p === null) return "no answer";
    return `${p >= data!.sureYes ? "yes" : p <= data!.sureNo ? "no" : "unsure"} (${percent(p)})`;
  };
  /** What Chiku goes by: Prism if it is sure, otherwise 105B. */
  const chiku = (i: number) => {
    const { prism, marker } = data!.results[i];
    if (prism !== null && prism >= data!.sureYes) return true;
    if (prism !== null && prism <= data!.sureNo) return false;
    return marker;
  };
  const total = samples.length;
  const old = samples.filter(isOld).length;
  const same = samples.map((_, i) => !!data && chiku(i) === mine[i]);
  const count = (from: number, to: number) => `${same.slice(from, to).filter(Boolean).length} of ${to - from}`;
  const score = old < total ? `Old: ${count(0, old)} · New: ${count(old, total)}` : count(0, total);
  const marker = (i: number) => {
    const { marker, refused } = data!.results[i];
    return refused && !marker ? `yes, but refused: ${refused}` : word(marker);
  };

  const copy = async () => {
    const rows = samples.map(
      (s, i) => `${i + 1}. ${s.said} | me: ${word(mine[i])} | Prism: ${prismSays(i)} | 105B: ${marker(i)}`,
    );
    await navigator.clipboard.writeText([...rows, `Agreed: ${score}`].join("\n")).then(() => setState("copied"), () => {});
  };

  return (
    <main className="test">
      <h1>Does Chiku mark fairly?</h1>
      <p>
        For each answer: does it explain the fact above it?{" "}
        {old < total
          ? `Mark the ${total - old} new ones, then see what Sarvam says.${old ? ` Your marks for the first ${old} come back with the results.` : ""}`
          : `A person has marked all ${total}. See if Sarvam agrees today.`}
      </p>
      <ol>
        {samples.map((s, i) =>
          isOld(s) && old < total && !data ? null : (
            <li key={i}>
              <small>{s.about}</small>
              <p>“{s.said}”</p>
              <div role="group" aria-label={`Answer ${i + 1}`}>
                {[true, false].map((yes) => (
                  <button
                    key={String(yes)}
                    type="button"
                    aria-pressed={mine[i] === yes}
                    disabled={!!data || state === "busy"}
                    onClick={() => setMine(mine.map((m, j) => (j === i ? yes : m)))}
                  >
                    {yes ? "Yes" : "No"}
                  </button>
                ))}
              </div>
              {data && (
                <p className={same[i] ? "same" : "differs"}>
                  Prism: {prismSays(i)} · 105B: {marker(i)}
                  <br />
                  <b>{same[i] ? "Chiku agrees with you" : `Chiku would say ${word(chiku(i))}`}</b>
                </p>
              )}
            </li>
          ),
        )}
      </ol>
      <div className="bottom" role="status">
        {data ? (
          <>
            <b>
              Chiku agrees with you
              <br />
              {score}
            </b>
            <button type="button" onClick={copy}>
              {state === "copied" ? "Copied" : "Copy results"}
            </button>
          </>
        ) : (
          <button type="button" disabled={left > 0 || state === "busy"} onClick={run}>
            {state === "busy" ? "Asking Sarvam…" : left ? `${left} left to mark` : state === "failed" ? "It failed. Try again" : "See what Sarvam says"}
          </button>
        )}
      </div>
    </main>
  );
}
