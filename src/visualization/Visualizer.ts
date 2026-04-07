import { WaveformRenderer } from './WaveformRenderer.js';
import { FrequencyRenderer } from './FrequencyRenderer.js';

export type VisualizerMode = 'waveform' | 'spectrum' | 'both';

export class Visualizer {
  private waveformRenderer: WaveformRenderer;
  private frequencyRenderer: FrequencyRenderer;
  private waveCanvas: HTMLCanvasElement;
  private freqCanvas: HTMLCanvasElement;
  private mode: VisualizerMode = 'both';
  private animFrameId?: number;
  private running = false;

  constructor(analyser: AnalyserNode, container: HTMLElement) {
    // Create waveform canvas
    this.waveCanvas = document.createElement('canvas');
    this.waveCanvas.className = 'visualizer-canvas waveform-canvas';

    // Create frequency canvas
    this.freqCanvas = document.createElement('canvas');
    this.freqCanvas.className = 'visualizer-canvas freq-canvas';

    container.appendChild(this.waveCanvas);
    container.appendChild(this.freqCanvas);

    this.waveformRenderer = new WaveformRenderer(analyser, this.waveCanvas);
    this.frequencyRenderer = new FrequencyRenderer(analyser, this.freqCanvas);

    this.resizeCanvases();
    window.addEventListener('resize', () => this.resizeCanvases());
  }

  private resizeCanvases(): void {
    const w = this.waveCanvas.parentElement?.clientWidth || 800;
    const h = this.waveCanvas.parentElement?.clientHeight || 300;

    this.waveCanvas.width = w;
    this.waveCanvas.height = h;
    this.freqCanvas.width = w;
    this.freqCanvas.height = h;
  }

  setMode(mode: VisualizerMode): void {
    this.mode = mode;

    switch (mode) {
      case 'waveform':
        this.waveCanvas.style.display = 'block';
        this.freqCanvas.style.display = 'none';
        break;
      case 'spectrum':
        this.waveCanvas.style.display = 'none';
        this.freqCanvas.style.display = 'block';
        break;
      case 'both':
        this.waveCanvas.style.display = 'block';
        this.freqCanvas.style.display = 'block';
        break;
    }
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.loop();
  }

  stop(): void {
    this.running = false;
    if (this.animFrameId !== undefined) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = undefined;
    }
  }

  private loop(): void {
    if (!this.running) return;

    if (this.mode === 'waveform' || this.mode === 'both') {
      this.waveformRenderer.render();
    }
    if (this.mode === 'spectrum' || this.mode === 'both') {
      this.frequencyRenderer.render();
    }

    this.animFrameId = requestAnimationFrame(() => this.loop());
  }
}
