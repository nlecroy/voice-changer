import { EffectChain } from './EffectChain.js';

export class AudioEngine {
  ctx!: AudioContext;
  analyser!: AnalyserNode;
  chain!: EffectChain;
  private sourceNode?: MediaStreamAudioSourceNode;
  private inputGain!: GainNode;
  private outputGain!: GainNode;
  private monitorGain!: GainNode;
  private destNode!: MediaStreamAudioDestinationNode;
  private stream?: MediaStream;
  monitorEnabled = false;

  async init() {
    this.ctx = new AudioContext({ sampleRate: 44100, latencyHint: 'interactive' });
    await this.ctx.resume();

    this.inputGain = this.ctx.createGain();
    this.outputGain = this.ctx.createGain();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 4096;
    this.analyser.smoothingTimeConstant = 0.8;
    this.monitorGain = this.ctx.createGain();
    this.monitorGain.gain.value = 0; // monitor off by default
    this.destNode = this.ctx.createMediaStreamDestination();

    this.chain = new EffectChain(this.ctx, this.inputGain, this.outputGain);

    // outputGain -> analyser -> monitorGain -> destination (speakers)
    this.outputGain.connect(this.analyser);
    this.analyser.connect(this.monitorGain);
    this.monitorGain.connect(this.ctx.destination);
    // also connect to recording destination
    this.analyser.connect(this.destNode);
  }

  async startMic(): Promise<void> {
    // Resume context if suspended (needed for iOS/Safari)
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      },
      video: false
    });
    this.sourceNode = this.ctx.createMediaStreamSource(this.stream);
    this.sourceNode.connect(this.inputGain);
    this.chain.rebuild();
  }

  stopMic(): void {
    this.stream?.getTracks().forEach(t => t.stop());
    this.sourceNode?.disconnect();
    this.sourceNode = undefined;
    // Disconnect input from chain
    try { this.inputGain.disconnect(); } catch (_) { /* ignore */ }
  }

  setMonitor(on: boolean): void {
    this.monitorEnabled = on;
    this.monitorGain.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.05);
  }

  setOutputVolume(value: number): void {
    this.outputGain.gain.setTargetAtTime(value, this.ctx.currentTime, 0.01);
  }

  get recordingStream(): MediaStream {
    return this.destNode.stream;
  }

  get isRunning(): boolean {
    return this.stream !== undefined && this.stream.active;
  }
}
