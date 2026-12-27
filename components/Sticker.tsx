// What Chiku sticks beside a topic once he understands all of it. It is only ever
// earned: a topic without one shows nothing, so there is no empty space to fill.
import { useEffect } from "react";
import { effects } from "@/lib/effects";
import { ICONS, type Icon } from "@/lib/icons";

const LANDS_MS = 1080; // after the last page has turned. The same as in globals.css

export function Sticker({ icon, label, landing = false }: { icon: Icon; label: string; landing?: boolean }) {
  useEffect(() => {
    if (!landing) return;
    const timer = setTimeout(effects.sticker, LANDS_MS);
    return () => clearTimeout(timer);
  }, [landing]);

  const { w, h, d } = ICONS[icon];
  const size = 40 / Math.hypot(w, h);
  return (
    <svg className={`sticky ${landing ? "landing" : ""}`} viewBox="-32 -32 64 64" role="img" aria-label={label}>
      <circle r="30" fill="#ffffff" />
      <circle r="25.5" fill="#ffc928" />
      <path d={d} transform={`scale(${size})`} fill="none" stroke="#1c3fb0" strokeWidth={2.8 / size} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
