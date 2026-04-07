export interface EffectDefinition {
  id: string;
  name: string;
  color: string;
  emoji: string;
  params: ParamDefinition[];
}

export interface ParamDefinition {
  key: string;
  label: string;
  min: number;
  max: number;
  default: number;
  step: number;
}

export type EffectParams = Record<string, number>;
