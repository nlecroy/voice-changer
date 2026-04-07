import { BaseEffect } from './BaseEffect.js';

export class RobotEffect extends BaseEffect {
  inputNode: GainNode;
  outputNode: GainNode;

  private amGain: GainNode;
  private oscillator: OscillatorNode;
  private oscGain: GainNode;
  private constantSource: ConstantSourceNode;
  private bandpass: BiquadFilterNode;

  constructor(ctx: AudioContext) {
    super(ctx);

    this.inputNode = ctx.createGain();
    this.outputNode = ctx.createGain();

    // AM modulation: oscillator modulates gain
    // We need gain to oscillate around a positive value, not go negative
    // Use ConstantSourceNode at 0.5 + oscillator scaled to 0.5
    this.amGain = ctx.createGain();
    this.amGain.gain.value = 0; // will be driven by oscillator + constant

    this.constantSource = ctx.createConstantSource();
    this.constantSource.offset.value = 0.5;

    this.oscillator = ctx.createOscillator();
    this.oscillator.type = 'sine';
    this.oscillator.frequency.value = 80;

    this.oscGain = ctx.createGain();
    this.oscGain.gain.value = 0.5;

    // oscillator -> oscGain -> amGain.gain
    // constantSource -> amGain.gain (adds DC offset)
    this.oscillator.connect(this.oscGain);
    this.oscGain.connect(this.amGain.gain);
    this.constantSource.connect(this.amGain.gain);

    // Bandpass to emphasize robotic frequencies
    this.bandpass = ctx.createBiquadFilter();
    this.bandpass.type = 'bandpass';
    this.bandpass.frequency.value = 1200;
    this.bandpass.Q.value = 0.5;

    // input -> amGain -> bandpass -> output
    this.inputNode.connect(this.amGain);
    this.amGain.connect(this.bandpass);
    this.bandpass.connect(this.outputNode);

    this.oscillator.start();
    this.constantSource.start();
  }

  setParam(key: string, value: number): void {
    if (key === 'frequency') {
      this.oscillator.frequency.setTargetAtTime(value, this.ctx.currentTime, 0.01);
    }
  }

  dispose(): void {
    this.oscillator.stop();
    this.constantSource.stop();
    this.inputNode.disconnect();
    this.amGain.disconnect();
    this.oscGain.disconnect();
    this.bandpass.disconnect();
    this.outputNode.disconnect();
  }
}
