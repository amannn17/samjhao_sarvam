// Everything about teaching from a photo of your own book: what Chiku says, and the words on the
// screen. Only in Hinglish and English, because Sarvam writes these lessons in those two.
import type { Line } from "../lessons/types.ts";
import type { Written } from "./languages.ts";

export const PHOTO = "photo"; // the lesson's name in requests, instead of one of ours

export type PhotoLine = "photo-ask" | "photo-reading" | "photo-unclear" | "photo-other" | "photo-failed" | "photo-yes";

const say = (text: string): Line => ({ show: text, speak: text });

export const PHOTO_LINES: Record<Written, Record<PhotoLine, Line>> = {
  "hi-IN": {
    "photo-ask": { show: "Ek page dikhao na! Sirf page ki photo, kisi insaan ki nahi.", speak: "एक page दिखाओ ना! सिर्फ़ page की photo, किसी इंसान की नहीं।" },
    "photo-reading": { show: "Ruko, dekhne do... yeh kaunsa page hai?", speak: "रुको, देखने दो... यह कौनसा page है?" },
    "photo-unclear": { show: "Theek se dikh nahi raha! Roshni mein ek aur photo lo na?", speak: "ठीक से दिख नहीं रहा! रोशनी में एक और photo लो ना?" },
    "photo-other": { show: "Yeh toh padhai ka page nahi lagta! Kitaab dikhao na?", speak: "यह तो पढ़ाई का page नहीं लगता! किताब दिखाओ ना?" },
    "photo-failed": { show: "Yeh page samajhne mein atak gaya. Phir se photo lein?", speak: "यह page समझने में अटक गया। फिर से photo लें?" },
    "photo-yes": { show: "Achha!", speak: "अच्छा!" }, // the lesson's own opening question follows
  },
  "en-IN": {
    "photo-ask": say("Show me one page! Only the page, please, with no people in the photo."),
    "photo-reading": say("Wait, let me look... which page is this?"),
    "photo-unclear": say("I can't see it properly! Can you take one more, in good light?"),
    "photo-other": say("This doesn't look like a school page! Can you show me your book?"),
    "photo-failed": say("I got stuck on this page. Shall we take the photo again?"),
    "photo-yes": say("Okay!"),
  },
};

const hinglish = {
  row: "Apni kitaab se sikhao",
  rowNote: "Ek page ki photo lo",
  experiment: "Experimental",
  tip: "Page seedha rakho, achhi roshni mein.",
  yours: "Tumhara page",
  take: "Photo lo",
  gallery: "Gallery se",
  topics: "Aur topics",
  reading: "Chiku page padh raha hai…",
  slow: "Thoda aur ruko, Chiku soch raha hai…",
  cancel: "Rehne do",
  byAI: "Yeh lesson AI ne page se banaya hai. Kuch galat lage toh kitaab dekho.",
  again: "Kuch atak gaya. Phir se photo lo.",
  checkAnswer: "Answer khud check karo.",
};
const english: typeof hinglish = {
  row: "Teach from your book",
  rowNote: "Take a photo of one page",
  experiment: "Experimental",
  tip: "Keep the page flat, in good light.",
  yours: "Your page",
  take: "Take a photo",
  gallery: "From gallery",
  topics: "Other topics",
  reading: "Chiku is reading the page…",
  slow: "A little longer, Chiku is thinking…",
  cancel: "Cancel",
  byAI: "AI made this lesson from your page. If something looks wrong, check your book.",
  again: "Something got stuck. Take the photo again.",
  checkAnswer: "Check the answer yourself.",
};
export const PHOTO_WORDS: Record<Written, typeof hinglish> = { "hi-IN": hinglish, "en-IN": english };
