// The topics on the home screen. Every student sees all of them, whatever their class, because
// there are only a few so far. We still note where each belongs. Chapter names were checked on
// 26 December 2026 against NCERT's own PDFs:
// - Class 7 Social Science, Exploring Society Part 2: https://ncert.nic.in/textbook/pdf/gees2ps.pdf
// - Class 6 Science, Curiosity: https://ncert.nic.in/textbook/pdf/fecu1ps.pdf
// - Class 6 Maths, Ganita Prakash: https://ncert.nic.in/textbook/pdf/fegp1ps.pdf (27 December)
import type { Icon } from "../lib/icons.ts";
import type { Written } from "../lib/languages.ts";

export const CLASSES = [6, 7, 8, 9, 10, 11, 12];
export const SUBJECTS = ["Social Science", "Science", "Maths", "English", "Hindi"] as const;
export type Subject = (typeof SUBJECTS)[number];

export type Topic = {
  chapter: string;
  lesson: {
    name: string; // as in lessons/index.ts
    question: Record<Written, string>;
    sticker: Icon; // what Chiku sticks beside it once he understands
    heard: RegExp; // what a student may say to choose it, in lower case without punctuation
  };
};

export const SYLLABUS: { cls: number; subject: Subject; topics: Topic[] }[] = [
  {
    cls: 7,
    subject: "Social Science",
    topics: [
      {
        chapter: "Banks and the Magic of Finance",
        lesson: {
          name: "fixed-deposit",
          question: { "hi-IN": "FD kya hota hai?", "en-IN": "What's an FD?" },
          sticker: "bank",
          heard: /\b(f ?d|ef ?di|fix(ed)?|deposit|banks?|finance|pais[ae]|money)\b|एफ ?डी|बैंक|बँक|पैस|ব্যাংক|ব্যাঙ্ক|টাকা|બેંક|પૈસ|ਬੈਂਕ|ਪੈਸ|வங்கி|பேங்க்|பணம்|బ్యాంక|డబ్బు|ಬ್ಯಾಂಕ|ಹಣ|ബാങ്ക|പണം|ବ୍ୟାଙ୍କ|ଟଙ୍କା/,
        },
      },
    ],
  },
  {
    cls: 6,
    subject: "Science",
    topics: [
      {
        chapter: "A Journey through States of Water",
        lesson: {
          name: "water-cycle",
          question: { "hi-IN": "Water cycle kya hota hai?", "en-IN": "What's the water cycle?" },
          sticker: "rain",
          heard: /\b(water|cycle|pa+ni|ba+rish|rain|ba+dal|clouds?)\b|पानी|पाणी|बारिश|पाऊस|वाटर|वॉटर|জল|পানি|বৃষ্টি|પાણી|વરસાદ|ਪਾਣੀ|ਮੀਂਹ|தண்ணீர்|நீர்|மழை|నీ(రు|ళ్|టి)|వర్షం|ನೀರ|ಮಳೆ|വെള്ള|മഴ|ପାଣି|ବର୍ଷା/,
        },
      },
    ],
  },
  {
    cls: 6,
    subject: "Maths",
    topics: [
      {
        chapter: "Fractions",
        lesson: {
          name: "fractions",
          question: { "hi-IN": "Fraction kya hota hai?", "en-IN": "What's a fraction?" },
          sticker: "roti",
          heard: /\b(fra(c|k)(tion|shan)s?|bhinn?|roti|pizza|half|a+dh[aei])\b|फ्र[ैेॅ]क्शन|भिन्न|अपूर्णांक|रोटी|ভগ্নাংশ|ফ্র্যাকশন|અપૂર્ણાંક|ફ્રેક્શન|ਭਿੰਨ|ਫਰੈਕਸ਼ਨ|பின்ன|భిన్న|ಭಿನ್ನ|ഭിന്ന|ଭଗ୍ନାଂଶ/,
        },
      },
    ],
  },
];

/** Every topic, with where it belongs. */
export const TOPICS = SYLLABUS.flatMap(({ cls, subject, topics }) => topics.map((topic) => ({ cls, subject, topic })));

/** All of them, with the chosen subject first. */
export const topicsFor = (subject?: Subject) => [...TOPICS].sort((a, b) => Number(b.subject === subject) - Number(a.subject === subject));

export const stickerFor = (lesson: string): Icon | undefined => TOPICS.find((t) => t.topic.lesson.name === lesson)?.topic.lesson.sticker;
