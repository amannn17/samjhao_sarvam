// What Chiku says in every lesson. Anything about the topic itself is in the
// lesson file.
import type { Lesson, Line } from "../lessons/types.ts";
import type { Memory } from "./memory.ts";
import { openIdea } from "./rules.ts";

export const LINES = {
  // Before a hint
  firstStuck: {
    show: "Mujhe bhi nahi pata! Do hint lete hain, phir jawab dekhenge.",
    speak: "मुझे भी नहीं पता! दो hint लेते हैं, फिर जवाब देखेंगे।",
  },
  stuck: { show: "Koi baat nahi, aise socho!", speak: "कोई बात नहीं, ऐसे सोचो!" },
  wrong: { show: "Hmm, yeh mere dimaag mein baitha nahi. Ek hint lete hain!", speak: "हम्म, यह मेरे दिमाग में बैठा नहीं। एक hint लेते हैं!" },
  second: { show: "Achha, ek aur hint!", speak: "अच्छा, एक और hint!" },

  // Before he reads out the answer
  answer: { show: "Ruko, kitaab mein mil gaya! Suno…", speak: "रुको, किताब में मिल गया! सुनो…" },

  // When an idea is left open
  leave: {
    show: "Yeh wala thoda mushkil hai. Copy mein ? laga deta hoon, baad mein dekhenge.",
    speak: "यह वाला थोड़ा मुश्किल है। Copy में question mark लगा देता हूँ, बाद में देखेंगे।",
  },

  // Off topic
  steer: [
    { show: "Hehe, tum bhi na!", speak: "हेहे, तुम भी ना!" },
    { show: "Arre, mazaak chhodo na!", speak: "अरे, मज़ाक छोड़ो ना!" },
  ],

  // Trying an open idea again
  retry: { show: "Chalo, phir se dekhte hain!", speak: "चलो, फिर से देखते हैं!" },
} satisfies Record<string, Line | Line[]>;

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
  const open = openIdea(memory);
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
