"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { dragged, ENOUGH } from "@/lib/mark";

const TAP = 8; // pixels. Less than this is a tap

/** Lies over Chiku's hair. Drag the "?" up into a "!", or tap it. Letting go too early lets it curl back. */
export function QuestionMark({ label, className, onGrab, onTurn, onDone }: { label: string; className: string; onGrab?: () => void; onTurn: (done: number) => void; onDone: () => void }) {
  const from = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false); // so that the click after a drag doesn't count again
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const far = (e: PointerEvent) => dragged(e.clientX - from.current!.x, e.clientY - from.current!.y);

  function curlBack(done: number) {
    onTurn(done < 0.02 ? 0 : done);
    if (done >= 0.02) frame.current = requestAnimationFrame(() => curlBack(done * 0.78));
  }

  function letGo(e: PointerEvent) {
    if (!from.current) return;
    const done = far(e);
    from.current = null;
    if (moved.current && done >= ENOUGH && e.type === "pointerup") onDone();
    else curlBack(done);
  }

  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      onPointerDown={(e) => {
        cancelAnimationFrame(frame.current);
        from.current = { x: e.clientX, y: e.clientY };
        moved.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
        onGrab?.();
      }}
      onPointerMove={(e) => {
        if (!from.current) return;
        if (Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > TAP) moved.current = true;
        onTurn(far(e));
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onClick={() => !moved.current && onDone()}
    />
  );
}
