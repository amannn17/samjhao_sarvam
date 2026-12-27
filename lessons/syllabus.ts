// The topics on the home screen, by class and subject. Chapter names were checked on
// 26 December 2026 against NCERT's own PDFs:
// - Class 7 Social Science, Exploring Society Part 2: https://ncert.nic.in/textbook/pdf/gees2ps.pdf
// - Class 6 Science, Curiosity: https://ncert.nic.in/textbook/pdf/fecu1ps.pdf
// A topic opens once it has a lesson. The others say that they are coming soon.
import type { Language } from "../lib/languages.ts";

export const CLASSES = [6, 7, 8, 9, 10, 11, 12];
export const SUBJECTS = ["Social Science", "Science", "Maths", "English", "Hindi"] as const;
export type Subject = (typeof SUBJECTS)[number];

export type Topic = {
  chapter: string;
  lesson?: {
    name: string; // as in lessons/index.ts
    question: Record<Language, string>;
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
          heard: /\b(f ?d|ef ?di|fix(ed)?|deposit|banks?|finance|pais[ae]|money)\b|एफ ?डी|बैंक|पैस/,
        },
      },
      { chapter: "India, a Home to Many" },
      { chapter: "The State, the Government, and You" },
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
          heard: /\b(water|cycle|pa+ni|ba+rish|rain|ba+dal|clouds?)\b|पानी|बारिश|वाटर|वॉटर/,
        },
      },
      { chapter: "Exploring Magnets" },
      { chapter: "Temperature and its Measurement" },
    ],
  },
];

export const topicsFor = (cls?: number, subject?: Subject): Topic[] =>
  SYLLABUS.find((s) => s.cls === cls && s.subject === subject)?.topics ?? [];

/** Every topic that has a lesson, with where it belongs. */
export const OPEN_TOPICS = SYLLABUS.flatMap(({ cls, subject, topics }) =>
  topics.filter((t) => t.lesson).map((topic) => ({ cls, subject, topic })),
);
