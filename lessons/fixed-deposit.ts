import type { Lesson } from "./types.ts";

// Everything Chiku says that is not written live by the model sits here,
// so the wording can be edited without touching the app.
//
// "show" is what appears on screen (Hinglish).
// "speak" is what the voice reads. Hindi words must be in Devanagari and
// English words in English letters, or the pronunciation suffers.
//
// The four ideas were checked on 26 December 2026 against:
// - RBI's directions on deposits: https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12825
// - NCFE's banking guide: https://ncfe.org.in/faqs/banking/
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

  // The lines of Chiku's notebook, in order.
  ideas: [
    {
      id: "time",
      label: { show: "paise kab tak rakhte hain", speak: "पैसे कब तक रखते हैं" },
      idea: "You give a bank a sum of money for a fixed length of time.",
      clear: "Says the money stays with the bank for a set time. An example such as one year counts.",
      shaky: "Only says that money is kept in a bank, or is vague about the time.",
      mistakes: "Says an FD is money you put in and take out whenever you like, as its normal use.",
      curious: "how this is different from keeping money in a gullak at home",
      hint: {
        show: "Dost ko kitaab di, mahine baad lautana. Bank ko paise diye, toh wapas kab?",
        speak: "दोस्त को किताब दी, महीने बाद लौटाना। Bank को पैसे दिए, तो वापस कब?",
      },
      tell: {
        show: "Tum bank ko paise dete ho, ek tay time ke liye. Jaise 1 saal.",
        speak: "तुम bank को पैसे देते हो, एक तय time के लिए। जैसे एक साल।",
      },
      sketch: [
        { icon: "person", x: 36, y: 108, label: "Tum" },
        { icon: "bank", x: 270, y: 108, label: "Bank" },
        { arrow: [70, 90, 224, 90], bend: 18 },
        { icon: "coin", x: 147, y: 46 },
        { icon: "clock", x: 147, y: 112, label: "1 saal" },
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
      asks: [
        {
          show: "Gullak mein bhi toh paise rakh sakte hain. FD alag kaise hai?",
          speak: "गुल्लक में भी तो पैसे रख सकते हैं। FD अलग कैसे है?",
        },
        {
          show: "Bank ko paise de diye, toh wapas kab milte hain?",
          speak: "Bank को पैसे दे दिए, तो वापस कब मिलते हैं?",
        },
      ],
    },
    {
      id: "extra",
      label: { show: "badle mein kya milta hai", speak: "बदले में क्या मिलता है" },
      idea: "The bank pays you extra, called interest, because it can use the money in that time.",
      clear: "Says you get back more than you put in, or that the bank adds money. The reason is not needed.",
      shaky: "Only says there is some benefit, or says the word interest without what it means.",
      mistakes: "Says you pay the bank extra, or that you get back only what you put in.",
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
        { arrow: [224, 160, 70, 160], bend: -18 },
        { icon: "coin", x: 100, y: 202 },
        { text: "+", x: 125, y: 208, red: true },
        { icon: "coin", x: 150, y: 202, red: true },
        { text: "thoda extra", x: 214, y: 208, red: true },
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
      asks: [
        {
          show: "Paise bank mein chhod diye. Isse mujhe kya milega?",
          speak: "पैसे bank में छोड़ दिए। इससे मुझे क्या मिलेगा?",
        },
        {
          show: "Bank paise sambhalta hai, theek hai. Par mera kya fayda?",
          speak: "Bank पैसे संभालता है, ठीक है। पर मेरा क्या फ़ायदा?",
        },
      ],
    },
    {
      id: "rate",
      label: { show: "kitna milega, kab pata chalta hai", speak: "कितना मिलेगा, कब पता चलता है" },
      idea: "The rate is usually set at the start, and is usually higher than in an ordinary savings account.",
      clear: "Says the rate, or how much extra you will get, is decided or known at the start.",
      shaky: "Only says you get more than in an ordinary account, or is vague about when it is decided.",
      mistakes: "Says nobody knows until the end how much you will get, or that it is always the same everywhere.",
      curious: "when the person finds out how much money will come back",
      hint: {
        show: "Kiraye ki cycle ka daam pehle batate hain. FD mein kab pata chalta hai?",
        speak: "किराये की cycle का दाम पहले बताते हैं। FD में कब पता चलता है?",
      },
      tell: {
        show: "Kitna extra milega, yeh aam taur par pehle din hi tay hota hai.",
        speak: "कितना extra मिलेगा, यह आम तौर पर पहले दिन ही तय होता है।",
      },
      sketch: [
        { icon: "paper", x: 296, y: 26, red: true },
        { text: "Pehle din tay:", x: 222, y: 20, red: true },
        { text: "kitna extra", x: 222, y: 40, red: true },
      ],
      check: {
        show: "Maine aaj FD karayi. Mujhe kaise pata chalega ki baad mein kitna milega?",
        speak: "मैंने आज FD कराई। मुझे कैसे पता चलेगा कि बाद में कितना मिलेगा?",
      },
      easy: {
        show: "Bank is kaagaz par pehle din kya likhta hai?",
        speak: "Bank इस काग़ज़ पर पहले दिन क्या लिखता है?",
      },
      answer: {
        show: "Bank pehle din hi bata deta hai. Aksar normal account se zyada milta hai.",
        speak: "Bank पहले दिन ही बता देता है। अक्सर normal account से ज़्यादा मिलता है।",
      },
      asks: [
        {
          show: "Wapas kitne paise milenge, yeh kab pata chalta hai?",
          speak: "वापस कितने पैसे मिलेंगे, यह कब पता चलता है?",
        },
        {
          show: "FD aur normal bank khaate mein kya farak hai?",
          speak: "FD और normal bank खाते में क्या फ़र्क है?",
        },
      ],
    },
    {
      id: "early",
      label: { show: "beech mein nikaala toh kya hota hai", speak: "बीच में निकाला तो क्या होता है" },
      idea: "Taking the money out early is often possible but usually reduces what you earn. Some FDs do not allow it.",
      clear: "Says that taking it out early means you earn less, or that some FDs do not let you.",
      shaky: "Only says that you can, or that you should not, without what happens.",
      mistakes: "Says you lose all your money, or that taking it out early changes nothing.",
      curious: "what happens if the person suddenly needs their money before it is time",
      hint: {
        show: "Race beech mein chhodi, toh poora inaam nahi. FD beech mein todi toh?",
        speak: "Race बीच में छोड़ी, तो पूरा इनाम नहीं। FD बीच में तोड़ी तो?",
      },
      tell: {
        show: "Beech mein nikaalo, toh aksar extra kam milta hai.",
        speak: "बीच में निकालो, तो अक्सर extra कम मिलता है।",
      },
      sketch: [
        { text: "Beech mein", x: 44, y: 254, red: true },
        { arrow: [92, 248, 132, 248], red: true },
        { icon: "cross", x: 150, y: 248, red: true },
        { icon: "coin", x: 184, y: 248 },
        { text: "extra kam", x: 242, y: 254, red: true },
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
      asks: [
        {
          show: "Agar beech mein hi paise chahiye ho gaye, toh kya hoga?",
          speak: "अगर बीच में ही पैसे चाहिए हो गए, तो क्या होगा?",
        },
        {
          show: "Maan lo mujhe kal hi cycle leni hai. FD wale paise ka kya hoga?",
          speak: "मान लो मुझे कल ही cycle लेनी है। FD वाले पैसे का क्या होगा?",
        },
      ],
    },
  ],

  // Chiku must not say these unless the student said them first,
  // because they would hand over the answer.
  giveaways: [
    ["interest", "byaj", "byaaj", "ब्याज"],
    ["extra", "zyada paise", "zyada paisa", "ज़्यादा पैसे", "ज्यादा पैसे"],
    ["fixed time", "fixed samay", "tay samay", "तय समय"],
    ["rate", "रेट"],
    ["penalty", "kam paise", "kam milega", "kam milenge", "कम पैसे", "कम मिलेगा", "कम मिलेंगे"],
  ],
};
