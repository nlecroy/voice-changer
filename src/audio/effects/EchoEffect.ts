import { BaseEffect } from './BaseEffect.js';

export class EchoEffect extends BaseEffect {
  inputNode: GainNode;
  outputNode: GainNode;

  private delay: DelayNode;
  private feedback: GainNode;
  private dryGain: GainNode;
  private wetGain: GainNode;
  private sumNode: GainNode;

  constructor(ctx: AudioContext) {
    super(ctx);

    this.inputNode = ctx.createGain();
    this.outputNode = ctx.createGain();
    this.delay = ctx.createDelay(2.0);
    this.delay.delayTime.value = 0.3;
    this.feedback = ctx.createGain();
    this.feedback.gain.value = 0.4;
    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 0.5;
    this.wetGain = ctx.createGain();
    this.wetGain.gain.value = 0.5;
    this.sumNode = ctx.createGain();

    // input -> dry -> sum
    this.inputNode.connect(this.dryGain);
    this.dryGain.connect(this.sumNode);

    // input -> delay -> wet -> sum (with feedback loop)
    this.inputNode.connect(this.delay);
    this.delay.connect(this.feedback);
    this.feedback.connect(this.delay); // feedback loop
    this.delay.connect(this.wetGain);
    this.wetGain.connect(this.sumNode);

    this.sumNode.connect(this.outputNode);
  }

  setParam(key: string, value: number): void {
    switch (key) {
      case 'delay':
        this.delay.delayTime.setTargetAtTime(value, this.ctx.currentTime, 0.01);
        break;
      case 'feedback':
        this.feedback.gain.setTargetAtTime(value, this.ctx.currentTime, 0.01);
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
    this.delay.disconnect();
    this.feedback.disconnect();
    this.dryGain.disconnect();
    this.wetGain.disconnect();
    this.sumNode.disconnect();
    this.outputNode.disconnect();
  }
}
