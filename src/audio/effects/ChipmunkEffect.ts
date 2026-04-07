import { BaseEffect } from './BaseEffect.js';

export class ChipmunkEffect extends BaseEffect {
  inputNode: GainNode;
  outputNode: GainNode;

  private workletNode?: AudioWorkletNode;
  private static workletAdded = false;

  constructor(ctx: AudioContext) {
    super(ctx);

    this.inputNode = ctx.createGain();
    this.outputNode = ctx.createGain();

    this.initWorklet();
  }

  private async initWorklet() {
    try {
      if (!ChipmunkEffect.workletAdded) {
        const workletUrl = new URL('../worklets/pitch-shift-processor.js', import.meta.url);
        await this.ctx.audioWorklet.addModule(workletUrl.href);
        ChipmunkEffect.workletAdded = true;
      }
      this.workletNode = new AudioWorkletNode(this.ctx, 'pitch-shift-processor');
      const param = this.workletNode.parameters.get('pitchFactor');
      if (param) {
        // +7 semitones for chipmunk effect
        param.value = Math.pow(2, 7 / 12);
      }
      this.inputNode.connect(this.workletNode);
      this.workletNode.connect(this.outputNode);
    } catch (e) {
      console.warn('Chipmunk worklet failed, using passthrough:', e);
      this.inputNode.connect(this.outputNode);
    }
  }

  setParam(_key: string, _value: number): void {
    // No user-adjustable params
  }

  dispose(): void {
    this.inputNode.disconnect();
    this.workletNode?.disconnect();
    this.outputNode.disconnect();
  }
}
