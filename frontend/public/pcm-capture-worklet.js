class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetSampleRate = 16000;
    this.bufferSize = 1600; // 100ms chunks at 16 kHz
    this.outBuffer = new Int16Array(this.bufferSize);
    this.outIndex = 0;
    this.resamplePos = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0) return true;
    const channelData = input[0];
    if (!channelData || channelData.length === 0) return true;

    const srcRate = sampleRate; // Global inside AudioWorkletGlobalScope
    if (srcRate === this.targetSampleRate) {
      for (let i = 0; i < channelData.length; i++) {
        this.pushSample(channelData[i]);
      }
    } else {
      const ratio = srcRate / this.targetSampleRate;
      while (this.resamplePos < channelData.length) {
        const idx = Math.floor(this.resamplePos);
        const frac = this.resamplePos - idx;
        const s0 = channelData[idx];
        const s1 = idx + 1 < channelData.length ? channelData[idx + 1] : s0;
        const interpolated = s0 + (s1 - s0) * frac;
        this.pushSample(interpolated);
        this.resamplePos += ratio;
      }
      this.resamplePos -= channelData.length;
    }

    return true;
  }

  pushSample(floatSample) {
    const clamped = Math.max(-1, Math.min(1, floatSample));
    const int16 = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    this.outBuffer[this.outIndex++] = int16;

    if (this.outIndex >= this.bufferSize) {
      const copy = new Int16Array(this.outBuffer);
      this.port.postMessage(copy.buffer, [copy.buffer]);
      this.outIndex = 0;
    }
  }
}

registerProcessor('pcm-capture-processor', PcmCaptureProcessor);
