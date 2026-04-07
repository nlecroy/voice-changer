import { BaseEffect } from './effects/BaseEffect.js';

export class EffectChain {
  private ctx: AudioContext;
  source: AudioNode;
  destination: AudioNode;
  effects: BaseEffect[] = [];

  constructor(ctx: AudioContext, source: AudioNode, destination: AudioNode) {
    this.ctx = ctx;
    this.source = source;
    this.destination = destination;
  }

  addEffect(effect: BaseEffect): void {
    this.effects.push(effect);
    this.rebuild();
  }

  removeEffect(id: string): void {
    const idx = this.effects.findIndex(e => (e as any).id === id);
    if (idx !== -1) {
      this.effects[idx].dispose();
      this.effects.splice(idx, 1);
      this.rebuild();
    }
  }

  toggleEffect(id: string): void {
    const effect = this.effects.find(e => (e as any).id === id);
    if (effect) {
      effect.enabled = !effect.enabled;
      this.rebuild();
    }
  }

  rebuild(): void {
    // Disconnect source from everything
    try { this.source.disconnect(); } catch (_) { /* ignore */ }

    // Disconnect all effects
    for (const effect of this.effects) {
      try { effect.inputNode.disconnect(); } catch (_) { /* ignore */ }
      try { effect.outputNode.disconnect(); } catch (_) { /* ignore */ }
    }

    const enabledEffects = this.effects.filter(e => e.enabled);

    if (enabledEffects.length === 0) {
      // Direct connection: source -> destination
      this.source.connect(this.destination);
      return;
    }

    // source -> first effect input
    this.source.connect(enabledEffects[0].inputNode);

    // chain effects
    for (let i = 0; i < enabledEffects.length - 1; i++) {
      enabledEffects[i].outputNode.connect(enabledEffects[i + 1].inputNode);
    }

    // last effect output -> destination
    enabledEffects[enabledEffects.length - 1].outputNode.connect(this.destination);
  }
}
