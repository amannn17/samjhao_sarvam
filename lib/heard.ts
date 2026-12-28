import type { Language } from "./languages.ts";

/** What the homepage shows as heard, in each language: the first thing that Chiku learns about the
    water cycle. The nine that we didn't write are the start of the app's own translations. */
export const HEARD: Record<Language, string> = {
  "hi-IN": "Dhoop se paani bhaap banta hai, aur upar uthta hai.",
  "en-IN": "The sun turns water into vapour, and it rises.",
  "mr-IN": "सूर्य पाण्याला वाफेत बदलतो आणि तो वर येतो.",
  "bn-IN": "সূর্য জলকে বাষ্পে পরিণত করে, আর সেটা উপরে উঠে যায়।",
  "gu-IN": "સૂર્ય પાણીને વરાળમાં ફેરવે છે, અને એ ઉપર ઉડે છે.",
  "pa-IN": "ਸੂਰਜ ਪਾਣੀ ਨੂੰ vapour ਵਿੱਚ ਬਦਲ ਦਿੰਦਾ ਹੈ, ਅਤੇ ਇਹ ਉੱਪਰ ਵੱਲ ਉੱਠਦਾ ਹੈ।",
  "ta-IN": "சூரியன் தண்ணீரைய வளிவா மாத்தும், அப்பறம் அது மேல போகும்.",
  "te-IN": "సూర్యుడు నీళ్ళని ఆవిరిగా మారుస్తాడు, అది పైకి ఎగిరిపోతుంది.",
  "kn-IN": "ಸೂರ್ಯ ನೀರನ್ನು ಆವಿಯನ್ನಾಗಿ ಮಾಡುತ್ತೆ, ಮತ್ತು ಅದು ಮೇಲೇರುತ್ತೆ.",
  "ml-IN": "സൂര്യൻ വെള്ളത്തെ vapour ആക്കി മാറ്റുന്നു, പിന്നെ അത് ഉയരും.",
  "od-IN": "ସୂର୍ଯ୍ୟ ପାଣିକୁ ବାଷ୍ପରେ ପରିଣତ କରେ, ଏବଂ ଏହା ଉପରକୁ ଉଠେ।",
};
