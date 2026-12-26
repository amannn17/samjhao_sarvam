// A piece of Chiku's voice. It can start playing before all of it has arrived.
export class Sound {
  parts: Uint8Array[] = [];
  over = false;
  private waiting: (() => void)[] = [];

  static from(base64: string): Sound {
    const sound = new Sound();
    sound.add(base64);
    sound.end();
    return sound;
  }

  get empty() {
    return this.parts.length === 0;
  }

  add(base64: string) {
    if (this.over) return;
    this.parts.push(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));
    this.wake();
  }

  end() {
    this.over = true;
    this.wake();
  }

  private wake() {
    this.waiting.forEach((go) => go());
    this.waiting = [];
  }

  /** Part number i once it is here, or null if the voice ends before it. */
  async part(i: number): Promise<Uint8Array | null> {
    while (!this.parts[i] && !this.over) await new Promise<void>((go) => this.waiting.push(go));
    return this.parts[i] ?? null;
  }

  /** All of it, once it has arrived. */
  async whole(): Promise<Blob> {
    while (!this.over) await new Promise<void>((go) => this.waiting.push(go));
    return new Blob(this.parts as BlobPart[], { type: "audio/mpeg" });
  }
}
