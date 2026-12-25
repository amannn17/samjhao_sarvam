import type { Lesson } from "./types.ts";

// Everything Chiku says that is not written live by the model sits here,
// so the wording can be edited without touching the app.
//
// "show" is what appears on screen (Hinglish).
// "speak" is what the voice reads. Hindi words must be in Devanagari and
// English words in English letters, or the pronunciation suffers.
export const fixedDeposit: Lesson = {
  title: "Fixed deposit",
  language: "hi-IN",

  // Chiku says this first, as soon as the student taps "Shuru karo".
  opening: {
    show: "FD kya hota hai? Samjhao na!",
    speak: "FD क्या होता है? समझाओ ना!",
  },

  // Things Chiku can be curious about. These are questions, never answers.
  curiousAbout: [
    "why someone would use a bank for this and not a gullak at home",
    "how long the money stays there, and who decides that",
    "what the person gets out of leaving the money there",
    "what happens if they need the money early",
  ],

  // Chiku must not say these unless the student said them first,
  // because they would hand over the answer.
  giveaways: [
    ["interest", "byaj", "byaaj", "ब्याज"],
    ["extra", "zyada paise", "zyada paisa", "ज़्यादा पैसे", "ज्यादा पैसे"],
    ["fixed time", "fixed samay", "tay samay", "तय समय"],
  ],

  // The "Pata nahi" button.
  dontKnow: {
    show: "Mujhe bhi nahi pata! Chalo saath mein sochte hain. Tum paise kahan rakhte ho? Gullak mein?",
    speak: "मुझे भी नहीं पता! चलो साथ में सोचते हैं। तुम पैसे कहाँ रखते हो? गुल्लक में?",
  },

  // Used if the model's question breaks Chiku's rules twice in a row.
  backup: {
    show: "Achha! Ek baar aur batao na, asli mein hota kya hai?",
    speak: "अच्छा! एक बार और बताओ ना, असली में होता क्या है?",
  },
};
