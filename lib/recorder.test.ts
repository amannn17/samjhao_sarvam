import assert from "node:assert/strict";
import { test } from "node:test";
import { SILENCE_MS, watchForSilence } from "./recorder.ts";

/** Plays a list of [seconds, loudness] in a room, and reports what happened and when. */
function listen(parts: [number, number][], room = 0.004, patience = SILENCE_MS) {
  let t = 0;
  let level = 0;
  const events: string[] = [];
  const tick = watchForSilence(
    () => level,
    {
      onFading: (f) => events.push(f ? "fading" : "back"),
      onNoisy: () => events.push("noisy"),
      onQuiet: (spoke) => events.push(`${spoke ? "send" : "notStarted"} at ${(t / 1000).toFixed(1)}`),
    },
    patience,
    () => t,
  );
  for (const [seconds, loud] of parts) {
    for (let i = 0; i < seconds * 10; i++) {
      t += 100;
      // Real speech rises and falls, so every fourth check is a gap between words.
      level = loud > 0.02 && i % 4 === 3 ? room : loud;
      tick();
    }
  }
  return events;
}
const wait = SILENCE_MS / 1000;

test("sends the answer after the pause", () => {
  const events = listen([[2, 0.1], [wait + 1, 0.003]]);
  assert.equal(events[0], "fading");
  assert.match(events[1], /^send/);
});

test("speaking again during the cue carries on", () => {
  assert.deepEqual(listen([[2, 0.1], [wait - 0.5, 0.003], [2, 0.1]]), ["fading", "back"]);
});

test("a short thinking pause does not cut the student off", () => {
  assert.deepEqual(listen([[2, 0.1], [0.8, 0.003], [2, 0.1]]), []);
});

test("nothing said is never sent", () => {
  assert.deepEqual(listen([[wait + 1, 0.003]]).length, 1);
  assert.match(listen([[wait + 1, 0.003]])[0], /^notStarted/);
});

test("when the mic opens by itself, there is longer to start", () => {
  assert.deepEqual(listen([[wait + 2, 0.003], [2, 0.1]], 0.004, 7000), []);
  assert.match(listen([[8, 0.003]], 0.004, 7000)[0], /^notStarted at 7/);
});

test("a click or a cough is not an answer", () => {
  assert.match(listen([[1, 0.003], [0.1, 0.3], [wait + 1, 0.003]])[0], /^notStarted/);
});

test("a quiet voice still counts, even when it starts at once", () => {
  assert.match(listen([[3, 0.03], [wait + 1, 0.002]]).at(-1)!, /^send/);
});

test("a steady fan does not keep the mic open", () => {
  assert.match(listen([[2, 0.12], [wait + 1, 0.015]], 0.015).at(-1)!, /^send/);
});

test("a mic that only reports zero is left alone", () => {
  assert.deepEqual(listen([[10, 0]]), []);
});

/** A room whose noise goes up and down by a third, and a voice on top of it that does so far more. */
function inNoise(room: number, voice: number, from: number, to: number, until = 26) {
  let t = 0;
  let level = 0;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const events: string[] = [];
  const tick = watchForSilence(
    () => level,
    { onFading: () => {}, onNoisy: () => events.push("noisy"), onQuiet: (spoke) => events.push(`${spoke ? "send" : "notStarted"} at ${(t / 1000).toFixed(1)}`) },
    7000,
    () => t,
  );
  for (let i = 0; i < until * 10; i++) {
    t += 100;
    const speaking = t > from * 1000 && t <= to * 1000 && i % 4 !== 3;
    level = Math.hypot(room * (0.67 + 0.66 * random()), speaking ? voice * (0.6 + 0.8 * random()) : 0);
    tick();
  }
  return events;
}
const sentAt = (events: string[]) => Number(events.at(-1)!.match(/^send at (.+)/)?.[1]);

test("in any room, noise alone is not an answer, and the mic closes after the voice ends", () => {
  for (const room of [0.01, 0.02, 0.03, 0.045, 0.06]) {
    assert.match(inNoise(room, 0, 0, 0).at(-1)!, /^notStarted/, `only noise, ${room}`);
    const at = sentAt(inNoise(room, 0.2, 1, 6));
    assert.ok(at >= 7.5 && at <= 8.5, `voice until 6 s, room ${room}: sent at ${at}`);
  }
});

test("a loud room gets a tip and more time, a quiet one doesn't", () => {
  assert.deepEqual(inNoise(0.06, 0, 0, 0), ["noisy", "notStarted at 15.0"]);
  assert.deepEqual(inNoise(0.01, 0, 0, 0), ["notStarted at 7.0"]);
});

test("a fan that starts while they think is not a voice", () => {
  assert.match(listen([[2, 0.003], [10, 0.018]], 0.018, 7000).at(-1)!, /^notStarted/);
});

test("a long answer without a break is not cut off", () => {
  assert.deepEqual(inNoise(0.03, 0.2, 0.5, 20, 20), []);
});
