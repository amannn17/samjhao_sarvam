import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { relay } from "./relay.ts";

class FakeSocket extends EventEmitter {
  readyState: number;
  sent: string[] = [];
  constructor(readyState = 1) {
    super();
    this.readyState = readyState;
  }
  send(data: string | Buffer) {
    this.sent.push(data.toString());
  }
  close() {
    if (this.readyState === 3) return;
    this.readyState = 3;
    this.emit("close");
  }
  says(event: object) {
    this.emit("message", Buffer.from(JSON.stringify(event)), false);
  }
}
const sound = (s: string) => [Buffer.from(s), true] as const;

test("words come back live, and the finished text after the student stops", () => {
  const [student, sarvam] = [new FakeSocket(), new FakeSocket(0)];
  relay(student, sarvam);
  student.emit("message", ...sound("aa")); // before Sarvam has answered
  assert.deepEqual(sarvam.sent, []);
  sarvam.readyState = 1;
  sarvam.emit("open");
  assert.deepEqual(sarvam.sent, ['{"event":"speech_start"}', "aa"]);

  sarvam.says({ event: "transcript.partial", utterance_idx: 0, text: "बैंक में" });
  sarvam.says({ event: "transcript.partial", utterance_idx: 0, text: "बैंक में पैसे" });
  student.emit("message", Buffer.from("end"), false);
  assert.deepEqual(sarvam.sent.slice(-2), ['{"event":"speech_end"}', '{"event":"end"}']);
  sarvam.says({ event: "transcript.final", utterance_idx: 0, text: "bank mein paise" });
  sarvam.says({ event: "session.end" });
  assert.deepEqual(student.sent.map((s) => JSON.parse(s)), [
    { words: "बैंक में" },
    { words: "बैंक में पैसे" },
    { text: "bank mein paise" },
  ]);
  assert.equal(student.readyState, 3);
});

test("a session cut short never counts as the finished text", () => {
  const [student, sarvam] = [new FakeSocket(), new FakeSocket()];
  relay(student, sarvam);
  sarvam.says({ event: "transcript.final", utterance_idx: 0, text: "bank" });
  sarvam.says({ event: "session.end" });
  assert.deepEqual(student.sent, []);
  assert.equal(student.readyState, 3);
});

test("when the student leaves, Sarvam is closed too", () => {
  const [student, sarvam] = [new FakeSocket(), new FakeSocket()];
  relay(student, sarvam);
  student.close();
  assert.equal(sarvam.readyState, 3);
});
