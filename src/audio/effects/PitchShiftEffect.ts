import { BaseEffect } from './BaseEffect.js';

export class PitchShiftEffect extends BaseEffect {
  inputNode: GainNode;
  outputNode: GainNode;

  private workletNode?: AudioWorkletNode;
  private _semitones: number = 0;
  private ready = false;

  constructor(ctx: AudioContext) {
    super(ctx);

    this.inputNode = ctx.createGain();
    this.outputNode = ctx.createGain();

    this.initWorklet();
  }

  private async initWorklet() {
    try {
      const workletUrl = new URL('../worklets/pitch-shift-processor.js', import.meta.url);
      await this.ctx.audioWorklet.addModule(workletUrl.href);
      this.workletNode = new AudioWorkletNode(this.ctx, 'pitch-shift-processor');
      this.inputNode.connect(this.workletNode);
      this.workletNode.connect(this.outputNode);
      this.ready = true;
      // Apply pending semitones
      this.applyPitch(this._semitones);
    } catch (e) {
      console.warn('PitchShift worklet failed, using passthrough:', e);
      // Fallback: passthrough
      this.inputNode.connect(this.outputNode);
    }
  }

  private applyPitch(semitones: number) {
    const factor = Math.pow(2, semitones / 12);
    if (this.workletNode) {
      const param = this.workletNode.parameters.get('pitchFactor');
      if (param) {
        param.setTargetAtTime(factor, this.ctx.currentTime, 0.01);
      }
    }
  }

  setParam(key: string, value: number): void {
    if (key === 'semitones') {
      this._semitones = value;
      this.applyPitch(value);
    }
  }

  dispose(): void {
    this.inputNode.disconnect();
    this.workletNode?.disconnect();
    this.outputNode.disconnect();
  }
}
