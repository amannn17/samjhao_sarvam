# Samjhao

**You learn a topic by teaching it aloud to Chiku, a curious 8-year-old AI sibling. If Chiku gets it, you've got it.**

**Try it: [samjhao-sarvam.vercel.app](https://samjhao-sarvam.vercel.app)**

![Chiku listening on the talk screen](docs/talk-screen.png)

*Built from scratch for the Sarvam Year-End Hackathon, December 2026. Track: Learn a New Skill.*

## Why

I was observing students take a TAP (The Apprentice Project) assessment that included financial literacy. They had been taught fixed deposits, yet they were totally confused about what one was. What surprised me was that these were engaged students.

**They were engaged. They'd been taught it. They still couldn't tell me what it was.**

I believe part of the reason is that they never had to explain it in their own words. So Samjhao turns it around: the student does the explaining, and Chiku does the asking.

Samjhao is for students aged about 11 to 17, learning alone on a shared or low-cost phone, who are more comfortable speaking Hindi or Hinglish than writing formal answers. It is an independent project, not a TAP product.

## What works today

This is the first version, with one lesson: fixed deposit.

1. Tap "Shuru karo" and Chiku asks his first question aloud.
2. When the mic bounces, tap it and explain in Hindi, English or a mix. It stops by itself after 3 seconds of silence, or when you tap again.
3. Your words appear on screen while Chiku thinks.
4. Chiku asks one question back, aloud and in writing. Tap "Phir se suno" to hear him again.

An example we wrote, to show the idea:

| Who | Says |
|---|---|
| Student | "FD matlab bank mein paise rakhna." |
| Chiku | "Woh toh gullak mein bhi rakh sakta hoon. Bank kyun?" |

**Stuck?** Tap "Pata nahi". Chiku is relieved, not disappointed: "Mujhe bhi nahi pata! Chalo saath mein sochte hain." Then he asks something easy from daily life.

His notebook stays blank for now. It will fill in once he can mark ideas fairly.

## Sarvam products

| Product | What it does here | Where |
|---|---|---|
| Saaras (`saaras:v4`) | Turns the student's speech into text, with Hindi written in English letters | `transcribe` in [`lib/sarvam.ts`](lib/sarvam.ts) |
| Sarvam-105B (`sarvam-105b`) | Writes Chiku's question from what the student said | `chat` in [`lib/sarvam.ts`](lib/sarvam.ts), prompt in [`lib/chiku.ts`](lib/chiku.ts) |
| Bulbul (`bulbul:v4-flash`) | Speaks as Chiku | `speak` in [`lib/sarvam.ts`](lib/sarvam.ts) |

## Chiku's rules are checked, not only requested

Before Chiku says a line that the model wrote, the server checks it in [`lib/checkReply.ts`](lib/checkReply.ts). It must be one question, 20 words or fewer. It must not call the student wrong, or use an answer word such as "interest" before the student has. If a line fails, the model gets one more try. After that, Chiku uses a prepared question.

These are simple word checks, so they catch the common slips and not every possible one.

## Real-life cases handled

| What happens | What the student gets |
|---|---|
| Mic is blocked, missing, busy or not supported | A different fix for each, in simple Hinglish |
| The student is still thinking | The mic switches off, nothing is sent, and there is no error: "Aaram se socho. Ready ho toh tap karo." |
| Nothing understood | A nudge to move closer and try again |
| Background noise, such as a fan | The mic learns how loud the room is, so steady noise is less likely to count as speech |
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

Open http://localhost:3000. Checks: `npm test`, `npm run typecheck` and `npm run build`.

To change what Chiku says, edit [`lessons/fixed-deposit.ts`](lessons/fixed-deposit.ts). To change his voice, edit `VOICE` in [`lib/chiku.ts`](lib/chiku.ts).

## Design decisions

- **Tap, not hold.** Holding a button through a long explanation is tiring, and easy to let go of by accident.
- **The mic invites, and never rushes.** It bounces once when it is your turn. Before it stops, it warns you for a second, and speaking again cancels that.
- **"Pata nahi" is always there on the student's turn.** Not knowing is a normal place to start, not an error.
- **Chiku's hair shows his mood.** It curls into a "?" when he is curious and winds into a coil when he thinks.
- **No scores and no comments on accent.**

## Limits and process

- We have not measured whether this improves learning.
- This app does not save audio or conversations. Speech and text are sent to Sarvam to be processed.
- Designed by a product designer and built with Claude during the hackathon.

## Next

- Fair marking against four key ideas, with the student's own words as proof
- A full path for students who start with "Pata nahi"
- The notebook as a map of what was clear, shaky or not yet explained, with a retry
