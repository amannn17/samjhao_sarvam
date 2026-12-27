// The words on the screen: buttons, tips and problems. What Chiku says aloud is
// in lib/lines.ts, lib/homeLines.ts and the lessons.
import type { Subject } from "../lessons/syllabus.ts";
import type { Written } from "./languages.ts";

const subjects: Record<Subject, string> = { "Social Science": "Social Science", Science: "Science", Maths: "Maths", English: "English", Hindi: "Hindi" };

const hinglish = {
  // The home screen
  volume: "Chiku awaaz se baat karega. Volume badha lo!",
  fields: { language: "Bhasha", cls: "Class", subject: "Subject", topic: "Topic" },
  subjects,
  change: "Badlo",
  sayOrPick: "Bolo, ya yahan se chuno.",
  sayTopic: "Topic bolo, ya copy mein tap karo.",
  justSay: "Bolo, main sun raha hoon.",
  pick: "Tap karke chuno",
  skip: "Aage badho",
  soon: "Jaldi aa raha hai",
  noTopics: "Iske topics jaldi aa rahe hain. Abhi yeh khule hain:",
  teach: "Chiku ko samjhao",
  sayAnswer: "Tap karke bolo",
  otherTopics: "Aur topics",

  // The talk screen
  notebook: "Chiku ki copy",
  close: "Band karo",
  hello: "Hi! Main Chiku.",
  micTip: "Mic khul raha hai. Phone pooche toh allow karo.",
  yourTurn: "Ab tum batao. Apne words mein.",
  // Shown at the end. Never a score.
  allClear: "Tumne Chiku ko sab samjha diya!",
  stillOpen: "Copy mein jahan ? hai, woh abhi baaki hai.",
  listeningTip: "Sun raha hoon. Aaram se bolo.",
  dontKnow: "Pata nahi",
  explain: "Samjha do",
  hintComing: "Hint milega",
  understood: "Samajh aa gaya",
  sendAgain: "Phir se bhejo",
  hearAgain: "Phir se suno",
  startAgain: "Shuru se",

  // On the big round button
  start: "Shuru karo",
  greeting: "Chiku aa raha hai",
  ready: "Tap karke samjhao",
  openingMic: "Mic khul raha hai",
  listening: "Ho gaya? Tap karo",
  sending: "Bas? Bhej raha hoon…",
  hurry: "Bas 5 second aur…",
  thinking: "Chiku soch raha hai",
  reacting: "Chiku likh raha hai",
  speaking: "Chiku bol raha hai",
  tryAgain: "Haan, try karte hain",
  teachAgain: "Phir se samjhao",
  stopped: "Khel ruk gaya hai",

  problems: {
    not_started: "Aaram se socho. Ready ho toh tap karo.",
    silent: "Kuch sunai nahi diya. Mic ke paas aake phir se bolo?",
    mic_blocked: "Mic band hai. Browser ki settings mein mic allow karo, phir tap karo.",
    mic_missing: "Koi mic nahi mila. Sound settings mein mic check karo, phir tap karo.",
    mic_busy: "Mic khul nahi raha. Doosre app ya call band karke phir tap karo.",
    mic_unsupported: "Is browser mein mic nahi chalta. Link ko Chrome ya Safari mein kholo.",
    offline: "Internet chala gaya. Wapas aaye toh phir se bhejo.",
    busy: "Chiku abhi thoda busy hai. Ek minute baad phir se bhejo.",
    limit: "Chiku abhi thoda busy hai. Kuch minute baad phir se bhejo.",
    no_key: "Setup baaki hai: SARVAM_API_KEY jodo, phir redeploy karo.",
    bad_key: "Sarvam key kaam nahi kar rahi. SARVAM_API_KEY check karo.",
    failed: "Kuch atak gaya. Tumhari baat yaad hai, phir se bhejo.",
    no_voice: "Awaaz nahi aayi, par Chiku ka sawaal upar likha hai.",
    sound_blocked: "Awaaz nahi chali. “Phir se suno” dabao.",
    not_heard: "Theek se sun nahi paaya. Phir se bolo, ya tap karke chuno.", // home screen only
  },
};

export type Words = typeof hinglish;

const english: Words = {
  volume: "Chiku talks out loud. Turn up the volume!",
  fields: { language: "Language", cls: "Class", subject: "Subject", topic: "Topic" },
  subjects,
  change: "Change",
  sayOrPick: "Say it, or pick one here.",
  sayTopic: "Say a topic, or tap one in the notebook.",
  justSay: "Go on, I'm listening.",
  pick: "Tap to choose",
  skip: "Skip",
  soon: "Coming soon",
  noTopics: "Topics for this are coming soon. These are open now:",
  teach: "Teach Chiku",
  sayAnswer: "Tap to speak",
  otherTopics: "More topics",

  notebook: "Chiku's notebook",
  close: "Close",
  hello: "Hi! I'm Chiku.",
  micTip: "The mic is opening. If your phone asks, allow it.",
  yourTurn: "Your turn. Use your own words.",
  allClear: "You explained all of it to Chiku!",
  stillOpen: "Anything with a ? in the notebook is still left.",
  listeningTip: "I'm listening. Take your time.",
  dontKnow: "I don't know",
  explain: "Explain it",
  hintComing: "You'll get a hint",
  understood: "Understood",
  sendAgain: "Send again",
  hearAgain: "Hear again",
  startAgain: "Start over",

  start: "Start",
  greeting: "Chiku is coming",
  ready: "Tap to explain",
  openingMic: "Opening the mic",
  listening: "Done? Tap here",
  sending: "Done? Sending…",
  hurry: "5 more seconds…",
  thinking: "Chiku is thinking",
  reacting: "Chiku is writing",
  speaking: "Chiku is talking",
  tryAgain: "Yes, let's try",
  teachAgain: "Teach it again",
  stopped: "The game has stopped",

  problems: {
    not_started: "Take your time. Tap when you're ready.",
    silent: "I couldn't hear anything. Come closer to the mic and try again?",
    mic_blocked: "The mic is off. Allow it in your browser's settings, then tap.",
    mic_missing: "No mic found. Check your sound settings, then tap.",
    mic_busy: "The mic won't open. Close other apps or calls, then tap.",
    mic_unsupported: "The mic doesn't work in this browser. Open the link in Chrome or Safari.",
    offline: "The internet is gone. When it's back, send again.",
    busy: "Chiku is a bit busy. Send again in a minute.",
    limit: "Chiku is a bit busy. Send again in a few minutes.",
    no_key: "Setup isn't finished: add SARVAM_API_KEY, then redeploy.",
    bad_key: "The Sarvam key isn't working. Check SARVAM_API_KEY.",
    failed: "Something got stuck. Your answer is safe, so send it again.",
    no_voice: "There was no sound, but Chiku's question is written above.",
    sound_blocked: "The sound didn't play. Tap “Hear again”.",
    not_heard: "I couldn't hear that properly. Say it again, or tap to choose.",
  },
};

export const WORDS: Record<Written, Words> = { "hi-IN": hinglish, "en-IN": english };

/** Advice for a problem, whatever its name. */
export const problem = (words: Words, code: string) =>
  Object.hasOwn(words.problems, code) ? words.problems[code as keyof Words["problems"]] : words.problems.failed;
