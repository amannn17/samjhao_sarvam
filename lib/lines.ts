// What Chiku says in every lesson. Anything about the topic itself is in the
// lesson file.
import type { Lesson, Line } from "../lessons/types.ts";
import type { Written } from "./languages.ts";
import type { Memory } from "./memory.ts";
import { openFact } from "./rules.ts";

export type Lines = Record<"firstStuck" | "stuck" | "tried" | "more" | "explain" | "again" | "tell" | "retry", Line> & {
  steer: Line[];
  // Only in translated languages: whole sentences for the ending, and what he says before a school-book word
  close?: Record<"all" | "none" | "some" | "once" | "later", string>;
  term?: string;
};

const hinglish: Lines = {
  // Before the hint
  firstStuck: { show: "Mujhe bhi nahi pata! Ek hint lete hain.", speak: "मुझे भी नहीं पता! एक hint लेते हैं।" },
  stuck: { show: "Koi baat nahi!", speak: "कोई बात नहीं!" },
  tried: { show: "Hmm, thoda aur!", speak: "हम्म, थोड़ा और!" }, // wrong, or only partly there
  more: { show: "Ek cheez aur!", speak: "एक चीज़ और!" }, // they have just explained another fact

  // Before he explains the whole topic
  explain: { show: "Chalo, poora samajhte hain. Dekho!", speak: "चलो, पूरा समझते हैं। देखो!" },

  // Before he goes back to one part of it
  again: { show: "Ruko, yeh wala phir se dekhte hain.", speak: "रुको, यह वाला फिर से देखते हैं।" },

  // Before he tells them an answer, and leaves the fact open
  tell: { show: "Koi baat nahi, main batata hoon.", speak: "कोई बात नहीं, मैं बताता हूँ।" },

  // Off topic
  steer: [
    { show: "Hehe, tum bhi na!", speak: "हेहे, तुम भी ना!" },
    { show: "Arre, mazaak chhodo na!", speak: "अरे, मज़ाक छोड़ो ना!" },
  ],

  // Trying an open fact again
  retry: { show: "Chalo, phir se dekhte hain!", speak: "चलो, फिर से देखते हैं!" },
};

const say = (text: string): Line => ({ show: text, speak: text });
const english: Lines = {
  firstStuck: say("I don't know either! Let's take a hint."),
  stuck: say("No problem!"),
  tried: say("Hmm, a bit more!"),
  more: say("One more thing!"),
  explain: say("Come, let's work it all out. Look!"),
  again: say("Wait, let's look at this one again."),
  tell: say("No problem, I'll tell you."),
  steer: [say("Hehe, you're so funny!"), say("Arre, stop joking!")],
  retry: say("Okay, let's look again!"),
};

export const LINES: Record<Written, Lines> = { "hi-IN": hinglish, "en-IN": english };

/** For a problem to solve. They are the same every time, so they can't hold an answer. */
type GuideLine = "opening" | "askedForAnswer" | "tried" | "stillStuck" | "finalAnswer" | "allDone" | "lastPage";
export const GUIDE: Record<Written, Record<GuideLine, Line>> = {
  "hi-IN": {
    opening: { show: "Yeh toh mujhe aata hi nahi! Pehle kya karna hai?", speak: "यह तो मुझे आता ही नहीं! पहले क्या करना है?" },
    askedForAnswer: { show: "Mujhe bhi nahi pata!", speak: "मुझे भी नहीं पता!" }, // then his next question
    tried: { show: "Achha, ek baat batao!", speak: "अच्छा, एक बात बताओ!" }, // never "a bit more", which would judge their answer
    stillStuck: { show: "Yeh wala teacher se poochte hain, phir mujhe sikhana!", speak: "यह वाला teacher से पूछते हैं, फिर मुझे सिखाना!" },
    finalAnswer: { show: "Achha! Kaise pata chalega ki sahi hai?", speak: "अच्छा! कैसे पता चलेगा कि सही है?" },
    allDone: { show: "Ab mujhe tareeka samajh aa gaya! Answer tum khud check karna.", speak: "अब मुझे तरीका समझ आ गया! Answer तुम खुद check करना।" },
    lastPage: { show: "Answer khud check karo.", speak: "Answer खुद check करो।" },
  },
  "en-IN": {
    opening: say("I don't know this one at all! What do we do first?"),
    askedForAnswer: say("I don't know either!"),
    tried: say("Okay, tell me one thing!"),
    stillStuck: say("Let's ask your teacher about this one, then you teach me!"),
    finalAnswer: say("Ooh! How can we tell if it's right?"),
    allDone: say("Now I get how to do it! Check the answer yourself."),
    lastPage: say("Check the answer yourself."),
  },
};

/** A translated lesson brings its own lines. */
export const linesOf = (lesson: Lesson): Lines => lesson.lines ?? LINES[lesson.language as Written];

export const join = (...parts: Line[]): Line => ({
  show: parts.map((p) => p.show).join(" "),
  speak: parts.map((p) => p.speak).join(" "),
});

const upper = (s: string) => s[0].toUpperCase() + s.slice(1);
const COUNT = [
  { show: "", speak: "" },
  { show: "Ek cheez", speak: "एक चीज़" },
  { show: "Do cheezein", speak: "दो चीज़ें" },
  { show: "Teen cheezein", speak: "तीन चीज़ें" },
  { show: "Chaar cheezein", speak: "चार चीज़ें" },
];

/** An honest ending: what he understood, what is still open, and an offer to try it again. */
export function closing(memory: Memory, lesson: Lesson, tired: boolean): Line {
  if (lesson.language === "en-IN") return say(closingEnglish(memory, lesson, tired));
  const open = openFact(memory);
  const { close } = linesOf(lesson);
  if (close) {
    if (!open) return say(close.all);
    const left = `${upper(lesson.ideas.find((i) => i.id === open.id)!.label.show.replace(/[?.।]+$/u, ""))}?`;
    if (memory.marks.every((m) => m.status !== "clear")) return say(`${close.none} ${left}`);
    return say(`${close.some} ${left} ${tired ? close.later : close.once}`);
  }
  if (!open)
    return {
      show: "Ab mujhe sab samajh aa gaya! Kitna achha samjhaya tumne. Main sabko bataunga!",
      speak: "अब मुझे सब समझ आ गया! कितना अच्छा समझाया तुमने। मैं सबको बताऊँगा!",
    };
  const label = (id: string) => lesson.ideas.find((i) => i.id === id)!.label;
  const baaki = label(open.id);
  const clear = memory.marks.filter((m) => m.status === "clear");

  if (!clear.length)
    return {
      show: `Aaj bahut socha hamne! Thoda break lete hain. Phir yahan se: ${baaki.show}?`,
      speak: `आज बहुत सोचा हमने! थोड़ा break लेते हैं। फिर यहाँ से: ${baaki.speak}?`,
    };
  const known = clear.length === 1 ? label(clear[0].id) : (COUNT[clear.length] ?? { show: "Kaafi kuch", speak: "काफ़ी कुछ" });
  return {
    show: `${upper(known.show)}, samajh aa gaya! Par ${baaki.show}, yeh baaki hai. ${tired ? "Break ke baad" : "Ek baar aur"} try karein?`,
    speak: `${known.speak}, समझ आ गया! पर ${baaki.speak}, यह बाकी है। ${tired ? "Break के बाद" : "एक बार और"} try करें?`,
  };
}

function closingEnglish(memory: Memory, lesson: Lesson, tired: boolean): string {
  const open = openFact(memory);
  if (!open) return "Now I get all of it! You explained it so well. I'm telling everyone!";
  const label = (id: string) => lesson.ideas.find((i) => i.id === id)!.label.show;
  const clear = memory.marks.filter((m) => m.status === "clear");
  if (!clear.length) return `We thought so hard today! Let's take a break. Next time, we start here: ${label(open.id)}?`;
  const known = clear.length === 1 ? label(clear[0].id) : `${["", "", "two", "three", "four"][clear.length] ?? "lots of"} things`;
  return `I get ${known}! But ${label(open.id)}, that's still left. Shall we try it ${tired ? "after a break" : "once more"}?`;
}
