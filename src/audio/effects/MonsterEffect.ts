import { BaseEffect } from './BaseEffect.js';

export class MonsterEffect extends BaseEffect {
  inputNode: GainNode;
  outputNode: GainNode;

  private peakFilter: BiquadFilterNode;
  private lowShelf: BiquadFilterNode;
  private tremoloGain: GainNode;
  private tremoloOsc: OscillatorNode;
  private tremoloOscGain: GainNode;
  private tremoloConstant: ConstantSourceNode;

  constructor(ctx: AudioContext) {
    super(ctx);

    this.inputNode = ctx.createGain();
    this.outputNode = ctx.createGain();

    // Peaking EQ at 200Hz (+10dB)
    this.peakFilter = ctx.createBiquadFilter();
    this.peakFilter.type = 'peaking';
    this.peakFilter.frequency.value = 200;
    this.peakFilter.gain.value = 10;
    this.peakFilter.Q.value = 1.0;

    // Low shelf cut at 3kHz (-6dB)
    this.lowShelf = ctx.createBiquadFilter();
    this.lowShelf.type = 'highshelf';
    this.lowShelf.frequency.value = 3000;
    this.lowShelf.gain.value = -6;

    // Tremolo
    this.tremoloGain = ctx.createGain();
    this.tremoloGain.gain.value = 0; // driven by osc + constant

    this.tremoloOsc = ctx.createOscillator();
    this.tremoloOsc.type = 'sine';
    this.tremoloOsc.frequency.value = 4;

    this.tremoloOscGain = ctx.createGain();
    this.tremoloOscGain.gain.value = 0.3;

    this.tremoloConstant = ctx.createConstantSource();
    this.tremoloConstant.offset.value = 0.7;

    this.tremoloOsc.connect(this.tremoloOscGain);
    this.tremoloOscGain.connect(this.tremoloGain.gain);
    this.tremoloConstant.connect(this.tremoloGain.gain);

    // input -> peakFilter -> lowShelf -> tremoloGain -> output
    this.inputNode.connect(this.peakFilter);
    this.peakFilter.connect(this.lowShelf);
    this.lowShelf.connect(this.tremoloGain);
    this.tremoloGain.connect(this.outputNode);

    this.tremoloOsc.start();
    this.tremoloConstant.start();
  }

  setParam(key: string, value: number): void {
    if (key === 'tremolo') {
      this.tremoloOsc.frequency.setTargetAtTime(value, this.ctx.currentTime, 0.01);
    }
  }

  dispose(): void {
    this.tremoloOsc.stop();
    this.tremoloConstant.stop();
    this.inputNode.disconnect();
    this.peakFilter.disconnect();
    this.lowShelf.disconnect();
    this.tremoloGain.disconnect();
    this.tremoloOscGain.disconnect();
    this.outputNode.disconnect();
  }
}
