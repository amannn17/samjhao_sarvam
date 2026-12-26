import type { Lesson } from "./types.ts";

// Everything Chiku says that is not written live by the model sits here,
// so the wording can be edited without touching the app.
//
// "show" is what appears on screen (Hinglish).
// "speak" is what the voice reads. Hindi words must be in Devanagari and
// English words in English letters, or the pronunciation suffers.
//
// The three facts were checked on 26 December 2026 against:
// - RBI's directions on deposits: https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12825
// - NCFE's banking guide: https://ncfe.org.in/faqs/banking/
//
// The key terms are the words in school books:
// - "fixed period" and "interest": NCERT Social Science, Class 7 Part 2, chapter 8, "Banks and the
//   Magic of Finance"
// - "penalty": the CBSE and NCFE Financial Education Workbook, Class 7. NCERT doesn't cover this fact.
export const fixedDeposit: Lesson = {
  title: "Fixed deposit",
  language: "hi-IN",

  // Under his name on the start screen.
  invite: "Mujhe FD samajhna hai. Sikhaoge?",

  // Extra care that this topic needs.
  avoid: "Do not name banks, quote rates or suggest what to do with money.",

  // Words that Saaras should expect to hear. Leave out answer words such as
  // "interest", so it never hears one that the student didn't say.
  listenFor: ["FD", "fixed deposit", "bank", "savings account", "gullak", "गुल्लक", "Chiku", "pata nahi"],

  // Chiku says this first, as soon as the student taps "Shuru karo".
  opening: {
    show: "FD kya hota hai? Samjhao na!",
    speak: "FD क्या होता है? समझाओ ना!",
  },

  layout: "steps",

  // The key facts, in order. Explaining all of them means that the student gets the topic.
  ideas: [
    {
      id: "time",
      label: { show: "paise kab tak rakhte hain", speak: "पैसे कब तक रखते हैं" },
      term: {
        name: "Fixed period",
        words: ["fixed period"],
        line: { show: "Is tay time ko fixed period kehte hain.", speak: "इस तय time को fixed period कहते हैं।" },
      },
      fact: "You give a bank a sum of money for a fixed length of time.",
      counts: "Says the money stays with the bank for a set time. An example such as one year counts.",
      not: "Only says that money is kept in a bank, or is vague about the time. Says an FD is money you put in and take out whenever you like, as its normal use.",
      curious: "how this is different from keeping money in a gullak at home",
      hint: {
        show: "Dost ko kitaab di, mahine baad lautana. Bank ko paise diye, toh wapas kab?",
        speak: "दोस्त को किताब दी, महीने बाद लौटाना। Bank को पैसे दिए, तो वापस कब?",
      },
      tell: {
        show: "Tum bank ko paise dete ho, ek fixed period ke liye. Jaise 1 saal.",
        speak: "तुम bank को पैसे देते हो, एक fixed period के लिए। जैसे एक साल।",
      },
      sketch: [
        { icon: "person", label: "Tum" },
        { arrow: "coin" },
        { icon: "bank", label: "Bank" },
        { icon: "clock", label: "1 saal" },
      ],
      check: {
        show: "Maan lo maine aaj sau rupaye FD mein daale. Ab aage kya hoga?",
        speak: "मान लो मैंने आज सौ रुपये FD में डाले। अब आगे क्या होगा?",
      },
      easy: {
        show: "Drawing mein ghadi kyun banayi maine?",
        speak: "Drawing में घड़ी क्यों बनाई मैंने?",
      },
      answer: {
        show: "Mere sau rupaye 1 saal bank ke paas rahenge. Phir wapas milenge.",
        speak: "मेरे सौ रुपये एक साल bank के पास रहेंगे। फिर वापस मिलेंगे।",
      },
    },
    {
      id: "extra",
      label: { show: "badle mein kya milta hai", speak: "बदले में क्या मिलता है" },
      term: {
        name: "Interest",
        words: ["interest", "byaj", "byaaj", "ब्याज"],
        line: { show: "Is extra paise ko interest kehte hain.", speak: "इस extra पैसे को interest कहते हैं।" },
      },
      fact: "The bank pays you extra, called interest, because it can use the money in that time.",
      counts: "Says you get back more than you put in, or that the bank adds money. The reason is not needed.",
      not: "Only says there is some benefit, or says the word interest without what it means. Says you pay the bank extra, or that you get back only what you put in.",
      curious: "what the person gets out of leaving their money there",
      hint: {
        show: "Bank un paison se apna kaam karta hai. Toh badle mein tumhe kya dega?",
        speak: "Bank उन पैसों से अपना काम करता है। तो बदले में तुम्हें क्या देगा?",
      },
      tell: {
        show: "Time poora hone par paise wapas milte hain, thode extra ke saath. Ise interest kehte hain.",
        speak: "Time पूरा होने पर पैसे वापस मिलते हैं, थोड़े extra के साथ। इसे interest कहते हैं।",
      },
      sketch: [
        { text: "Wapas:" },
        { icon: "coin" },
        { text: "+", red: true },
        { icon: "coin", red: true },
        { text: "thoda extra", red: true },
      ],
      check: {
        show: "Meri mummy ne FD karayi. Time poora hone par unhe kya milega, aur kyun?",
        speak: "मेरी मम्मी ने FD कराई। Time पूरा होने पर उन्हें क्या मिलेगा, और क्यों?",
      },
      easy: {
        show: "Laal wala sikka mujhe kaun dega, aur kyun?",
        speak: "लाल वाला सिक्का मुझे कौन देगा, और क्यों?",
      },
      answer: {
        show: "Mummy ko apne paise milenge, aur thode extra bhi. Kyunki bank ne unse apna kaam kiya.",
        speak: "मम्मी को अपने पैसे मिलेंगे, और थोड़े extra भी। क्योंकि bank ने उनसे अपना काम किया।",
      },
    },
    {
      id: "early",
      label: { show: "beech mein nikaala toh kya hota hai", speak: "बीच में निकाला तो क्या होता है" },
      term: {
        name: "Penalty",
        words: ["penalty"],
        line: { show: "Jo paise kat jaate hain, use penalty kehte hain.", speak: "जो पैसे कट जाते हैं, उसे penalty कहते हैं।" },
      },
      fact: "Taking the money out early is often possible but usually reduces what you earn. Some FDs do not allow it.",
      counts: "Says that taking it out early means you earn less, or that some FDs do not let you.",
      not: "Only says that you can, or that you should not, without what happens. Says you lose all your money, or that taking it out early changes nothing.",
      curious: "what happens if the person suddenly needs their money before it is time",
      hint: {
        show: "Race beech mein chhodi, toh poora inaam nahi. FD beech mein todi toh?",
        speak: "Race बीच में छोड़ी, तो पूरा इनाम नहीं। FD बीच में तोड़ी तो?",
      },
      tell: {
        show: "Beech mein nikaalo, toh aksar extra kam milta hai. Ise penalty kehte hain.",
        speak: "बीच में निकालो, तो अक्सर extra कम मिलता है। इसे penalty कहते हैं।",
      },
      sketch: [
        { text: "Beech mein", red: true },
        { arrow: null, red: true },
        { icon: "cross", red: true },
        { icon: "coin" },
        { text: "extra kam", red: true },
      ],
      check: {
        show: "Meri FD ek saal ki hai. Chhe mahine mein hi paise nikaal loon, toh?",
        speak: "मेरी FD एक साल की है। छह महीने में ही पैसे निकाल लूँ, तो?",
      },
      easy: {
        show: "Is cross wali line mein kya hua?",
        speak: "इस cross वाली line में क्या हुआ?",
      },
      answer: {
        show: "Aksar paise mil jaate hain, par extra kam. Kuch FD mein beech mein nikaal hi nahi sakte.",
        speak: "अक्सर पैसे मिल जाते हैं, पर extra कम। कुछ FD में बीच में निकाल ही नहीं सकते।",
      },
    },
  ],

  // Chiku must not say these unless the student said them first,
  // because they would hand over the answer.
  giveaways: [
    ["interest", "byaj", "byaaj", "ब्याज"],
    ["extra", "zyada paise", "zyada paisa", "ज़्यादा पैसे", "ज्यादा पैसे"],
    ["fixed time", "fixed period", "fixed samay", "tay samay", "तय समय"],
    ["penalty", "kam paise", "kam milega", "kam milenge", "कम पैसे", "कम मिलेगा", "कम मिलेंगे"],
  ],
};
