import type { Lesson } from "./types.ts";

// See fixed-deposit.ts for how "show" and "speak" are written. A fraction such as 3/4 is
// read aloud as "teen bata chaar".
//
// The facts and the key terms were checked on 27 December 2026 against NCERT's Class 6 Maths
// book, Ganita Prakash, chapter 7, "Fractions": https://ncert.nic.in/textbook/pdf/fegp107.pdf
// The book shows what the two numbers mean with examples. The wording of those two facts is ours.
export const fractions: Lesson = {
  title: "Fractions",
  language: "hi-IN",
  invite: "Mujhe fractions samajhne hain. Sikhaoge?",
  avoid: "Do not teach other maths, such as adding fractions, percentages or decimals.",

  // Leave out answer words such as "barabar".
  listenFor: ["fraction", "fractions", "roti", "रोटी", "pizza", "aadha", "आधा", "tukda", "टुकड़ा", "Chiku", "pata nahi"],

  opening: {
    show: "Fraction kya hota hai? Samjhao na!",
    speak: "Fraction क्या होता है? समझाओ ना!",
  },

  layout: "parts",

  ideas: [
    {
      id: "equal",
      label: { show: "tukde kaise hone chahiye", speak: "टुकड़े कैसे होने चाहिए" },
      term: {
        name: "Fractional unit",
        words: ["fractional unit", "unit fraction"],
        heard: ["fractional units", "unit fractions", "फ्रैक्शनल यूनिट", "यूनिट फ्रैक्शन"],
        line: { show: "Aise ek barabar hisse ko fractional unit kehte hain.", speak: "ऐसे एक बराबर हिस्से को fractional unit कहते हैं।" },
      },
      fact: "The parts of a fraction must be equal.",
      counts: "Says that the parts are equal, the same size or shared fairly, or that a piece isn't a half or a fourth if the pieces are different sizes.",
      not: "Only says that something is cut into pieces or shared, not that the pieces are equal. Or says that pieces of different sizes are fine.",
      curious: "whether any piece of a roti can be called half",
      hint: {
        show: "Ek roti, hum dono. Tumne bada tukda le liya, toh main kya bolunga?",
        speak: "एक रोटी, हम दोनों। तुमने बड़ा टुकड़ा ले लिया, तो मैं क्या बोलूँगा?",
      },
      tell: {
        show: "Ek roti ko 4 barabar hisson mein kaato. Har hissa ek fractional unit hai.",
        speak: "एक रोटी को चार बराबर हिस्सों में काटो। हर हिस्सा एक fractional unit है।",
      },
      sketch: [{ whole: 4, label: "4 barabar hisse" }],
      check: {
        show: "Pizza ke do tukde hue, ek bada, ek chhota. Chhota wala aadha kyun nahi?",
        speak: "Pizza के दो टुकड़े हुए, एक बड़ा, एक छोटा। छोटा वाला आधा क्यों नहीं?",
      },
      easy: {
        show: "Drawing ke chaaron tukdon mein kya same hai?",
        speak: "Drawing के चारों टुकड़ों में क्या same है?",
      },
      answer: {
        show: "Aadha tabhi hota hai, jab dono tukde barabar hon.",
        speak: "आधा तभी होता है, जब दोनों टुकड़े बराबर हों।",
      },
    },
    {
      id: "bottom",
      label: { show: "neeche wala number kya batata hai", speak: "नीचे वाला number क्या बताता है" },
      term: {
        name: "Denominator",
        // Not "har", its Hindi name, because that also means "every"
        words: ["denominator"],
        heard: ["denominators", "डिनॉमिनेटर", "डिनोमिनेटर", "डेनोमिनेटर", "डेनॉमिनेटर"],
        line: { show: "Neeche wale number ko denominator kehte hain.", speak: "नीचे वाले number को denominator कहते हैं।" },
      },
      fact: "The bottom number of a fraction tells how many equal parts the whole is cut into.",
      counts: "Says that the bottom number is the total number of parts or pieces, or picks the right bottom number for an example.",
      not: "Only says that there is a number at the bottom, or reads out a fraction. Or says that the bottom number is how many parts were taken, eaten or left.",
      curious: "where the bottom number in a fraction comes from",
      hint: {
        show: "3/4 mein neeche 4 hai. Roti kaatte waqt yeh 4 kahan se aaya?",
        speak: "तीन बटा चार में नीचे चार है। रोटी काटते वक़्त यह चार कहाँ से आया?",
      },
      tell: {
        show: "Neeche ka 4, yaani roti ke kul 4 barabar hisse. Yeh denominator hai.",
        speak: "नीचे का चार, यानी रोटी के कुल चार बराबर हिस्से। यह denominator है।",
      },
      sketch: [{ number: "4", at: "bottom", label: "kul hisse" }],
      check: {
        show: "Chocolate ke 8 tukde hain, maine 1 khaya. Neeche kya likhun, aur kyun?",
        speak: "Chocolate के आठ टुकड़े हैं, मैंने एक खाया। नीचे क्या लिखूँ, और क्यों?",
      },
      easy: {
        show: "Drawing mein neeche 4 kyun likha maine?",
        speak: "Drawing में नीचे चार क्यों लिखा मैंने?",
      },
      answer: {
        show: "Neeche 8, kyunki chocolate ke kul 8 barabar tukde hain.",
        speak: "नीचे आठ, क्योंकि chocolate के कुल आठ बराबर टुकड़े हैं।",
      },
    },
    {
      id: "top",
      label: { show: "upar wala number kya batata hai", speak: "ऊपर वाला number क्या बताता है" },
      term: {
        name: "Numerator",
        words: ["numerator"],
        heard: ["numerators", "न्यूमरेटर", "न्यूमेरेटर", "न्युमरेटर"],
        line: { show: "Upar wale number ko numerator kehte hain.", speak: "ऊपर वाले number को numerator कहते हैं।" },
      },
      fact: "The top number of a fraction tells how many of the parts we mean.",
      counts: "Says that the top number is how many parts were taken, eaten, coloured or meant, or picks the right top number for an example.",
      not: "Only says that there is a number on top, or reads out a fraction. Or says that the top number is the total number of parts.",
      curious: "what the top number in a fraction is counting",
      hint: {
        show: "Tumne 3/4 roti khayi, mere liye ek tukda bacha. Toh upar 3 kyun?",
        speak: "तुमने तीन बटा चार रोटी खाई, मेरे लिए एक टुकड़ा बचा। तो ऊपर तीन क्यों?",
      },
      tell: {
        show: "Upar ka 3, yaani humne 3 hisse liye. Yeh numerator hai.",
        speak: "ऊपर का तीन, यानी हमने तीन हिस्से लिए। यह numerator है।",
      },
      sketch: [
        { take: 3, red: true },
        { number: "3", at: "top", label: "liye", red: true },
      ],
      check: {
        show: "Pizza ke 6 tukde hue, maine 5 khaye. Upar kya likhun, aur kyun?",
        speak: "Pizza के छह टुकड़े हुए, मैंने पाँच खाए। ऊपर क्या लिखूँ, और क्यों?",
      },
      easy: {
        show: "Drawing mein laal tukde kitne hain, aur woh number kahan likha hai?",
        speak: "Drawing में लाल टुकड़े कितने हैं, और वो number कहाँ लिखा है?",
      },
      answer: {
        show: "Upar 5, kyunki maine 5 tukde khaye. Yaani 5/6.",
        speak: "ऊपर पाँच, क्योंकि मैंने पाँच टुकड़े खाए। यानी पाँच बटा छह।",
      },
    },
    {
      id: "smaller",
      label: { show: "zyada tukde karo toh kya hota hai", speak: "ज़्यादा टुकड़े करो तो क्या होता है" },
      fact: "The more equal parts something is cut into, the smaller each part is.",
      counts: "Says that more pieces or more people means a smaller share, or that a fraction such as 1/8 is smaller than 1/4.",
      not: "Only says that there are more pieces. Or says that 1/8 is bigger than 1/4 because 8 is the bigger number, or that the size stays the same.",
      curious: "what happens to each share when more friends come to eat the same roti",
      hint: {
        show: "Ek roti 2 logon mein baanti, phir 4 mein. Har hissa kaisa hoga?",
        speak: "एक रोटी दो लोगों में बाँटी, फिर चार में। हर हिस्सा कैसा होगा?",
      },
      tell: {
        show: "Zyada hisse karo, toh har hissa chhota. Isliye 1/4, 1/2 se chhota hai.",
        speak: "ज़्यादा हिस्से करो, तो हर हिस्सा छोटा। इसलिए एक बटा चार, एक बटा दो से छोटा है।",
      },
      sketch: [
        { whole: 2, taken: 1, label: "1/2", red: true },
        { text: ">" },
        { whole: 4, taken: 1, label: "1/4", red: true },
      ],
      check: {
        show: "Dost bola, 1/8 pizza 1/4 se bada hai. Tum kya bologe, aur kyun?",
        speak: "दोस्त बोला, एक बटा आठ pizza एक बटा चार से बड़ा है। तुम क्या बोलोगे, और क्यों?",
      },
      easy: {
        show: "Do chhoti rotiyon mein bada laal tukda kiska hai, aur kyun?",
        speak: "दो छोटी रोटियों में बड़ा लाल टुकड़ा किसका है, और क्यों?",
      },
      answer: {
        show: "1/8 chhota hai. Zyada tukde karne par har tukda chhota ho jaata hai.",
        speak: "एक बटा आठ छोटा है। ज़्यादा टुकड़े करने पर हर टुकड़ा छोटा हो जाता है।",
      },
    },
  ],

  giveaways: [
    ["barabar", "equal", "ek jaise", "ek jaisa", "बराबर", "एक जैसे", "एक जैसा"],
    ["denominator", "kul", "total", "कुल"],
    ["numerator"],
    ["chhota hoga", "chhota hota", "chhote honge", "chhota ho", "kam milega", "smaller", "छोटा होगा", "छोटा होता", "छोटे होंगे", "छोटा हो", "कम मिलेगा"],
    ["fractional unit"],
  ],
};
