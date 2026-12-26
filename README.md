# Samjhao

**You learn a topic by teaching it aloud to Chiku, a curious 8-year-old AI sibling. If Chiku gets it, you've got it.**

**Try it: [samjhao-sarvam.vercel.app](https://samjhao-sarvam.vercel.app)**

![Chiku draws the whole topic in his notebook while he explains it](docs/talk-screen.png)

*The chat in this picture is an example we wrote.*

*Built from scratch for the Sarvam Year-End Hackathon, December 2026. Track: Learn a New Skill.*

## Why

I was observing students take a TAP (The Apprentice Project) assessment that included financial literacy. They had been taught fixed deposits, yet they were totally confused about what one was. What surprised me was that these were engaged students.

**They were engaged. They'd been taught it. They still couldn't tell me what it was.**

I believe part of the reason is that they never had to explain it in their own words. So Samjhao turns it around: the student does the explaining, and Chiku does the asking.

Samjhao is for students aged about 11 to 17, learning alone on a shared or low-cost phone, who are more comfortable speaking Hindi or Hinglish than writing formal answers. It is an independent project, not a TAP product.

## What works today

Two lessons, each a full spoken conversation: [fixed deposit](https://samjhao-sarvam.vercel.app) and the [water cycle](https://samjhao-sarvam.vercel.app/water-cycle).

1. Tap "Shuru karo" and Chiku asks his first question aloud.
2. When he finishes speaking, the mic opens by itself. The first time, your browser asks if it may use it.
3. Explain in Hindi, English or a mix. Your words appear in pencil in Chiku's notebook while you speak, with Hindi in its own script, and change to English letters when you finish. The mic stops after 2 seconds of silence, or when you tap it.
4. Chiku reacts to what you said and stays on one idea until it is settled, with one question at a time. He remembers the whole chat, so he can bring back an example you gave earlier.
5. When an idea becomes clear he goes "Ohhh!" and writes it in his notebook, **in your own words**, in blue ink with a tick. Then the page flips to his next question.
6. The last page shows everything at once. He says what he understood and what is still open. If something is, he offers to try it again.

An example we wrote, to show the idea:

| Who | Says |
|---|---|
| Student | "FD matlab bank mein paise rakhna, jaise meri mummy rakhti hain." |
| Chiku | "Achha! Gullak mein bhi toh rakh sakta hoon. Bank kyun?" |
| Student | "Bank mein ek saal ke liye rakhte hain, phir thode zyada paise milte hain." |
| Chiku | "Ohhh!" *(writes)* "Aur kitne paise milenge, yeh kab pata chalta hai?" |

### One set of rules for every lesson

What Chiku does next depends only on the reply, never on the topic. The rules are in [`lib/rules.ts`](lib/rules.ts), and each lesson is one file.

| The reply is | Chiku |
|---|---|
| Clear | Goes "Ohhh!", ticks it and moves to the next idea |
| Partly there, wrong, or "Pata nahi" | Gives the next bit of help, below |
| Off topic | Giggles and asks again. No hint is used |

**Stuck?** Tap "Pata nahi", or just say it. A wrong answer gets the same help, and Chiku never says that it was wrong:

1. **One direct hint:** "Bank un paison se apna kaam karta hai. Toh badle mein tumhe kya dega?"
2. **The whole topic, drawn.** If the hint wasn't enough, Chiku explains all of it once, in four short steps. One drawing grows in his notebook as he talks.
3. **Then he asks about it.** The page flips, so the drawing is out of sight, and he asks about one part at a time. The questions are new situations, to see if you can use the idea and not only repeat it.
4. **An unexpected answer is not dropped.** He flips back to the drawing, shows the part that matters and asks in an easier way. If that doesn't work either, he tells you the answer, leaves a "?" and asks about the next part. After two like that in a row, he suggests a break.

Reciting his explanation does not earn a tick, but a short answer that shows the idea does.

### Drawings that arrange themselves

A lesson never places its drawing by hand. It picks a layout and says which icons and words belong to each step, and [`lib/layouts.ts`](lib/layouts.ts) finds a place for everything. All lessons share the 25 icons in [`lib/icons.ts`](lib/icons.ts), so every drawing looks like Chiku's.

| Layout | How it looks | Used by |
|---|---|---|
| `steps` | Up to four rows, from top to bottom | Fixed deposit |
| `cycle` | Three or four steps that go round, back to the first | Water cycle |

## Sarvam products

| Product | What it does here | Where |
|---|---|---|
| Saaras (`saaras:v4`), live | Shows the student's words while they speak | `openLiveListening` in [`lib/sarvam.ts`](lib/sarvam.ts), passed on by [`lib/relay.ts`](lib/relay.ts) |
| Saaras (`saaras:v4`), full recording | Gives the finished text that Chiku goes by. It is told which lesson words to expect, but never the answer words | `transcribe` in [`lib/sarvam.ts`](lib/sarvam.ts) |
| Sarvam-105B (`sarvam-105b`) | Checks which ideas the student has explained | [`lib/marking.ts`](lib/marking.ts) |
| Sarvam-105B for conversations (`sarvam-105b-conversations`) | Writes Chiku's next line. It is the same model, tuned for live talk. If it isn't available, `sarvam-105b` takes over | prompt in [`lib/chiku.ts`](lib/chiku.ts), both called from `chat` in [`lib/sarvam.ts`](lib/sarvam.ts) |
| Bulbul (`bulbul:v4-flash`) | Speaks as Chiku, starting while the rest of the line is still being made. A short "Hmm…" plays only if a reply takes long | `speakLive` in [`lib/sarvam.ts`](lib/sarvam.ts) |

## Fair marking

One model call checks the answer, and a separate one writes Chiku's line. The one that speaks is never told the key ideas, so it has less chance to give them away.

The model only suggests marks. Code in [`lib/marking.ts`](lib/marking.ts) then decides:

- **Every clear or partly clear mark needs a quote**, and the quote must really be in what the student said. If a tick's quote isn't, the model gets one more try, and then the idea stays open.
- **Repeating Chiku's question, or reciting his explanation, does not count.**
- **A mistaken idea is never clear.** The student gets a hint instead.
- **A clear idea stays clear**, unless the student later says something wrong about it.
- Language, accent and grammar are not part of any mark.

The key ideas and what counts as clear are in each lesson's file. [`lessons/fixed-deposit.ts`](lessons/fixed-deposit.ts) was checked against [RBI](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12825) and [NCFE](https://ncfe.org.in/faqs/banking/). [`lessons/water-cycle.ts`](lessons/water-cycle.ts) was checked against [NCERT's Class 6 Science book, chapter 8](https://ncert.nic.in/textbook/pdf/fecu108.pdf).

We have not yet compared these marks with a person's. That test is next, and its real results will go here.

## Chiku's rules are checked, not only requested

Before Chiku says a line that the model wrote, the server checks it in [`lib/checkReply.ts`](lib/checkReply.ts). It must be one question, 14 words or fewer, and not one he has already asked. It must not just say the student's own words back to them. It must not call the student wrong, or use an answer word such as "interest" before the student has. If a line fails, the model gets one more try. After that, Chiku uses a prepared question about the same idea.

These are simple word checks, so they catch the common slips and not every possible one.

## Real-life cases handled

| What happens | What the student gets |
|---|---|
| Mic is blocked, missing, busy or not supported | A different fix for each, in simple Hinglish |
| The student is still thinking | The mic waits 7 seconds when it opened by itself, then switches off. Nothing is sent, and there is no error: "Aaram se socho. Ready ho toh tap karo." |
| Nothing understood | A nudge to move closer and try again |
| Background noise, such as a fan | The mic learns how loud the room is, so steady noise is less likely to count as speech |
| The student jokes or goes off topic | Chiku giggles and slides back to his question. It doesn't use up a hint. After three in a row, he suggests a break |
| The live words stop or never start | The student just keeps talking. The whole recording is sent at the end anyway |
| Internet drops, or a reply fails | "Phir se bhejo" sends the same answer again, with no need to repeat it |
| Chiku's voice fails, or the browser blocks sound | His question is still on screen, and "Phir se suno" plays it if the sound was blocked |
| A long answer | Recording stops at 25 seconds, with a warning 5 seconds before |
| A mention of danger or serious distress | The model is asked to flag it. The game then stops and points them to a trusted adult |

## Run it yourself

You need Node 22.18 or newer and a [Sarvam API key](https://dashboard.sarvam.ai).

```bash
npm install
cp .env.example .env.local   # then add your key to .env.local
npm run dev
```

Open http://localhost:3000. The live words need Vercel's connection: use `npx vercel dev` to see them on your computer. With `npm run dev`, everything else works and your words appear after you finish.

Checks: `npm test`, `npm run typecheck` and `npm run build`.

To change what Chiku says about the topic, edit its file in [`lessons`](lessons). To add a topic, write a file like those and list it in [`lessons/index.ts`](lessons/index.ts). Its name there becomes its link. What he says in every lesson is in [`lib/lines.ts`](lib/lines.ts). To change his voice, edit `VOICE` in [`lib/chiku.ts`](lib/chiku.ts).

## Design decisions

- **Never hold a button.** Holding a button through a long explanation is tiring, and easy to let go of by accident.
- **The mic invites, and never rushes.** It opens when it is your turn, and waits quietly if you are not ready. Before it stops, it warns you for a second, and speaking again cancels that.
- **Hands-free, like a real chat.** You tap once to start. After that you and Chiku take turns, and a blue edge shows whenever the mic is on.
- **One idea, one page.** The notebook starts with only the topic and fills in as you talk, so there is no list of blanks to get through. Small ticks at the top show what he already understands.
- **Your words appear as you speak.** You can see that you are being heard. The API key stays on the server: the sound passes through it on the way to Sarvam.
- **Little waiting.** Your recording is already sent while you pause, "Ohhh!" comes before his next line is ready, and the help you may need next is voiced while you talk. Add `?time` to the link to see how long each step took.
- **"Pata nahi" is always there on the student's turn.** Not knowing is a normal place to start, not an error.
- **Chiku's hair shows his mood.** It curls into a "?" when he is curious and winds into a coil when he thinks. It shoots up into a "!" when he gets it.
- **No scores and no comments on accent.**

## Limits and process

- We have not measured whether this improves learning.
- This app does not save audio or conversations. The chat stays in the browser until it is closed. Speech and text are sent to Sarvam to be processed.
- Designed by a product designer and built with Claude during the hackathon.

## Next

- A fairness test: our own marks on sample answers, compared with Chiku's
- More lessons, and a way to choose one in the app
