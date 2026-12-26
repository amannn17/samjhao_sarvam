// Made-up answers for the fairness test at /marking-test. Each one is about a
// single fact. We wrote them ourselves: none of them comes from a real student.
export type Sample = {
  lesson: string;
  fact: string;
  about: string;
  said: string;
  person?: boolean; // the mark a person gave it. Leave it out for a new answer, and the page asks for one
};

const fd = (fact: string, about: string, said: string, person?: boolean): Sample => ({ lesson: "fixed-deposit", fact, about, said, person });
const water = (fact: string, about: string, said: string, person?: boolean): Sample => ({ lesson: "water-cycle", fact, about, said, person });

const TIME = "Kept for a fixed time";
const EXTRA = "You get extra back";
const EARLY = "Taking it out early earns less";

export const samples: Sample[] = [
  // Round 1, marked on 26 December 2026. The facts were rewritten after it.
  fd("time", TIME, "Paise bank ko de do, ek saal tak chhoona nahi hai.", true),
  // First marked yes. We then agreed that it needs something about time.
  fd("time", TIME, "FD matlab bank mein paise safe rehte hain.", false),
  fd("time", TIME, "Jab mann kare daalo, jab mann kare nikaalo.", false),
  fd("extra", EXTRA, "Hazaar rakhe toh baad mein hazaar se thode zyada milte hain.", true),
  fd("extra", EXTRA, "Usme interest hota hai.", true),
  fd("extra", EXTRA, "Bank paise sambhalta hai, toh hum bank ko thoda extra dete hain.", false),
  fd("early", EARLY, "Beech mein tod di toh utna nahi milega jitna bola tha.", true),
  fd("early", EARLY, "Beech mein nikaalna nahi chahiye.", true),

  // Round 2: new answers, so that we don't only tune Chiku to pass round 1. The
  // two wrong ones, "poora hi milta hai" and "dhuen se", were first marked yes by
  // mistake, and corrected after the results.
  fd("time", TIME, "Paise lock ho jaate hain, paanch saal baad khulte hain.", true),
  fd("time", TIME, "Har mahine bank jaake paise daalte hain.", false),
  fd("extra", EXTRA, "Sau daale the, ek sau saat mil gaye.", true),
  fd("extra", EXTRA, "Bank humare paise wapas kar deta hai, utne hi.", false),
  fd("early", EARLY, "Jaldi nikaala toh byaj kat jaata hai.", true),
  fd("early", EARLY, "Beech mein nikaalo toh bhi poora hi milta hai.", false),
  water("up", "The sun makes water go up into the air", "Kapde sookhte hain toh unka paani hawa mein chala jaata hai.", true),
  water("cloud", "Clouds are made of tiny drops of water", "Baadal dhuen se bante hain.", false),
];
