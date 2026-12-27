// What Chiku says on the home screen. "show" is on screen, "speak" is read aloud.
import type { Line } from "../lessons/types.ts";
import type { Language } from "./languages.ts";

export type HomeLine =
  | "hello"
  | "back" // the next visit
  | "language"
  | "comfort" // the same question, if they said nothing or aren't feeling great
  | "cls"
  | "subject"
  | "topic"
  | "empty" // no lessons yet for that class and subject
  | "yes" // they chose a topic. The lesson's own opening question follows
  | "editLanguage"
  | "editClass"
  | "editSubject"
  | "again"; // he didn't understand the answer

const say = (text: string): Line => ({ show: text, speak: text });

export const HOME_LINES: Record<Language, Record<HomeLine, Line>> = {
  "hi-IN": {
    hello: { show: "Hello! Kaise ho?", speak: "Hello! कैसे हो?" },
    back: { show: "Arre, phir aa gaye! Aaj kya samjhaoge?", speak: "अरे, फिर आ गए! आज क्या समझाओगे?" },
    language: { show: "Main bhi mast! Kaunsi bhasha mein baat karein?", speak: "मैं भी मस्त! कौनसी भाषा में बात करें?" },
    comfort: { show: "Koi baat nahi! Kaunsi bhasha mein baat karein?", speak: "कोई बात नहीं! कौनसी भाषा में बात करें?" },
    cls: { show: "Theek hai! Tum kaunsi class mein ho?", speak: "ठीक है! तुम कौनसी class में हो?" },
    subject: { show: "Wah! Aur kaunsa subject?", speak: "वाह! और कौनसा subject?" },
    topic: { show: "Inmein se mujhe kya samjhaoge?", speak: "इनमें से मुझे क्या समझाओगे?" },
    empty: { show: "Yeh abhi mere paas nahi hai. Inmein se kuch samjhaoge?", speak: "यह अभी मेरे पास नहीं है। इनमें से कुछ समझाओगे?" },
    yes: { show: "Haan, yahi!", speak: "हाँ, यही!" },
    editLanguage: { show: "Achha, toh kaunsi bhasha?", speak: "अच्छा, तो कौनसी भाषा?" },
    editClass: { show: "Achha, toh kaunsi class?", speak: "अच्छा, तो कौनसी class?" },
    editSubject: { show: "Achha, toh kaunsa subject?", speak: "अच्छा, तो कौनसा subject?" },
    again: { show: "Hmm, yeh nahi mila. Tap karke chuno na!", speak: "हम्म, यह नहीं मिला। Tap करके चुनो ना!" },
  },
  "en-IN": {
    hello: say("Hello! How are you?"),
    back: say("You're back! What will you teach me today?"),
    language: say("I'm great too! Which language shall we talk in?"),
    comfort: say("That's okay! Which language shall we talk in?"),
    cls: say("Great! Which class are you in?"),
    subject: say("Wow! And which subject?"),
    topic: say("Which of these will you teach me?"),
    empty: say("I don't have that yet. Will you teach me one of these?"),
    yes: say("Yes, this one!"),
    editLanguage: say("Okay, so which language?"),
    editClass: say("Okay, so which class?"),
    editSubject: say("Okay, so which subject?"),
    again: say("Hmm, I can't find that. Tap one to choose!"),
  },
};
