import type { RefObject } from "react";
import type { Mouth } from "./Chiku";

export type MicState = "start" | "ready" | "listening" | "busy";

const BARS = [0.36, 0.68, 1, 0.6, 0.86, 0.45];
const VOICE = [0.4, 0.75, 1, 0.65, 0.35];
const LOUD: Record<Mouth, number> = { closed: 0.3, small: 0.55, round: 0.8, open: 1 };

export function MicButton({
  state,
  invite,
  fading,
  voice,
  label,
  onTap,
  barsRef,
}: {
  state: MicState;
  invite: boolean; // bounce, then send out a soft ring until it is tapped
  fading: boolean; // about to stop by itself
  voice: Mouth | null; // while Chiku speaks, the wave moves with his mouth
  label: string;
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
        <span className="voice" style={{ transform: `scaleY(${LOUD[voice]})` }} aria-hidden="true">
          {VOICE.map((h, i) => (
            <i key={i} style={{ height: `${h * 100}%` }} />
          ))}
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
      <span className="label">{label}</span>
    </button>
  );
}
