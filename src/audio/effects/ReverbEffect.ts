import { BaseEffect } from './BaseEffect.js';

export class ReverbEffect extends BaseEffect {
  inputNode: GainNode;
  outputNode: GainNode;

  private convolver: ConvolverNode;
  private dryGain: GainNode;
  private wetGain: GainNode;
  private currentDecay: number = 2.0;

  constructor(ctx: AudioContext) {
    super(ctx);

    this.inputNode = ctx.createGain();
    this.outputNode = ctx.createGain();
    this.convolver = ctx.createConvolver();
    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 0.5;
    this.wetGain = ctx.createGain();
    this.wetGain.gain.value = 0.5;

    this.convolver.buffer = this.generateIR(this.currentDecay);

    // input -> dry -> output
    this.inputNode.connect(this.dryGain);
    this.dryGain.connect(this.outputNode);

    // input -> convolver -> wet -> output
    this.inputNode.connect(this.convolver);
    this.convolver.connect(this.wetGain);
    this.wetGain.connect(this.outputNode);
  }

  private generateIR(decay: number): AudioBuffer {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * decay);
    const ir = this.ctx.createBuffer(2, length, sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = ir.getChannelData(c);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay * 0.5);
      }
    }
    return ir;
  }

  setParam(key: string, value: number): void {
    switch (key) {
      case 'decay':
        this.currentDecay = value;
        this.convolver.buffer = this.generateIR(value);
        break;
      case 'wet': {
        const wet = value;
        const dry = 1 - wet * 0.5;
        this.wetGain.gain.setTargetAtTime(wet, this.ctx.currentTime, 0.01);
        this.dryGain.gain.setTargetAtTime(dry, this.ctx.currentTime, 0.01);
        break;
      }
    }
  }

  dispose(): void {
    this.inputNode.disconnect();
    this.convolver.disconnect();
    this.dryGain.disconnect();
    this.wetGain.disconnect();
    this.outputNode.disconnect();
  }
}
