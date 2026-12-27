// The lessons in English. The key facts, what counts for each, and the icons come from the
// Hinglish lesson, so that both languages are marked in the same way. Only the words are new.
import { fixedDeposit } from "./fixed-deposit.ts";
import type { Idea, Lesson, Line } from "./types.ts";
import { waterCycle } from "./water-cycle.ts";

/** In English, he says exactly what is on screen. */
const say = (text: string): Line => ({ show: text, speak: text });

type Words = {
  label: string;
  term?: string; // how he says the school-book word
  hint: string;
  tell: string;
  check: string;
  easy: string;
  answer: string;
  drawing: string[]; // the words in this part of the drawing, in order
};

function translate(lesson: Lesson, words: Record<string, Words>): Idea[] {
  return lesson.ideas.map((idea) => {
    const w = words[idea.id];
    const drawing = [...w.drawing];
    return {
      ...idea,
      label: say(w.label),
      term: idea.term && { ...idea.term, line: say(w.term!) },
      hint: say(w.hint),
      tell: say(w.tell),
      check: say(w.check),
      easy: say(w.easy),
      answer: say(w.answer),
      sketch: idea.sketch.map((piece) =>
        "text" in piece ? { ...piece, text: drawing.shift()! } : "icon" in piece && piece.label ? { ...piece, label: drawing.shift()! } : piece,
      ),
    };
  });
}

export const fixedDepositEnglish: Lesson = {
  ...fixedDeposit,
  language: "en-IN",
  invite: "I want to understand FDs. Will you teach me?",
  listenFor: ["FD", "fixed deposit", "bank", "savings account", "piggy bank", "Chiku"],
  opening: say("What's an FD? Tell me, please!"),
  ideas: translate(fixedDeposit, {
    time: {
      label: "how long the money stays",
      term: "That fixed time is called the fixed period.",
      hint: "A library book goes back in two weeks. And money in an FD?",
      tell: "You give the bank your money for a fixed period. Say, 1 year.",
      check: "Say I put a hundred rupees in an FD today. What happens next?",
      easy: "Why did I draw a clock in the picture?",
      answer: "My hundred rupees stay with the bank for 1 year. Then I get them back.",
      drawing: ["You", "Bank", "1 year"],
    },
    extra: {
      label: "what you get in return",
      term: "That extra money is called interest.",
      hint: "The bank uses that money for its own work. What do you get?",
      tell: "When the time is up, you get your money back, plus a little extra. That's interest.",
      check: "My mum made an FD. When time's up, what does she get, and why?",
      easy: "Who gives me the red coin, and why?",
      answer: "Mum gets her own money, and a little extra, because the bank used it for its work.",
      drawing: ["Back:", "+", "a bit extra"],
    },
    early: {
      label: "what happens if you take it out early",
      term: "The money they cut is called a penalty.",
      hint: "Leave a race halfway, no full prize. And if you break an FD halfway?",
      tell: "Take it out early, and you usually get less extra. That cut is called a penalty.",
      check: "My FD is for a year. What if I take it out halfway?",
      easy: "What happened in the line with the cross?",
      answer: "You usually get your money, but less extra. Some FDs can't be opened early at all.",
      drawing: ["Too early", "less extra"],
    },
  }),
  giveaways: [
    ["interest"],
    ["extra", "more money"],
    ["fixed time", "fixed period", "set time"],
    ["penalty", "less money"],
  ],
};

export const waterCycleEnglish: Lesson = {
  ...waterCycle,
  language: "en-IN",
  invite: "I want to understand the water cycle. Will you teach me?",
  listenFor: ["water cycle", "water", "sun", "cloud", "rain", "Chiku"],
  opening: say("What's the water cycle? Tell me, please!"),
  ideas: translate(waterCycle, {
    up: {
      label: "where water goes in the sun",
      term: "Water turning into vapour is called evaporation.",
      hint: "Something rises from hot tea. What happens to water in the sun?",
      tell: "The sun turns water into vapour, and it rises. That's evaporation.",
      check: "Wet clothes dried in the sun. Where did their water go?",
      easy: "In my drawing, what's going up from the water?",
      answer: "It turned into vapour and went into the air. It isn't gone!",
      drawing: ["Sun and water"],
    },
    cloud: {
      label: "how clouds are made",
      term: "Vapour turning into drops is called condensation.",
      hint: "A fridge bottle gets wet on the outside. So what happens in the sky?",
      tell: "Up high it's cold, so vapour turns into tiny drops. That's condensation, and that's a cloud.",
      check: "A cloud touched me on a mountain. Why did my hand get wet?",
      easy: "What are the little dots inside the cloud?",
      answer: "A cloud is made of tiny drops of water. That's why my hand got wet.",
      drawing: ["Cold air"],
    },
    rain: {
      label: "when rain falls",
      hint: "Keep filling a bag, and one day you let go. And a cloud?",
      tell: "The drops join and grow. When they get heavy, they fall as rain.",
      check: "There are small white clouds today, but no rain. Why?",
      easy: "In my drawing, why did the water fall from the cloud?",
      answer: "The drops are still small and light. When they join and get heavy, they'll fall.",
      drawing: ["Heavy drops"],
    },
    back: {
      label: "where rain water goes next",
      hint: "Street water flows off and collects somewhere. Then the sun comes out, so?",
      tell: "Rivers carry the water back to the sea. Then the sun again, and round it goes!",
      check: "Could today's rain water have been rain before? How?",
      easy: "In my drawing, why does the red arrow go back?",
      answer: "Yes! The same water goes up again and again, and comes back as rain.",
      drawing: ["River"],
    },
  }),
  giveaways: [
    ["vapour", "vapor", "steam", "gas", "evaporation", "condensation"],
    ["cold", "cool", "cools"],
    ["drop", "drops", "droplets"],
    ["heavy"],
    ["river", "rivers", "sea", "ocean", "lake"],
  ],
};
