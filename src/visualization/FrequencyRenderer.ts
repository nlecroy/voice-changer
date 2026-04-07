export class FrequencyRenderer {
  private analyser: AnalyserNode;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dataArray: Uint8Array<ArrayBuffer>;
  private peakValues: number[];
  private peakDecay: number[];
  private readonly NUM_BARS = 80;

  constructor(analyser: AnalyserNode, canvas: HTMLCanvasElement) {
    this.analyser = analyser;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.dataArray = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    this.peakValues = new Array(this.NUM_BARS).fill(0);
    this.peakDecay = new Array(this.NUM_BARS).fill(0);
  }

  render(): void {
    const { ctx, canvas, analyser, dataArray } = this;
    const width = canvas.width;
    const height = canvas.height;
    const numBars = this.NUM_BARS;

    analyser.getByteFrequencyData(dataArray);

    ctx.clearRect(0, 0, width, height);

    // Background
    ctx.fillStyle = 'rgba(10, 10, 15, 0.3)';
    ctx.fillRect(0, 0, width, height);

    const barWidth = (width / numBars) - 1;
    const nyquist = analyser.context.sampleRate / 2;
    const binCount = dataArray.length;

    for (let i = 0; i < numBars; i++) {
      // Logarithmic frequency spacing
      const freqStart = Math.pow(20, 1 + (i / numBars) * (Math.log10(nyquist / 20)));
      const freqEnd = Math.pow(20, 1 + ((i + 1) / numBars) * (Math.log10(nyquist / 20)));

      const binStart = Math.floor((freqStart / nyquist) * binCount);
      const binEnd = Math.ceil((freqEnd / nyquist) * binCount);

      let sum = 0;
      let count = 0;
      for (let b = Math.max(0, binStart); b < Math.min(binCount, binEnd); b++) {
        sum += dataArray[b];
        count++;
      }
      const avg = count > 0 ? sum / count : 0;
      const normalizedValue = avg / 255;

      const barHeight = normalizedValue * height * 0.85;
      const x = i * (barWidth + 1);

      // HSL color: 240 (blue) for low freq to 0 (red) for high freq
      const hue = 240 - (i / numBars) * 240;
      const lightness = 50 + normalizedValue * 20;

      // Bar gradient
      const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
      gradient.addColorStop(0, `hsla(${hue}, 100%, ${lightness}%, 0.9)`);
      gradient.addColorStop(1, `hsla(${hue + 30}, 100%, 70%, 0.7)`);

      ctx.fillStyle = gradient;

      // Glow effect for louder bars
      if (normalizedValue > 0.5) {
        ctx.shadowBlur = 8;
        ctx.shadowColor = `hsla(${hue}, 100%, 60%, 0.8)`;
      } else {
        ctx.shadowBlur = 0;
      }

      ctx.fillRect(x, height - barHeight, barWidth, barHeight);
      ctx.shadowBlur = 0;

      // Update peak hold
      if (normalizedValue > this.peakValues[i]) {
        this.peakValues[i] = normalizedValue;
        this.peakDecay[i] = 60; // frames to hold peak
      } else if (this.peakDecay[i] > 0) {
        this.peakDecay[i]--;
      } else {
        this.peakValues[i] = Math.max(0, this.peakValues[i] - 0.008);
      }

      // Draw peak dot
      if (this.peakValues[i] > 0.01) {
        const peakY = height - this.peakValues[i] * height * 0.85 - 2;
        ctx.fillStyle = `hsla(${hue}, 100%, 80%, 0.9)`;
        ctx.fillRect(x, peakY, barWidth, 2);
      }
    }
  }
}
