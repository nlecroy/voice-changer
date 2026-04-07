export abstract class BaseEffect {
  protected ctx: AudioContext;
  abstract inputNode: AudioNode;
  abstract outputNode: AudioNode;
  enabled = true;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
  }

  abstract setParam(key: string, value: number): void;
  abstract dispose(): void;
}
