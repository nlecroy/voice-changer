import { BaseEffect } from './BaseEffect.js';

export class TelephoneEffect extends BaseEffect {
  inputNode: BiquadFilterNode;
  outputNode: DynamicsCompressorNode;

  private highpass: BiquadFilterNode;
  private lowpass: BiquadFilterNode;
  private waveshaper: WaveShaperNode;
  private compressor: DynamicsCompressorNode;

  constructor(ctx: AudioContext) {
    super(ctx);

    // Highpass at 300Hz
    this.highpass = ctx.createBiquadFilter();
    this.highpass.type = 'highpass';
    this.highpass.frequency.value = 300;
    this.highpass.Q.value = 0.7;

    // Lowpass at 3400Hz
    this.lowpass = ctx.createBiquadFilter();
    this.lowpass.type = 'lowpass';
    this.lowpass.frequency.value = 3400;
    this.lowpass.Q.value = 0.7;

    // Waveshaper for soft saturation
    this.waveshaper = ctx.createWaveShaper();
    this.waveshaper.curve = this.makeDistortionCurve(20);
    this.waveshaper.oversample = '4x';

    // Compressor for telephone-like dynamic compression
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -20;
    this.compressor.knee.value = 5;
    this.compressor.ratio.value = 8;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.1;

    // Chain: highpass -> lowpass -> waveshaper -> compressor
    this.highpass.connect(this.lowpass);
    this.lowpass.connect(this.waveshaper);
    this.waveshaper.connect(this.compressor);

    this.inputNode = this.highpass;
    this.outputNode = this.compressor;
  }

  private makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
    const n = 256;
    const buf = new ArrayBuffer(n * 4);
    const curve: Float32Array<ArrayBuffer> = new Float32Array(buf);
    const deg = Math.PI / 180;
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  setParam(_key: string, _value: number): void {
    // No params for telephone
  }

  dispose(): void {
    this.highpass.disconnect();
    this.lowpass.disconnect();
    this.waveshaper.disconnect();
    this.compressor.disconnect();
  }
}
