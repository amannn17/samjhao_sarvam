// What Chiku says before a lesson. "show" is on screen, "speak" is read aloud.
import type { Line } from "../lessons/types.ts";
import type { Written } from "./languages.ts";

export type HomeLine =
  | "wake" // his "?" became a "!"
  | "language"
  | "name"
  | "topic"
  | "back" // the next visit
  | "next"; // after a lesson

/** The lines that start with the student's name, if he knows it. */
export const WITH_NAME: HomeLine[] = ["topic", "back"];

const say = (text: string): Line => ({ show: text, speak: text });

export const HOME_LINES: Record<Written, Record<HomeLine, Line>> = {
  "hi-IN": {
    wake: { show: "Mujhe kuch samajh nahi aata! Tum samjhaoge?", speak: "मुझे कुछ समझ नहीं आता! तुम समझाओगे?" },
    language: { show: "Kaunsi bhasha mein baat karein?", speak: "कौनसी भाषा में बात करें?" },
    name: { show: "Main tumhe kya bulaun?", speak: "मैं तुम्हें क्या बुलाऊँ?" },
    topic: { show: "Mujhe kya samjhaoge?", speak: "मुझे क्या समझाओगे?" },
    back: { show: "Aaj kya samjhaoge?", speak: "आज क्या समझाओगे?" },
    next: { show: "Ab kya samjhaoge?", speak: "अब क्या समझाओगे?" },
  },
  "en-IN": {
    wake: say("I don't get anything! Will you teach me?"),
    language: say("Which language shall we talk in?"),
    name: say("What should I call you?"),
    topic: say("What will you teach me?"),
    back: say("What will you teach me today?"),
    next: say("What will you teach me now?"),
  },
};
