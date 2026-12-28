// The first things a student sees in a translated language. We wrote these ourselves, so they
// are there the moment a language is chosen, while Sarvam translates the rest.
import type { Translated } from "./languages.ts";
import type { Words } from "./words.ts";

type Ours = "notebook" | "start" | "thinking" | "speaking" | "dontKnow";
export type Cover = {
  words: Pick<Words, Ours>;
  wait: string; // what he says while the rest is on its way
};

export const COVERS: Record<Translated, Cover> = {
  "mr-IN": {
    words: {
      notebook: "चिकूची वही",
      start: "चला सुरू करूया",
      thinking: "चिकू विचार करतोय",
      speaking: "चिकू बोलतोय",
      dontKnow: "माहीत नाही",
    },
    wait: "ठीक आहे! एक मिनिट थांब हं.",
  },
  "bn-IN": {
    words: {
      notebook: "চিকুর খাতা",
      start: "চলো শুরু করি",
      thinking: "চিকু ভাবছে",
      speaking: "চিকু বলছে",
      dontKnow: "জানি না",
    },
    wait: "ঠিক আছে! এক মিনিট দাঁড়াও।",
  },
  "gu-IN": {
    words: {
      notebook: "ચીકુની નોટબુક",
      start: "ચાલો શરૂ કરીએ",
      thinking: "ચીકુ વિચારે છે",
      speaking: "ચીકુ બોલે છે",
      dontKnow: "ખબર નથી",
    },
    wait: "સારું! એક મિનિટ હં.",
  },
  "pa-IN": {
    words: {
      notebook: "ਚੀਕੂ ਦੀ ਕਾਪੀ",
      start: "ਚਲੋ ਸ਼ੁਰੂ ਕਰੀਏ",
      thinking: "ਚੀਕੂ ਸੋਚ ਰਿਹਾ ਹੈ",
      speaking: "ਚੀਕੂ ਬੋਲ ਰਿਹਾ ਹੈ",
      dontKnow: "ਪਤਾ ਨਹੀਂ",
    },
    wait: "ਠੀਕ ਹੈ! ਇੱਕ ਮਿੰਟ ਰੁਕੋ।",
  },
  "ta-IN": {
    words: {
      notebook: "சிக்குவின் நோட்டு",
      start: "ஆரம்பிக்கலாம்",
      thinking: "சிக்கு யோசிக்கிறான்",
      speaking: "சிக்கு பேசுகிறான்",
      dontKnow: "தெரியாது",
    },
    wait: "சரி! ஒரு நிமிஷம் இரு.",
  },
  "te-IN": {
    words: {
      notebook: "చీకు నోట్‌బుక్",
      start: "మొదలుపెడదాం",
      thinking: "చీకు ఆలోచిస్తున్నాడు",
      speaking: "చీకు మాట్లాడుతున్నాడు",
      dontKnow: "తెలియదు",
    },
    wait: "సరే! ఒక్క నిమిషం ఆగు.",
  },
  "kn-IN": {
    words: {
      notebook: "ಚೀಕುವಿನ ನೋಟ್‌ಬುಕ್",
      start: "ಶುರು ಮಾಡೋಣ",
      thinking: "ಚೀಕು ಯೋಚಿಸುತ್ತಿದ್ದಾನೆ",
      speaking: "ಚೀಕು ಮಾತನಾಡುತ್ತಿದ್ದಾನೆ",
      dontKnow: "ಗೊತ್ತಿಲ್ಲ",
    },
    wait: "ಸರಿ! ಒಂದು ನಿಮಿಷ ಇರು.",
  },
  "ml-IN": {
    words: {
      notebook: "ചിക്കുവിന്റെ നോട്ട്ബുക്ക്",
      start: "തുടങ്ങാം",
      thinking: "ചിക്കു ആലോചിക്കുന്നു",
      speaking: "ചിക്കു സംസാരിക്കുന്നു",
      dontKnow: "അറിയില്ല",
    },
    wait: "ശരി! ഒരു മിനിറ്റ് നിൽക്കൂ.",
  },
  "od-IN": {
    words: {
      notebook: "ଚିକୁର ଖାତା",
      start: "ଚାଲ ଆରମ୍ଭ କରିବା",
      thinking: "ଚିକୁ ଭାବୁଛି",
      speaking: "ଚିକୁ କହୁଛି",
      dontKnow: "ଜାଣିନି",
    },
    wait: "ଠିକ୍ ଅଛି! ଟିକେ ରୁହ।",
  },
};
