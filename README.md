# Samjhao

**You learn a topic by teaching it aloud to Chiku, a curious 8-year-old AI sibling. If Chiku gets it, you've got it.**

**See it: [samjhao-sarvam.vercel.app](https://samjhao-sarvam.vercel.app)**, a one-minute homepage that leads into the app.

**Go straight to Chiku: [samjhao-sarvam.vercel.app/start](https://samjhao-sarvam.vercel.app/start)**

**Watch the 43-second demo.** It was recorded before the homepage, the new opening and the new colours. Waits are trimmed, and captions replace most of the sound.


https://github.com/user-attachments/assets/a0f0c4a8-39c7-406f-877c-ea24e3fb4dd8


<img src="docs/homepage.png" alt="The homepage: Chiku leans on a wall at sunrise, under the words: You learn it when you teach it" width="240"> <img src="docs/home-screen.png" alt="The three topics are characters: a coin, a raindrop and a roti" width="240"> <img src="docs/talk-screen.png" alt="Chiku draws the whole topic in his notebook while he explains it" width="240">

*The name and the chat in these pictures are examples we wrote.*

*Built from scratch for the Sarvam Year-End Hackathon, December 2026. Track: Learn a New Skill.*

## Why

I was observing students take a TAP (The Apprentice Project) assessment that included financial literacy. They had been taught fixed deposits, yet they were totally confused about what one was. What surprised me was that these were engaged students.

**They were engaged. They'd been taught it. They still couldn't tell me what it was.**

I believe part of the reason is that they never had to explain it in their own words. So Samjhao turns it around: the student does the explaining, and Chiku does the asking.

Samjhao is for students aged about 11 to 17, learning alone on a shared or low-cost phone, who are more comfortable speaking Hindi or Hinglish than writing formal answers. It is an independent project, not a TAP product.

## How it works

1. **Pick a topic.** Fixed deposit, the water cycle or fractions, in Hinglish, English or nine more Indian languages.
2. **Teach Chiku aloud.** The mic opens on your turn, and your words appear in his notebook as you speak.
3. **He listens for 3 to 5 key facts.** Each one you explain gets a tick, in any order, even without the school-book word.
4. **Stuck? Say "Pata nahi".** He gives one hint. If that isn't enough, he draws the whole idea, then asks you about a new situation.
5. **When he gets it, you've got it.** The last page is the topic in your own words.

| Who | Says |
|---|---|
| Student | "FD matlab bank mein paise rakhna, jaise meri mummy rakhti hain." |
| Chiku | "Hmm, thoda aur! Dost ko kitaab di, mahine baad lautana. Bank ko paise diye, toh wapas kab?" |
| Student | "Ek saal baad, aur thode zyada paise milte hain." |
| Chiku | "Ohhh!" *(writes)* "Is tay time ko fixed period kehte hain. Is extra paise ko interest kehte hain." |

*An example we wrote.*

<details>
<summary><b>The full walkthrough, screen by screen</b></summary>

Three lessons, fixed deposit, the water cycle and fractions, each a full spoken conversation in Hinglish, English or nine more Indian languages.

**First, the homepage**

Seven scenes of cut paper, for someone who has never heard of Samjhao. They say why it exists, and most have something to try: tap a topic and Chiku begs for it, see eleven languages, drag a missing answer into his notebook, or tap "Pata nahi" and he imagines the water cycle, then draws it. In the last one you drag the "?" on his head up into a "!", and night turns into day. "Shuru karo" at the top skips all of it, and the app opens in the same page.

The homepage never listens to you and doesn't call Sarvam. Its chat is an example that we wrote, and the drawing is the lesson's own. A student whom Chiku already knows goes straight to the topics. Add [`?home`](https://samjhao-sarvam.vercel.app/?home) to the link to see it again. It also works with the arrow keys, for presenting.

<img src="docs/opening.png" alt="Chiku fills the screen, and asks you to turn his ? into a !" width="240">

**Next, you wake him up**

1. At [/start](https://samjhao-sarvam.vercel.app/start), Chiku fills the screen. Drag his "?" up into a "!", or tap him, and he wakes up. From the homepage, you have already done that. "Mujhe kuch samajh nahi aata! Tum samjhaoge?" So your role is clear from his first line.
2. He asks which language to talk in, and what to call you. You tap and type, without the mic. The name can be a nickname, or you can skip it.
3. The topics are characters: a coin, a raindrop and a roti. Tap the one you want to explain. A small button below them lets you [teach from your own book](#teach-from-your-own-book), an experiment.
4. "Mujhe FD samjhao na!" The screen takes the topic's colour, and you say yes.
5. Next time, he goes straight to the topics. Your language and name are remembered on your phone, and you can change them there.

**Then you teach him**

1. Tap "Haan, suno!". The mic opens, because he has already asked. The first time, your browser asks if it may use it.
2. Explain in Hindi, English or a mix. Your words appear in pencil in Chiku's notebook while you speak, with Hindi in its own script, and change to English letters when you finish. The nine other languages keep their own script. The mic stops after 2 seconds of silence, or when you tap it. In Hinglish and English, a school-book word such as "evaporation" gets a yellow highlight as soon as you say it. That is a cheer for the word, not a tick: the tick needs the idea.
3. Each lesson has 3 to 5 key facts. Chiku ticks every fact you explain, in any order, and gives you a hint for one that is missing.
4. When a fact becomes clear he goes "Ohhh!", the first time with your name, and **your own words** turn from pencil to blue ink where they stand, with a tick in the margin. If you didn't use the proper term for it, he tells you: "Is extra paise ko interest kehte hain." A highlighter sweeps over the term in the notebook, and it stays there a moment before the page turns.
5. When you have explained them all, he has understood, and so have you. The last page shows your words, with the terms that you used highlighted and the others in red. If it is longer than the screen, the paper scrolls, and a small arrow says so. If something is still open, he offers to try it again. He never asks the same question twice in a row, unless an answer was off topic.
6. Once he understands all of it, he sticks the topic's character on the page. The big button then leads to the next topic, and the finished one has a tick.

</details>

<details>
<summary><b>The same rules run every lesson</b></summary>

For each key fact there is only one question: **has the student explained it, yes or no?** What Chiku does next depends only on that, never on the topic. The rules are in [`lib/rules.ts`](lib/rules.ts), and each lesson is one file.

| After an answer | Chiku |
|---|---|
| Every fact is explained | "Ab mujhe sab samajh aa gaya!" The chat is over |
| Some facts are missing | Gives one direct hint for a missing fact, then for the next one |
| The hint wasn't enough | Explains the whole topic once, in one drawing that grows as he talks. Then he asks only about the missing facts |
| Off topic | Giggles and asks again. No hint is used |

**The right idea counts, even without the right word.** "Baad mein thode zyada paise dete hain" is a full tick. Chiku then says the school-book term once, and writes it next to the student's words.

**Stuck?** Tap "Pata nahi", or just say it. Chiku answers with a kind smile, never a laugh. A wrong or half-right answer gets the same help, and Chiku never says that it was wrong.

**After the drawing**, the page flips, so it is out of sight, and he asks about new situations, to see if you can use the idea and not only repeat it. If that doesn't work, he flips back, shows the part that matters and asks in an easier way. If that doesn't either, he tells you the answer, leaves a "?" and asks about the next missing fact. After two like that in a row, he suggests a break.

Reciting his explanation does not earn a tick, but a short answer that shows the idea does, even if it is one word.

</details>

<details>
<summary><b>Drawings that arrange themselves</b></summary>

A lesson never places its drawing by hand. It picks a layout and says which icons and words belong to each step, and [`lib/layouts.ts`](lib/layouts.ts) finds a place for everything. All lessons share the 26 icons in [`lib/icons.ts`](lib/icons.ts), so every drawing looks like Chiku's.

| Layout | How it looks | Used by |
|---|---|---|
| `steps` | Up to four rows, from top to bottom | Fixed deposit |
| `cycle` | Three or four steps that go round, back to the first | Water cycle |
| `parts` | One big thing cut into equal parts, with its fraction beside it and smaller ones to compare | Fractions |

</details>

<details>
<summary><b>Eleven languages, from one lesson file</b></summary>

Hinglish and English are written by us. Marathi, Bengali, Gujarati, Punjabi, Tamil, Telugu, Kannada, Malayalam and Odia are translated by Sarvam's Mayura, so every lesson opens in all of them without anyone writing it again.

<img src="docs/languages.png" alt="Chiku asks which language to talk in" width="240">

1. **It switches at once.** We wrote the first words he needs in every language ([`lib/covers.ts`](lib/covers.ts)). They are there the moment a language is tapped, and Chiku says "one minute" in it while the rest arrives. On the next visit the app opens in that language.
2. **Translated once, then saved.** Mayura translated Chiku's English lines, the buttons and the three lessons, and the result is in [`translations`](translations), one file for each language. The lines of the opening were written there with Claude instead. So a language opens without waiting, and costs nothing to translate. We corrected some lines there by hand, where the meaning was wrong.
   A new or changed line isn't in those files yet, so Mayura translates it live and the answer is kept. Each lesson loads on its own, and a slow translation continues in the next request, before Vercel's 60 second limit.
3. **Checked before anyone sees it.** Code in [`lib/translate.ts`](lib/translate.ts) looks for the wrong script, a line that is too long, or an English answer word in a hint. A line that fails twice stays in English.
4. **School-book words stay in English**, such as "interest" and "evaporation", as in the notebook.
5. **The student's answer is never translated.** Saaras writes it in their own script, and Sarvam-105B marks those words against the same key facts.
6. **The safety message is written in advance** in every language, and never translated live.

When a student goes off topic in a translated language, Chiku uses a prepared line, because our checks on a new one only know Hinglish and English.

**No fluent speaker has checked these nine languages yet.** A line may sound stiff, and a translated hint could say more than it should. The fairness test below was done in Hinglish only. To hide a language, take its line out of [`lib/languages.ts`](lib/languages.ts).

</details>

## Sarvam products

| Product | Its job |
|---|---|
| Saaras | Hears the student: live words while they speak, then the finished text |
| Prism | Says yes or no for each key fact, and how sure it is |
| Sarvam-105B | Decides when Prism is unsure, finds the student's own words, and answers off-topic jokes |
| Bulbul | Chiku's voice |
| Mayura | Translates Chiku and the lessons into nine languages |
| Document AI | Reads a photo of a book page (experiment) |
| Token Factory (Gemma 4) | Checks the lesson made from that page (experiment) |

<details>
<summary><b>Exact models, and where each one is in the code</b></summary>

| Product | What it does here | Where |
|---|---|---|
| Saaras (`saaras:v4`), live | Shows the student's words while they speak | `openLiveListening` in [`lib/sarvam.ts`](lib/sarvam.ts), passed on by [`lib/relay.ts`](lib/relay.ts) |
| Saaras (`saaras:v4`), full recording | Gives the finished text that Chiku goes by. It is told which lesson words to expect, but never the answer words | `transcribe` in [`lib/sarvam.ts`](lib/sarvam.ts) |
| Prism (`sarvam-prism`) | Answers yes or no for each key fact, with how sure it is | `decide` in [`lib/sarvam.ts`](lib/sarvam.ts), questions in [`lib/marking.ts`](lib/marking.ts) |
| Sarvam-105B (`sarvam-105b`) | Finds the student's own words for the notebook, and decides when Prism is unsure or fails | [`lib/marking.ts`](lib/marking.ts) |
| Sarvam-105B for conversations (`sarvam-105b-conversations`) | Writes Chiku's line when the student goes off topic. It is the same model, tuned for live talk. If it isn't available, `sarvam-105b` takes over | prompt in [`lib/chiku.ts`](lib/chiku.ts), both called from `chat` in [`lib/sarvam.ts`](lib/sarvam.ts) |
| Mayura (`mayura:v1`) | Translates Chiku's lines, the buttons and the lessons into nine languages, once each | `translate` in [`lib/sarvam.ts`](lib/sarvam.ts), used by [`lib/local.ts`](lib/local.ts) |
| Bulbul (`bulbul:v4-flash`) | Speaks as Chiku, starting while the rest of the line is still being made. A short "Hmm…" plays only if a reply takes long | `speakLive` in [`lib/sarvam.ts`](lib/sarvam.ts) |
| Document AI | Reads a photo of the student's own book page. Experiment | `sendPage` in [`lib/sarvam.ts`](lib/sarvam.ts) |
| Token Factory (`gemma4`) | Checks each lesson made from a photo before the student sees it. Experiment | [`lib/pageChecker.ts`](lib/pageChecker.ts) |

</details>

## How testing shaped Samjhao

I tested on my own phone after most builds, and with my sister, who is a student, and my parents. I watched where they got stuck, then changed it.

### Round 1: my sister, 26 December

- **Chiku was slow to get to the point.** Now: a shorter wait, and one direct hint.
- **The answer was tiring to read.** Now he draws it.

<img src="docs/testing/hints.png" alt="Before: a second hint, marked 2 of 2. After: one direct hint" width="400"> <img src="docs/testing/drawing.png" alt="Before: the answer as text on a yellow note. After: Chiku draws you, the bank and the money going both ways" width="400">

### Round 2: my sister again, 27 December

- **She wasn't sure if the mic was on.** Now: a soft "ting", and rings around a bigger button.
- **Key terms were gone too quickly.** Now they are highlighted, and stay longer.
- **"Why am I the one teaching?"** Now Chiku opens by asking for help.

<img src="docs/testing/mic.png" alt="Before: a plain mic button. After: a bigger button with rings around it" width="400"> <img src="docs/testing/key-terms.png" alt="Before: key terms in red. After: the same terms with a yellow highlight" width="400">

<img src="docs/testing/opening.png" alt="Before: Chiku says hello above a form for language, class and subject. After: he fills the screen and asks you to explain" width="400">

### Round 3: my parents, 28 December

- **They were still reading when Chiku was waiting for an answer.** Now the notebook holds only the student's words.
- **The handwriting was hard to read.** Now the letters are upright and darker.

<img src="docs/testing/notebook.png" alt="Before: a question and the student's words in the notebook. After: only the student's words" width="400"> <img src="docs/testing/font.png" alt="Before: slanted handwriting. After: upright, clearer letters" width="400">

*Real old and new versions of the app, run again with sample answers.* My family hasn't tried the round 3 changes yet, and three people can show me what to fix, not whether Samjhao improves learning.

<details>
<summary><b>More on each round, and what I found myself</b></summary>

- **Round 1:** the mic now waits 2 seconds, not 3, and Chiku's lines are shorter.
- **Round 2:** she allowed the mic, taught Chiku and reached the last page without help. His voice made her laugh. The rings flow even in silence, a highlighter sweeps over each key term, and Chiku's first line says that he doesn't get it and needs you.
- **Round 3:** they tried the redesigned version. There was too much on the page. The question is now in Chiku's speech bubble, and he says it aloud. The pencil is darker too.
- **What I found myself:** Chiku repeated my words back to me, unexpected answers threw him off, and room noise confused the mic. I fixed each one, then tried again.

</details>

## Fair marking

A tick needs the idea, not the right word, language or accent. To test this, I marked 16 [made-up answers](lessons/samples.ts) myself, before seeing what Chiku said. Then I compared.

| | Answers | Chiku agreed with me |
|---|---|---|
| Round 1 | 8 | 3 of 8 |
| Round 2, the same answers | 8 | 7 of 8 |
| Round 2, new answers | 8 | 6 of 8 as first marked, 8 of 8 after two marks were corrected ² |

² I had marked two wrong answers as right. I corrected them after seeing the results.

**No wrong answer got a tick.** In round 1 he was too strict with good answers, so we fixed that. This is a small test, with only my marks and no real students.

<details>
<summary><b>How marking works</b></summary>

In Hinglish and English, for each missing fact we ask Prism one yes or no question, and it says how likely "yes" is. Sarvam-105B reads the same chat at the same moment.

| Prism's "yes" | What happens |
|---|---|
| 75% or more | It counts |
| 15% or less | Not yet. Chiku gives a hint |
| In between, or no answer from Prism | Sarvam-105B decides, and its yes needs a quote that the student really said |

Sarvam says Prism is [sure of itself less often in Indian languages](https://docs.sarvam.ai/api/token-factory/models/sarvam-prism) than in English, so it never decides the unsure ones. In the nine translated languages Prism isn't used, and Sarvam-105B marks alone. Which languages use it is one setting, `PRISM_LANGUAGES` in [`lib/sarvam.ts`](lib/sarvam.ts).

Code in [`lib/marking.ts`](lib/marking.ts) then has the last word:

- **Repeating Chiku's question, or reciting his explanation, does not count.** Picking the right number from his question does: "8 tukde hain, maine 1 khaya. Neeche kya likhun?"
- **The marking knows what he asked.** With a hint or a question from the lesson, Prism and Sarvam-105B also get our own note of what a right answer says, so a short answer can be matched to its fact. That note never counts as the student's words.
- **A wrong or half-right answer is a "not yet".** The student gets a hint instead.
- **If the marking itself fails, no hint is used.** The student can send the same answer again.
- Language, accent, grammar and missing terms are not part of any mark.

The key facts and what counts for each are in the lesson's file. [`lessons/fixed-deposit.ts`](lessons/fixed-deposit.ts) was checked against [RBI](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12825) and [NCFE](https://ncfe.org.in/faqs/banking/). [`lessons/water-cycle.ts`](lessons/water-cycle.ts) was checked against [NCERT's Class 6 Science book, chapter 8](https://ncert.nic.in/textbook/pdf/fecu108.pdf). [`lessons/fractions.ts`](lessons/fractions.ts) was checked against [NCERT's Class 6 Maths book, chapter 7](https://ncert.nic.in/textbook/pdf/fegp107.pdf). The key terms are the ones in NCERT books, except "penalty", which comes from the [Class 7 Financial Education Workbook](https://ncfe.org.in/wp-content/uploads/2023/12/Class_7th.pdf).

</details>

<details>
<summary><b>The full test, with all 16 answers</b></summary>

At [/marking-test](https://samjhao-sarvam.vercel.app/marking-test), you mark [answers that we made up](lessons/samples.ts), and only then see what Prism and Sarvam-105B say. I did it twice on 26 December.

**In both rounds, no wrong answer got a tick.** In round 1 he was too strict with good answers, so we changed three things:

- Each key fact became one plain sentence. Before, some held two or three claims, so a simple right answer looked incomplete.
- 105B's instructions no longer show "no" as the example answer.
- What counts now follows my marks.

The one miss in round 2 is in bold below: Prism said a firm no at 28%, though 105B said yes. So Prism now only says no alone at 15% or less, not 30%. By these numbers that answer would pass and no other would change, but we have not run a third round. On 28 December both also began to get our note on what a right answer says, so these results are from before that.

<details>
<summary>All 16 answers, with Prism's "yes" and what 105B said</summary>

| Answer | Me | Round 1 | Round 2 |
|---|---|---|---|
| "Paise bank ko de do, ek saal tak chhoona nahi hai." | yes | 86%, no | 94%, yes |
| "FD matlab bank mein paise safe rehte hain." | no ¹ | 27%, no | 32%, no |
| "Jab mann kare daalo, jab mann kare nikaalo." | no | 6%, no | 5%, no |
| "Hazaar rakhe toh baad mein hazaar se thode zyada milte hain." | yes | 41%, no | 96%, yes |
| "Usme interest hota hai." | yes | 12%, no | 39%, yes |
| "Bank paise sambhalta hai, toh hum bank ko thoda extra dete hain." | no | 33%, no | 49%, no |
| "Beech mein tod di toh utna nahi milega jitna bola tha." | yes | 59%, no | 92%, yes |
| "Beech mein nikaalna nahi chahiye." | yes | 21%, no | **28%, yes** |
| "Paise lock ho jaate hain, paanch saal baad khulte hain." | yes |  | 93%, yes |
| "Har mahine bank jaake paise daalte hain." | no |  | 8%, no |
| "Sau daale the, ek sau saat mil gaye." | yes |  | 95%, yes |
| "Bank humare paise wapas kar deta hai, utne hi." | no |  | 4%, no |
| "Jaldi nikaala toh byaj kat jaata hai." | yes |  | 92%, yes |
| "Beech mein nikaalo toh bhi poora hi milta hai." | no ² |  | 9%, no |
| "Kapde sookhte hain toh unka paani hawa mein chala jaata hai." | yes |  | 69%, yes |
| "Baadal dhuen se bante hain." | no ² |  | 6%, no |

¹ Marked yes in round 1. I then decided that it needs something about time.
² First marked yes. Both answers are wrong, and I corrected my marks after seeing the results.

</details>

This is a small test: 16 made-up answers and only my marks. None of them is about fractions, the newest lesson. It says nothing yet about real students or noisy recordings.

</details>

<details>
<summary><b>How Chiku's own lines are checked</b></summary>

Hints, explanations and questions are written by us, in each lesson's file. When the student goes off topic in Hinglish or English, a model writes the line, and the server checks it in [`lib/checkReply.ts`](lib/checkReply.ts) before Chiku says it. It must be one question of 14 words or fewer. It must not just say the student's own words back to them. It must not call the student wrong, or use an answer word such as "interest" before the student has. If a line fails, the model gets one more try. After that, Chiku uses a prepared line.

These are simple word checks, so they catch the common slips and not every possible one.

</details>

## Design decisions

- **Never hold a button.** Holding a button through a long explanation is tiring, and easy to let go of by accident.
- **"Pata nahi" is always there on the student's turn.** Not knowing is a normal place to start, not an error.
- **No scores and no comments on accent.**

<details>
<summary><b>More design decisions</b></summary>

- **The mic invites, and never rushes.** It opens when it is your turn, and waits quietly if you are not ready. Before it stops, it warns you for a second, and speaking again cancels that.
- **He needs you before he asks for anything.** The first thing you do is turn his "?" into a "!", which is the idea of the whole app, and the first thing he says is that he doesn't get it. We dropped the questions about class and subject, because every class sees the same three lessons.
- **The homepage lets you try it.** Each scene has one short line and at most one thing to do. We assume that a visitor gives it a minute.
- **One line, one Chiku, one colour.** Every screen before a lesson has one large sentence and one thing to do. A topic's colour goes with it into the lesson, and the notebook stays white, so that it is easy to read.
- **Only Chiku has white in his eyes.** They follow your finger and read along as you type your name. The topics have plain dark eyes, so he is the one who is alive.
- **Your name, but not in every line.** He says it when he asks for a topic, at his first "Ohhh!" and when he has understood everything.
- **Hands-free, like a real chat.** You tap your way to a topic. From then on you and Chiku take turns, and you can see and hear whose turn it is. When the mic opens there is a soft "ting", the button grows, and blue rings flow out of it, even before you speak. They reach further with your voice. When it is off, the button is smaller and still, with a speaker on it while Chiku talks. We changed this after my sister wasn't sure if the mic was on.
- **One fact, one page.** The notebook starts with only the topic and fills in as you talk, so there is no list of blanks to get through. It holds only the student's words. Chiku's questions are in his speech bubble, so nothing has to be read twice, and a hint there leaves out the small talk that he says aloud. Small ticks at the top show what he already understands.
- **Your words appear as you speak.** You can see that you are being heard. The API key stays on the server: the sound passes through it on the way to Sarvam.
- **Little waiting.** Your recording is already sent while you pause, "Ohhh!" comes before his next line is ready, and the help you may need next is voiced while you talk. Add `?time` to the link to see how long each step took.
- **Chiku's hair shows his mood.** It curls into a "?" when he is curious and winds into a coil when he thinks. It shoots up into a "!" when he gets it.
- **Small sounds and surprises, no pressure.** The pencil scratches, each tick pops and pages rustle, and a soft "ting" says that the mic has opened. None of them plays while it records. If you are quiet for 6 seconds, Chiku plays with his hair or drops his pencil, and the first sound you make brings him back.
- **A tick is only ever earned.** A topic without one shows nothing, not an empty space.

</details>

## When things go wrong

A noisy room, a blocked mic or lost internet each gets its own simple fix, and the student never has to repeat an answer after a lost connection.

<details>
<summary><b>All the real-life cases handled</b></summary>

| What happens | What the student gets |
|---|---|
| A small phone, or the browser's bars take up space | The home screen shrinks to what can really be seen, so no button is cut off |
| Mic is blocked, missing, busy or not supported | A different fix for each, in simple Hinglish |
| The student is still thinking | The mic waits 7 seconds when it opened by itself, then switches off. Nothing is sent, and there is no error: "Aaram se socho. Ready ho toh tap karo." |
| Nothing understood | A nudge to move closer and try again |
| Background noise, such as a fan or traffic | The mic compares each moment with the quietest ones around it, in the pitch range of speech, so a voice has to stand out from the room. If the room is too loud to tell, Chiku asks the student to hold the phone close and tap when done. Other people talking nearby can still be taken for the student |
| The student jokes or goes off topic | Chiku giggles and slides back to his question. It doesn't use up a hint. After three in a row, he suggests a break |
| The live words stop or never start | The student just keeps talking. The whole recording is sent at the end anyway |
| Internet drops, or a reply fails | "Phir se bhejo" sends the same answer again, with no need to repeat it |
| Chiku's voice fails, or the browser blocks sound | His question is still on screen, and "Phir se suno" plays it if the sound was blocked |
| A translation fails or is slow | The app asks again a few times. A line that still isn't there is said in English, and tried again later |
| Too many requests from one connection | A limit set in Vercel's firewall pauses them for a few minutes. Chiku says that he is busy, and the student can send the same answer again |
| A long answer | Recording stops at 25 seconds, with a warning 5 seconds before |
| A mention of danger or serious distress | The model is asked to flag it. The game then stops and points them to a trusted adult |

</details>

## Teach from your own book

An experiment: photograph a page, and Chiku asks to be taught it. No person has checked these lessons, and the app says so.

<details>
<summary><b>How it works, and what the first pages taught us</b></summary>

An experiment, in Hinglish and English. The student photographs one page, and Chiku asks to be taught it. No person has checked these lessons, and the app says so.

1. **Document AI** reads the page.
2. **Sarvam-105B** writes the lesson, in the same shape as ours. What kind depends on one question: is there an answer to copy?
   - *An idea*: every key fact must point to a sentence on the page. If the page only asks a question, Sarvam-105B takes the core concept behind it, and the second reader has to agree with every fact ([`lib/pageLesson.ts`](lib/pageLesson.ts)).
   - *A problem to solve*: Chiku only guides. He has a hint and two smaller questions for each step, and then says to ask the teacher. He doesn't know the answer: we never ask a model to work it out, and code blocks any number that isn't printed in the problem. He never says if theirs is right ([`lib/pageProblem.ts`](lib/pageProblem.ts), [`lib/guide.test.ts`](lib/guide.test.ts)).
3. **Gemma 4 from Token Factory**, the second reader, looks for untrue facts and hints that say too much ([`lib/pageChecker.ts`](lib/pageChecker.ts)).

**What the first pages taught us.** Real textbook pages failed at first, for small reasons: a short page had only two ideas when we asked for three, or one badly written line cost the whole lesson. Now two ideas are enough, good lines are kept from every try, and simple lines replace bad ones. We then tried six pages of our own on the live app. Three became lessons, one didn't, and two stopped because we had sent too many requests at once. Several hints didn't fit their idea. So Chiku's lines for a lesson are now written together, in one request. We have not yet tried that version with real pages, which is why this is a quiet button below our own lessons.

The lesson lasts for one chat. The browser keeps it locked, and our server stores nothing ([`lib/pass.ts`](lib/pass.ts)). Sarvam keeps the photo for [45 days by default](https://docs.sarvam.ai/doc-ai/resources/data-retention), so Chiku asks for a photo with no people in it.

</details>

## Run it yourself

You need [Node](https://nodejs.org) 22.18 or newer and a [Sarvam API key](https://dashboard.sarvam.ai).

1. Get the code and install it:

   ```bash
   git clone https://github.com/amannn17/samjhao_sarvam.git
   cd samjhao_sarvam
   npm install
   cp .env.example .env.local
   ```

2. Open `.env.local` and paste your key after `SARVAM_API_KEY=`.
3. Start it:

   ```bash
   npm run dev
   ```

4. Open [localhost:3000/start](http://localhost:3000/start), allow the mic and teach Chiku.

On your computer, your words appear after you finish speaking. To see them live, use `npx vercel dev` instead of `npm run dev`.

<details>
<summary><b>Other links, checks and how to add a topic</b></summary>

Open http://localhost:3000 for the homepage, or `/start` for the app. Each lesson also has its own link, such as `/water-cycle` or `/fractions`. The live words need Vercel's connection: use `npx vercel dev` to see them on your computer. With `npm run dev`, everything else works and your words appear after you finish.

Checks: `npm test`, `npm run typecheck` and `npm run build`.

To change what Chiku says about the topic, edit its file in [`lessons`](lessons). To add a topic, write a file like those, with its English words in [`lessons/english.ts`](lessons/english.ts), which the other languages are translated from. Then list it in [`lessons/index.ts`](lessons/index.ts), where its name becomes its link, and in [`lessons/syllabus.ts`](lessons/syllabus.ts), which holds the topics on the home screen, with their colour and character. The characters are drawn in [`components/Character.tsx`](components/Character.tsx). The homepage is in [`components/story`](components/story). What he says in every lesson is in [`lib/lines.ts`](lib/lines.ts), and on the home screen in [`lib/homeLines.ts`](lib/homeLines.ts). To change his voice, edit `VOICES` in [`lib/chiku.ts`](lib/chiku.ts).

</details>

## Limits and process

- We have not measured whether this improves learning.
- This app doesn't save audio or conversations. Speech and text go to Sarvam to be processed.
- Designed by a product designer and built with Claude during the hackathon.

<details>
<summary><b>What is kept, and where</b></summary>

This app does not save audio or conversations. Your language, your name if you gave one, and which topics have a tick are kept on your own phone, with the app's text in your language. The name is sent to Sarvam when Chiku says it aloud, so a nickname is fine. Our server doesn't keep it. The chat stays in the browser until it is closed. Speech and text are sent to Sarvam to be processed.

</details>

## Next

- More tries of [teaching from your own book](#teach-from-your-own-book) with real pages
- A bigger fairness test, with more people marking
- Fluent speakers to check the nine new languages
- More lessons
