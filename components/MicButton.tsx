import type { RefObject } from "react";
import type { Mouth } from "./Chiku";
import { Speaker } from "./SideButton";

export type MicState = "start" | "ready" | "listening" | "busy";

const BARS = [0.36, 0.68, 1, 0.6, 0.86, 0.45];
const LOUD: Record<Mouth, number> = { closed: 0.94, small: 1, round: 1.05, open: 1.1 };

/** Move the bars and the rings with the student's voice. "level" goes from 0 to 1. */
export function showLevel(bars: HTMLSpanElement | null, level: number) {
  if (!bars) return;
  bars.style.transform = `scaleY(${0.35 + 0.65 * level})`;
  bars.closest("button")!.style.setProperty("--loud", level.toFixed(2));
}

export function MicButton({
  state,
  invite,
  fading,
  voice,
  label,
  quiet,
  onTap,
  barsRef,
}: {
  state: MicState;
  invite: boolean; // bounce, then send out a soft ring until it is tapped
  fading: boolean; // about to stop by itself
  voice: Mouth | null; // while Chiku speaks, the speaker moves with his mouth
  label: string;
  quiet: boolean; // the button already shows that the mic is on, so only screen readers get the label
  onTap: () => void;
  barsRef: RefObject<HTMLSpanElement | null>;
}) {
  return (
    <button type="button" className={`mic ${state} ${invite ? "invite" : ""} ${fading ? "fading" : ""}`} disabled={state === "busy"} onClick={onTap}>
      <span className="disc">
      {state === "start" && (
        <svg width="44" height="44" viewBox="0 0 40 40" aria-hidden="true">
          <path
            d="M13 8 L31 20 L13 32 Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {state === "ready" && (
        <svg width="44" height="44" viewBox="0 0 40 40" aria-hidden="true">
          <rect x="14" y="3" width="12" height="20" rx="6" fill="currentColor" />
          <path
            d="M8 18 C8 34 32 34 32 18 M20 30 L20 37"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      )}
      {state === "listening" && (
        <span className="bars" ref={barsRef} aria-hidden="true">
          {BARS.map((h) => (
            <i key={h} style={{ height: `${h * 100}%` }} />
          ))}
        </span>
      )}
      {state === "busy" && voice && (
        <span className="voice" style={{ transform: `scale(${LOUD[voice]})` }}>
          <Speaker />
        </span>
      )}
      {state === "busy" && !voice && (
        <span className="wait-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      )}
      </span>
      <span className={`label ${quiet ? "quiet" : ""}`}>{label}</span>
    </button>
  );
}
