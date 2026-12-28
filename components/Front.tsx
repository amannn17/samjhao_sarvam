"use client";

import { useLayoutEffect, useState } from "react";
import { HomeScreen } from "./HomeScreen";
import { Story } from "./story/Story";
import type { Written } from "@/lib/languages";
import type { Part } from "@/lib/layouts";
import type { Screen } from "@/lib/local";
import { player } from "@/lib/player";
import { isKnown, readProfile, wantsHomepage } from "@/lib/profile";
import { wakeMeter } from "@/lib/recorder";

/** The homepage first, then the app in the same page, so that Chiku can speak at once. */
export function Front({ written, drawing }: { written: Record<Written, Screen>; drawing: Part[][] }) {
  const [inside, setInside] = useState(false);

  // A returning student goes straight to the topics
  useLayoutEffect(() => {
    if (isKnown(readProfile()) && !wantsHomepage()) setInside(true);
  }, []);

  function enter() {
    player.unlock();
    wakeMeter();
    history.replaceState(null, "", "/start"); // so that a reload stays in the app
    setInside(true);
  }

  return inside ? <HomeScreen written={written} awake /> : <Story drawing={drawing} onEnter={enter} />;
}
