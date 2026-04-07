class PitchShiftProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      {
        name: 'pitchFactor',
        defaultValue: 1.0,
        minValue: 0.25,
        maxValue: 4.0,
        automationRate: 'k-rate'
      }
    ];
  }

  constructor() {
    super();
    this._bufferSize = 4096;
    this._buffer = new Float32Array(this._bufferSize);
    this._writePos = 0;
    this._readPos = 0;
    this._grainSize = 512;
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0]?.[0];
    const output = outputs[0]?.[0];
    if (!input || !output) return true;

    const pitchFactor = parameters.pitchFactor[0];

    for (let i = 0; i < input.length; i++) {
      // Write to circular buffer
      this._buffer[this._writePos % this._bufferSize] = input[i];
      this._writePos++;

      // Read at pitch-shifted rate with linear interpolation
      const readIdx = Math.floor(this._readPos) % this._bufferSize;
      const nextIdx = (readIdx + 1) % this._bufferSize;
      const frac = this._readPos - Math.floor(this._readPos);
      output[i] = this._buffer[readIdx] * (1 - frac) + this._buffer[nextIdx] * frac;
      this._readPos += pitchFactor;

      // Keep read position from getting too far from write position
      const diff = this._writePos - this._readPos;
      if (diff < this._grainSize) {
        this._readPos -= this._grainSize * 0.5;
      }
      if (diff > this._bufferSize * 0.75) {
        this._readPos += this._grainSize * 0.5;
      }
    }

    return true;
  }
}

registerProcessor('pitch-shift-processor', PitchShiftProcessor);
