export class WaveformRenderer {
  private analyser: AnalyserNode;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dataArray: Uint8Array<ArrayBuffer>;

  constructor(analyser: AnalyserNode, canvas: HTMLCanvasElement) {
    this.analyser = analyser;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.dataArray = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
  }

  render(): void {
    const { ctx, canvas, analyser, dataArray } = this;
    const width = canvas.width;
    const height = canvas.height;

    analyser.getByteTimeDomainData(dataArray);

    ctx.clearRect(0, 0, width, height);

    // Background
    ctx.fillStyle = 'rgba(10, 10, 15, 0.3)';
    ctx.fillRect(0, 0, width, height);

    const drawWave = (yOffset: number, scale: number) => {
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, '#00ffff');
      gradient.addColorStop(0.5, '#0088ff');
      gradient.addColorStop(1, '#00ffff');

      ctx.beginPath();
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#00ccff';

      const sliceWidth = width / dataArray.length;
      let x = 0;

      for (let i = 0; i < dataArray.length; i++) {
        const v = (dataArray[i] / 128.0) - 1.0;
        const y = yOffset + v * (height * 0.25) * scale;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
        x += sliceWidth;
      }

      ctx.stroke();
      ctx.shadowBlur = 0;
    };

    const centerY = height / 2;

    // Draw top wave
    drawWave(centerY, 1);

    // Draw mirrored bottom wave
    ctx.save();
    ctx.translate(0, height);
    ctx.scale(1, -1);
    drawWave(centerY, 0.6);
    ctx.restore();

    // Center line
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(0, 200, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();
  }
}
