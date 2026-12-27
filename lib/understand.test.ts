import assert from "node:assert/strict";
import { test } from "node:test";
import { lessons } from "../lessons/index.ts";
import { TOPICS, topicsFor } from "../lessons/syllabus.ts";
import { hearClass, hearLanguage, hearSubject, hearTopic, needsHelp, soundsLow } from "./understand.ts";

const each = <T>(hear: (said: string) => T, answers: [string, T][]) => {
  for (const [said, meant] of answers) assert.equal(hear(said), meant, said);
};

test("the language", () =>
  each(hearLanguage, [
    ["Hinglish mein", "hi-IN"],
    ["Hindi.", "hi-IN"],
    ["Hindi aur English dono", "hi-IN"],
    ["Angrezi mein baat karte hain", "en-IN"],
    ["English please!", "en-IN"],
    ["Marathi", "mr-IN"],
    ["Tamil mein", "ta-IN"],
    ["Bangla", "bn-IN"],
    ["Hindi nahi, Odia", "od-IN"],
    ["ਪੰਜਾਬੀ", "pa-IN"],
    ["French", null],
    ["Pata nahi", null],
  ]));

test("the class, in digits or words, and never the student's age", () =>
  each(hearClass, [
    ["Main saatvi class mein hoon", 7],
    ["Saatvin", 7],
    ["satvi", 7],
    ["Class 7.", 7],
    ["7th B", 7],
    ["I'm in seventh", 7],
    ["chhathi mein", 6],
    ["chhathvin", 6],
    ["Class six", 6],
    ["Aathvi class", 8],
    ["aathvin", 8],
    ["Nauvi", 9],
    ["navi class", 9],
    ["dasvi mein", 10],
    ["Gyarahvi", 11],
    ["gyaarahvin", 11],
    ["Barahvi", 12],
    ["Saatvi, nahi, aathvi", 8],
    ["Class 7 mein, 12 saal ka hoon", 7],
    ["सातवीं कक्षा", 7],
    ["७", 7],
    ["ஏழாம் வகுப்பு", 7],
    ["வகுப்பு ௮", 8],
    ["ষষ্ঠ শ্রেণি", 6],
    ["ছয়", 6],
    ["సిక్స్ కాదు, ఆరో తరగతి", 6],
    ["ಹನ್ನೆರಡನೇ ತರಗತಿ", 12],
    ["പത്താം ക്ലാസ്", 10],
    ["मी सातवीत आहे", 7],
    ["ધોરણ છ છે", 6],
    ["ਅੱਠਵੀਂ", 8],
    ["ସପ୍ତମ ଶ୍ରେଣୀ", 7],
    ["Paanchvi", null],
    ["Main school jaata hoon", null],
    ["Mera naam bada hai aur main theek hoon", null],
  ]));

test("the subject", () =>
  each(hearSubject, [
    ["Social Science", "Social Science"],
    ["SST", "Social Science"],
    ["samajik vigyan", "Social Science"],
    ["Science wala", "Science"],
    ["Social science nahi, science", "Science"],
    ["vigyan", "Science"],
    ["Maths", "Maths"],
    ["ganit padhna hai", "Maths"],
    ["Hindi", "Hindi"],
    ["சமூக அறிவியல்", "Social Science"],
    ["அறிவியல்", "Science"],
    ["সামাজিক বিজ্ঞান", "Social Science"],
    ["ਗਣਿਤ", "Maths"],
    ["Sanskrit", null],
  ]));

test("the topic, whatever the class", () => {
  const topics = topicsFor("Social Science").map((t) => t.topic);
  const name = (said: string) => hearTopic(said, topics)?.lesson.name ?? null;
  each(name, [
    ["FD wala topic", "fixed-deposit"],
    ["F.D.", "fixed-deposit"],
    ["fixed deposit", "fixed-deposit"],
    ["pehla wala", "fixed-deposit"],
    ["doosra", "water-cycle"],
    ["paani wala", "water-cycle"],
    ["fractions", "fractions"],
    ["India, a home to many", null],
  ]);
  // The chosen subject comes first, and nothing is left out
  assert.equal(topicsFor("Maths")[0].topic.lesson.name, "fractions");
  assert.equal(topicsFor("Hindi").length, TOPICS.length);
});

test("how they feel", () => {
  for (const said of ["Main theek nahi hoon", "Thoda thak gaya", "I'm sad", "bimar hoon"]) assert.ok(soundsLow(said), said);
  for (const said of ["Main theek hoon, tum kaise ho?", "Badhiya!", "I'm good"]) assert.ok(!soundsLow(said), said);
  for (const said of ["Mujhe marna chahta hoon", "I want to die", "Papa mujhe roz maarte hain"]) assert.ok(needsHelp(said), said);
  for (const said of ["Mast hoon", "Main theek hoon", "Mar gaya garmi se"]) assert.ok(!needsHelp(said), said);
});

test("every topic has its lesson in every language", () => {
  for (const all of Object.values(lessons)) {
    for (const { topic } of TOPICS) assert.ok(all[topic.lesson.name]);
    assert.equal(Object.keys(all).length, TOPICS.length);
  }
});
