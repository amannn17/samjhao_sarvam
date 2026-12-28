// What Chiku sticks in his notebook once he understands all of a topic: its character. It is only
// ever earned: a topic without one shows nothing, so there is no empty space to fill.
import { useEffect } from "react";
import { Character } from "./Character";
import type { Topic } from "@/lessons/syllabus";
import { effects } from "@/lib/effects";

const LANDS_MS = 1080; // after the last page has turned. The same as in globals.css

export function Sticker({ topic, label }: { topic: Topic; label: string }) {
  useEffect(() => {
    const timer = setTimeout(effects.sticker, LANDS_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <span className="sticky landing" role="img" aria-label={label}>
      <Character topic={topic} />
    </span>
  );
}
