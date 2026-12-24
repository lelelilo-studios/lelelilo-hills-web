class Hills extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const m = new WebAssembly.Module(o.processorOptions.module);
    this.x = new WebAssembly.Instance(m, {}).exports;
    this.x.begin(sampleRate);
    this.port.onmessage = e => {
      const { tone, cues, line, voice } = e.data, x = this.x;
      const put = (at, w) => new Float32Array(x.memory.buffer, at, w.length).set(w);
      if (tone) { put(x.words(), tone); x.tell(); }
      if (cues) for (let i = 0; i < cues.length; i += 3) { put(x.words(), cues.subarray(i, i + 3)); x.cue(); }
      if (voice) { put(x.room(voice.length), voice); x.voice(line); }
    };
  }
  process(_, [out]) {
    const n = out[0].length, at = this.x.fill(n), b = this.x.memory.buffer;
    out[0].set(new Float32Array(b, at, n));
    if (out[1]) out[1].set(new Float32Array(b, at + 4096, n));
    return true;
  }
}
registerProcessor('hills', Hills);
