import { BaseEffect } from './BaseEffect.js';

export class ChorusEffect extends BaseEffect {
  inputNode: GainNode;
  outputNode: GainNode;

  private delays: DelayNode[];
  private lfos: OscillatorNode[];
  private lfoGains: GainNode[];
  private dryGain: GainNode;
  private wetGain: GainNode;

  constructor(ctx: AudioContext) {
    super(ctx);

    this.inputNode = ctx.createGain();
    this.outputNode = ctx.createGain();

    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 0.7;
    this.wetGain = ctx.createGain();
    this.wetGain.gain.value = 0.3;

    const baseDelays = [0.015, 0.025, 0.035];
    const lfoFreqs = [0.3, 0.4, 0.45];
    const depth = 0.003;

    this.delays = baseDelays.map(ms => {
      const d = ctx.createDelay(0.1);
      d.delayTime.value = ms;
      return d;
    });

    this.lfos = lfoFreqs.map(freq => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq;
      return o;
    });

    this.lfoGains = this.lfos.map(() => {
      const g = ctx.createGain();
      g.gain.value = depth;
      return g;
    });

    // Wire: input -> each delay (with LFO modulation) -> wetGain -> output
    this.delays.forEach((delay, i) => {
      this.inputNode.connect(delay);
      this.lfos[i].connect(this.lfoGains[i]);
      this.lfoGains[i].connect(delay.delayTime);
      delay.connect(this.wetGain);
      this.lfos[i].start();
    });

    // input -> dry -> output
    this.inputNode.connect(this.dryGain);
    this.dryGain.connect(this.outputNode);
    this.wetGain.connect(this.outputNode);
  }

  setParam(key: string, value: number): void {
    if (key === 'depth') {
      this.lfoGains.forEach(g => {
        g.gain.setTargetAtTime(value, this.ctx.currentTime, 0.01);
      });
    }
  }

  dispose(): void {
    this.lfos.forEach(o => o.stop());
    this.inputNode.disconnect();
    this.delays.forEach(d => d.disconnect());
    this.lfoGains.forEach(g => g.disconnect());
    this.dryGain.disconnect();
    this.wetGain.disconnect();
    this.outputNode.disconnect();
  }
}
