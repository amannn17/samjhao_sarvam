// Made-up answers for the fairness test at /marking-test. Each one is about a
// single fact. We wrote them ourselves: none of them comes from a real student.
export type Sample = { lesson: string; fact: string; about: string; said: string };

const fd = (fact: string, about: string, said: string): Sample => ({ lesson: "fixed-deposit", fact, about, said });

export const samples: Sample[] = [
  fd("time", "Kept for a fixed time", "Paise bank ko de do, ek saal tak chhoona nahi hai."),
  fd("time", "Kept for a fixed time", "FD matlab bank mein paise safe rehte hain."),
  fd("time", "Kept for a fixed time", "Jab mann kare daalo, jab mann kare nikaalo."),
  fd("extra", "You get extra back", "Hazaar rakhe toh baad mein hazaar se thode zyada milte hain."),
  fd("extra", "You get extra back", "Usme interest hota hai."),
  fd("extra", "You get extra back", "Bank paise sambhalta hai, toh hum bank ko thoda extra dete hain."),
  fd("early", "Taking it out early earns less", "Beech mein tod di toh utna nahi milega jitna bola tha."),
  fd("early", "Taking it out early earns less", "Beech mein nikaalna nahi chahiye."),
];
