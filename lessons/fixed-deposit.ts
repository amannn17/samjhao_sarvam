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
      idea: "You give a bank a sum of money for a fixed length of time.",
      clear: "Says the money stays with the bank for a set time. An example such as one year counts.",
      shaky: "Only says that money is kept in a bank, or is vague about the time.",
      mistakes: "Says an FD is money you put in and take out whenever you like, as its normal use.",
      curious: "how this is different from keeping money in a gullak at home",
      hints: [
        {
          show: "Tum paise kahan rakhte ho? Gullak mein?",
          speak: "तुम पैसे कहाँ रखते हो? गुल्लक में?",
        },
        {
          show: "Dost ko kitaab di aur bola, ek mahine baad lautana. Bank mein bhi aisa kuch hota hai kya?",
          speak: "दोस्त को किताब दी और बोला, एक महीने बाद लौटाना। Bank में भी ऐसा कुछ होता है क्या?",
        },
      ],
      answer: {
        show: "FD mein tum bank ko kuch paise dete ho, ek tay time ke liye. Jaise 1 saal. Tab tak paise wahin rehte hain.",
        speak: "FD में तुम bank को कुछ पैसे देते हो, एक तय time के लिए। जैसे एक साल। तब तक पैसे वहीं रहते हैं।",
      },
      check: {
        show: "Maan lo maine aaj sau rupaye FD mein daale. Ab aage kya hoga?",
        speak: "मान लो मैंने आज सौ रुपये FD में डाले। अब आगे क्या होगा?",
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
      idea: "The bank pays you extra, called interest, because it can use the money in that time.",
      clear: "Says you get back more than you put in, or that the bank adds money. The reason is not needed.",
      shaky: "Only says there is some benefit, or says the word interest without what it means.",
      mistakes: "Says you pay the bank extra, or that you get back only what you put in.",
      curious: "what the person gets out of leaving their money there",
      hints: [
        {
          show: "Dost ko apni cycle ek hafte ke liye doge, toh badle mein kya chahoge?",
          speak: "दोस्त को अपनी cycle एक हफ़्ते के लिए दोगे, तो बदले में क्या चाहोगे?",
        },
        {
          show: "Bank un paison se apna kaam karta hai. Toh badle mein tumhe kya dega?",
          speak: "Bank उन पैसों से अपना काम करता है। तो बदले में तुम्हें क्या देगा?",
        },
      ],
      answer: {
        show: "Bank un paison ko apne kaam mein laga sakta hai. Isliye time poora hone par woh tumhe thoda extra deta hai. Ise interest kehte hain.",
        speak: "Bank उन पैसों को अपने काम में लगा सकता है। इसलिए time पूरा होने पर वो तुम्हें थोड़ा extra देता है। इसे interest कहते हैं।",
      },
      check: {
        show: "Meri mummy ne FD karayi. Time poora hone par unhe kya milega, aur kyun?",
        speak: "मेरी मम्मी ने FD कराई। Time पूरा होने पर उन्हें क्या मिलेगा, और क्यों?",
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
      dig: {
        curious: "why the bank would want to do that, and what is in it for the bank",
        ask: { show: "Par isse bank ko kya milta hai?", speak: "पर इससे bank को क्या मिलता है?" },
      },
    },
    {
      id: "rate",
      idea: "The rate is usually set at the start, and is usually higher than in an ordinary savings account.",
      clear: "Says the rate, or how much extra you will get, is decided or known at the start.",
      shaky: "Only says you get more than in an ordinary account, or is vague about when it is decided.",
      mistakes: "Says nobody knows until the end how much you will get, or that it is always the same everywhere.",
      curious: "when the person finds out how much money will come back",
      hints: [
        {
          show: "Dukaan se kuch lete ho, toh daam pehle poochte ho ya baad mein?",
          speak: "दुकान से कुछ लेते हो, तो दाम पहले पूछते हो या बाद में?",
        },
        {
          show: "Kiraye ki cycle ka daam pehle hi bata dete hain. FD mein kab pata chalta hoga?",
          speak: "किराये की cycle का दाम पहले ही बता देते हैं। FD में कब पता चलता होगा?",
        },
      ],
      answer: {
        show: "Kitna extra milega, yeh aam taur par pehle din hi tay ho jaata hai. Yeh aksar normal savings account se zyada hota hai.",
        speak: "कितना extra मिलेगा, यह आम तौर पर पहले दिन ही तय हो जाता है। यह अक्सर normal savings account से ज़्यादा होता है।",
      },
      check: {
        show: "Maine aaj FD karayi. Mujhe kaise pata chalega ki baad mein kitna milega?",
        speak: "मैंने आज FD कराई। मुझे कैसे पता चलेगा कि बाद में कितना मिलेगा?",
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
      idea: "Taking the money out early is often possible but usually reduces what you earn. Some FDs do not allow it.",
      clear: "Says that taking it out early means you earn less, or that some FDs do not let you.",
      shaky: "Only says that you can, or that you should not, without what happens.",
      mistakes: "Says you lose all your money, or that taking it out early changes nothing.",
      curious: "what happens if the person suddenly needs their money before it is time",
      hints: [
        {
          show: "Kaccha aam time se pehle tod liya, toh kaisa lagega?",
          speak: "कच्चा आम time से पहले तोड़ लिया, तो कैसा लगेगा?",
        },
        {
          show: "Race beech mein chhod di, toh poora inaam nahi milta. Aur FD beech mein todi toh?",
          speak: "Race बीच में छोड़ दी, तो पूरा इनाम नहीं मिलता। और FD बीच में तोड़ी तो?",
        },
      ],
      answer: {
        show: "Kai FD mein paise time se pehle nikaal sakte ho, par phir extra kam milta hai. Kuch FD mein beech mein nikaalna allowed nahi hota.",
        speak: "कई FD में पैसे time से पहले निकाल सकते हो, पर फिर extra कम मिलता है। कुछ FD में बीच में निकालना allowed नहीं होता।",
      },
      check: {
        show: "Meri FD ek saal ki hai. Main chhe mahine mein hi paise nikaal loon, toh?",
        speak: "मेरी FD एक साल की है। मैं छह महीने में ही पैसे निकाल लूँ, तो?",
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

  // When the student doesn't know: two hints, then the answer. He finds the
  // answer in a book, so he is still learning along with them.
  dontKnow: {
    first: {
      show: "Mujhe bhi nahi pata! Do hint lete hain, phir jawab dekhenge.",
      speak: "मुझे भी नहीं पता! दो hint लेते हैं, फिर जवाब देखेंगे।",
    },
    again: { show: "Koi baat nahi, aise socho!", speak: "कोई बात नहीं, ऐसे सोचो!" },
    second: { show: "Achha, ek aur hint!", speak: "अच्छा, एक और hint!" },
    answer: { show: "Ruko, kitaab mein mil gaya! Suno…", speak: "रुको, किताब में मिल गया! सुनो…" },
  },

  // If they are still stuck, he leaves it and asks about something else.
  moveOn: { show: "Koi baat nahi, yeh baad mein!", speak: "कोई बात नहीं, यह बाद में!" },

  // Used when an answer is off topic and the live line breaks a rule. He says
  // one of these and goes back to his question. "start" is for the first one.
  steer: {
    back: [
      { show: "Hehe, tum bhi na!", speak: "हेहे, तुम भी ना!" },
      { show: "Arre, mazaak chhodo na!", speak: "अरे, मज़ाक छोड़ो ना!" },
    ],
    start: { show: "Mujhe toh yeh jaanna hai, FD hoti kya hai?", speak: "मुझे तो यह जानना है, FD होती क्या है?" },
  },

  // How he ends the chat.
  closing: {
    all: {
      show: "Ab mujhe FD samajh aa gaya! Kitna achha samjhaya tumne. Main sabko bataunga!",
      speak: "अब मुझे FD समझ आ गया! कितना अच्छा समझाया तुमने। मैं सबको बताऊँगा!",
    },
    some: {
      show: "Mazaa aaya! Jo samjha, copy mein likh liya. Baaki phir kabhi samjhana, theek hai?",
      speak: "मज़ा आया! जो समझा, copy में लिख लिया। बाकी फिर कभी समझाना, ठीक है?",
    },
    none: {
      show: "Tumse baat karke mazaa aaya! FD ko hum phir kabhi saath mein samjhenge.",
      speak: "तुमसे बात करके मज़ा आया! FD को हम फिर कभी साथ में समझेंगे।",
    },
  },
};
