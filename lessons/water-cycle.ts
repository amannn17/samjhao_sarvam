import type { Lesson } from "./types.ts";

// See fixed-deposit.ts for how "show" and "speak" are written.
//
// The four facts and the key terms were checked on 26 December 2026 against NCERT's Class 6 Science
// book, Curiosity, chapter 8, "A Journey through States of Water":
// https://ncert.nic.in/textbook/pdf/fecu108.pdf
export const waterCycle: Lesson = {
  title: "Water cycle",
  language: "hi-IN",
  invite: "Mujhe water cycle samajhna hai. Sikhaoge?",
  avoid: "Do not make up facts or numbers about water or the weather.",

  // Leave out answer words such as "bhaap".
  listenFor: ["water cycle", "paani", "पानी", "dhoop", "धूप", "baadal", "बादल", "baarish", "बारिश", "Chiku", "pata nahi"],

  opening: {
    show: "Water cycle kya hota hai? Samjhao na!",
    speak: "Water cycle क्या होता है? समझाओ ना!",
  },

  layout: "cycle",

  ideas: [
    {
      id: "up",
      label: { show: "dhoop mein paani kahan jaata hai", speak: "धूप में पानी कहाँ जाता है" },
      term: {
        name: "Evaporation",
        words: ["evaporation", "evaporate", "vashpikaran", "वाष्पीकरण"],
        line: { show: "Paani ke bhaap banne ko evaporation kehte hain.", speak: "पानी के भाप बनने को evaporation कहते हैं।" },
      },
      fact: "Heat from the sun turns water into vapour, which rises into the air. The water does not disappear.",
      counts: "Says the water becomes vapour, steam or gas, or that it goes up into the air. An example such as drying clothes counts if it says where the water goes.",
      not: "Only says that the sun heats water or that things dry, without where the water goes. Says the water is finished or gone for ever, or that it only happens when water boils.",
      curious: "where the water goes when wet things dry in the sun",
      hint: {
        show: "Garam chai se kuch upar uthta hai. Dhoop mein paani ka kya hoga?",
        speak: "गरम चाय से कुछ ऊपर उठता है। धूप में पानी का क्या होगा?",
      },
      tell: {
        show: "Dhoop se paani bhaap banke upar uthta hai. Ise evaporation kehte hain.",
        speak: "धूप से पानी भाप बनके ऊपर उठता है। इसे evaporation कहते हैं।",
      },
      sketch: [{ icon: "sun", red: true }, { icon: "sea" }, { text: "Dhoop aur paani" }, { arrow: "steam" }],
      check: {
        show: "Geele kapde dhoop mein sookh gaye. Unka paani kahan gaya?",
        speak: "गीले कपड़े धूप में सूख गए। उनका पानी कहाँ गया?",
      },
      easy: {
        show: "Drawing mein paani se upar kya jaa raha hai?",
        speak: "Drawing में पानी से ऊपर क्या जा रहा है?",
      },
      answer: {
        show: "Kapdon ka paani bhaap banke hawa mein chala gaya. Khatam nahi hua!",
        speak: "कपड़ों का पानी भाप बनके हवा में चला गया। ख़त्म नहीं हुआ!",
      },
    },
    {
      id: "cloud",
      label: { show: "baadal kaise bante hain", speak: "बादल कैसे बनते हैं" },
      term: {
        name: "Condensation",
        words: ["condensation", "condense", "sanghanan", "संघनन"],
        line: { show: "Bhaap ke boond banne ko condensation kehte hain.", speak: "भाप के बूँद बनने को condensation कहते हैं।" },
      },
      fact: "High up the air is cool, so the vapour turns into tiny drops of water. Many of them together make a cloud.",
      counts: "Says the vapour cools high up, or that it turns back into small drops, and that this makes clouds.",
      not: "Only says that water goes up and becomes a cloud, without the cooling or the drops. Says clouds are smoke or cotton, or that heat high up makes them.",
      curious: "what a cloud is really made of",
      hint: {
        show: "Fridge ki bottle bahar se geeli ho jaati hai. Toh aasmaan mein kya hoga?",
        speak: "Fridge की bottle बाहर से गीली हो जाती है। तो आसमान में क्या होगा?",
      },
      tell: {
        show: "Upar thand mein bhaap se nanhi boondein banti hain. Yeh condensation hai, aur yahi baadal hai.",
        speak: "ऊपर ठंड में भाप से नन्ही बूँदें बनती हैं। यह condensation है, और यही बादल है।",
      },
      sketch: [{ icon: "cloud" }, { text: "Thandi hawa", red: true }],
      check: {
        show: "Pahaad par baadal mujhe chhookar gaya. Mera haath geela kyun ho gaya?",
        speak: "पहाड़ पर बादल मुझे छूकर गया। मेरा हाथ गीला क्यों हो गया?",
      },
      easy: {
        show: "Drawing mein baadal ke andar chhote dots kya hain?",
        speak: "Drawing में बादल के अंदर छोटे dots क्या हैं?",
      },
      answer: {
        show: "Baadal paani ki nanhi boondon se bana hai. Isliye haath geela hua.",
        speak: "बादल पानी की नन्ही बूँदों से बना है। इसलिए हाथ गीला हुआ।",
      },
    },
    {
      id: "rain",
      label: { show: "baarish kab girti hai", speak: "बारिश कब गिरती है" },
      fact: "The tiny drops join into bigger ones. When they get too heavy, they fall as rain.",
      counts: "Says the drops join, grow or get heavy, and so they fall.",
      not: "Only says that rain comes from clouds, without why it falls. Says it rains because clouds crash into each other or tear open.",
      curious: "why it does not rain every time there are clouds",
      hint: {
        show: "Thaila bharte jao, toh ek waqt haath se chhoot jaata hai. Baadal mein?",
        speak: "थैला भरते जाओ, तो एक वक़्त हाथ से छूट जाता है। बादल में?",
      },
      tell: {
        show: "Boondein judkar badi hoti hain. Bhaari hui, toh baarish bankar girti hain.",
        speak: "बूँदें जुड़कर बड़ी होती हैं। भारी हुईं, तो बारिश बनकर गिरती हैं।",
      },
      sketch: [{ icon: "rain" }, { text: "Bhaari boondein", red: true }],
      check: {
        show: "Aaj chhote safed baadal hain, par baarish nahi. Aisa kyun?",
        speak: "आज छोटे सफ़ेद बादल हैं, पर बारिश नहीं। ऐसा क्यों?",
      },
      easy: {
        show: "Drawing mein baadal se paani neeche kyun gira?",
        speak: "Drawing में बादल से पानी नीचे क्यों गिरा?",
      },
      answer: {
        show: "Abhi boondein chhoti aur halki hain. Judkar bhaari hongi, tab girengi.",
        speak: "अभी बूँदें छोटी और हल्की हैं। जुड़कर भारी होंगी, तब गिरेंगी।",
      },
    },
    {
      id: "back",
      label: { show: "baarish ka paani phir kahan jaata hai", speak: "बारिश का पानी फिर कहाँ जाता है" },
      fact: "Rain water flows back to rivers, lakes, the ground and the sea, and then goes up again. It keeps going round.",
      counts: "Says the water goes back to a river, lake, sea or the ground and that it can rise again, or says in any words that it all repeats.",
      not: "Only says that the water falls on the ground or flows away. Says rain water is used up, or that every rain is made of brand new water.",
      curious: "what happens to all the water after it has rained",
      hint: {
        show: "Gali ka paani behkar kahin jama hota hai. Wahan phir dhoop nikli, toh?",
        speak: "गली का पानी बहकर कहीं जमा होता है। वहाँ फिर धूप निकली, तो?",
      },
      tell: {
        show: "Paani nadiyon se samundar mein lautta hai. Phir dhoop, aur wahi chakkar!",
        speak: "पानी नदियों से समुंदर में लौटता है। फिर धूप, और वही चक्कर!",
      },
      sketch: [{ icon: "river" }, { text: "Nadi" }, { arrow: null, red: true }],
      check: {
        show: "Aaj ki baarish ka paani, kya pehle bhi kabhi baarish bana hoga? Kaise?",
        speak: "आज की बारिश का पानी, क्या पहले भी कभी बारिश बना होगा? कैसे?",
      },
      easy: {
        show: "Drawing mein laal teer wapas kyun jaata hai?",
        speak: "Drawing में लाल तीर वापस क्यों जाता है?",
      },
      answer: {
        show: "Haan! Wahi paani baar baar upar jaata hai, aur baarish bankar lautta hai.",
        speak: "हाँ! वही पानी बार बार ऊपर जाता है, और बारिश बनकर लौटता है।",
      },
    },
  ],

  giveaways: [
    ["bhaap", "bhap", "vapour", "vapor", "steam", "evaporation", "condensation", "भाप"],
    ["thanda", "thandi", "thande", "thandak", "ठंडा", "ठंडी", "ठंडे", "ठंडक"],
    ["boond", "boondein", "boonden", "boondon", "drops", "बूँद", "बूंद", "बूँदें", "बूंदें", "बूँदों", "बूंदों"],
    ["bhaari", "heavy", "भारी"],
    ["nadi", "nadiyon", "river", "samundar", "sea", "नदी", "नदियों", "समुंदर", "समुद्र"],
  ],
};
