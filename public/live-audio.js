// Runs beside the page while the mic is open. It turns the sound into small
// 16 kHz pieces, about ten a second, ready to send to Sarvam.
const RATE = 16000;
const PIECE = 1600;

class LiveAudio extends AudioWorkletProcessor {
  constructor() {
    super();
    this.piece = new Int16Array(PIECE);
    this.filled = 0;
    this.sum = 0;
    this.count = 0;
    this.clock = 0;
    this.port.onmessage = () => {
      // The student has finished: send what is left, then say so.
      if (this.filled) this.port.postMessage(this.piece.slice(0, this.filled).buffer);
      this.port.postMessage(null);
      this.ended = true;
    };
  }

  process([input]) {
    if (this.ended) return false;
    const sound = input[0];
    if (!sound) return true;
    for (const s of sound) {
      // Average the samples that fall into each 16 kHz step.
      this.sum += s;
      this.count++;
      this.clock += RATE;
      if (this.clock < sampleRate) continue;
      this.clock -= sampleRate;
      const v = Math.max(-1, Math.min(1, this.sum / this.count));
      this.sum = this.count = 0;
      this.piece[this.filled++] = v * 0x7fff;
      if (this.filled < PIECE) continue;
      this.port.postMessage(this.piece.slice().buffer);
      this.filled = 0;
    }
    return true;
  }
}

registerProcessor("live-audio", LiveAudio);
