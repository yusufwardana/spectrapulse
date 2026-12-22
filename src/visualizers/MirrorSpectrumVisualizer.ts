import { AudioData, ColorConfig, VisualizerConfig } from '../types';
import { getStyleColor, Visualizer } from './VisualizerInterface';

export class MirrorSpectrumVisualizer implements Visualizer {
  private peakHoldTop: Float32Array = new Float32Array(256);
  private peakHoldBottom: Float32Array = new Float32Array(256);

  init(): void {
    this.peakHoldTop.fill(0);
    this.peakHoldBottom.fill(0);
  }

  update(): void {
    for (let i = 0; i < this.peakHoldTop.length; i++) {
      this.peakHoldTop[i] = Math.max(0, this.peakHoldTop[i] - 0.016);
      this.peakHoldBottom[i] = Math.max(0, this.peakHoldBottom[i] - 0.016);
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    audioData: AudioData,
    config: VisualizerConfig,
    colors: ColorConfig
  ): void {
    const { barCount = 72, barSpacing = 4, heightMultiplier = 1.3, glow, glowStrength = 18, bassEmphasis = 0.6 } = config;
    const spectrum = audioData.normalizedSpectrum;
    const totalBars = Math.min(barCount, spectrum.length);
    if (totalBars === 0) return;

    ctx.save();

    const centerY = height / 2;
    const availableWidth = width * 0.92;
    const startX = (width - availableWidth) / 2;
    const barWidth = Math.max(2, (availableWidth - (totalBars - 1) * barSpacing) / totalBars);
    const maxHalfHeight = (height * 0.42) * heightMultiplier;

    if (glow) {
      ctx.shadowBlur = glowStrength + audioData.beatIntensity * 10;
      ctx.shadowColor = colors.primary;
    }

    const gradTop = getStyleColor(ctx, colors, 0, centerY - maxHalfHeight, 0, centerY);
    const gradBottom = getStyleColor(ctx, colors, 0, centerY, 0, centerY + maxHalfHeight);

    // Center laser horizon line
    ctx.strokeStyle = colors.accent || colors.primary;
    ctx.lineWidth = 1.5 + audioData.beatIntensity * 2;
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();

    for (let i = 0; i < totalBars; i++) {
      const sampleIdx = Math.floor(Math.pow(i / totalBars, 1.5) * (spectrum.length * 0.82));
      let val = (spectrum[sampleIdx] || 0) * (1.0 + audioData.bass * bassEmphasis * 0.7);
      if (i < totalBars * 0.18) val *= (1 + audioData.subBass * 0.7);
      val = Math.min(1.0, val);

      const h = Math.max(3, val * maxHalfHeight);
      const x = startX + i * (barWidth + barSpacing);
      const radius = Math.min(barWidth / 2, 4);

      // Top half bar
      ctx.fillStyle = gradTop;
      ctx.beginPath();
      ctx.roundRect(x, centerY - h, barWidth, h - 1, [radius, radius, 0, 0]);
      ctx.fill();

      // Bottom half bar
      ctx.fillStyle = gradBottom;
      ctx.beginPath();
      ctx.roundRect(x, centerY + 1, barWidth, h - 1, [0, 0, radius, radius]);
      ctx.fill();

      // Peaks
      if (val > this.peakHoldTop[i]) this.peakHoldTop[i] = val;
      if (val > this.peakHoldBottom[i]) this.peakHoldBottom[i] = val;

      ctx.fillStyle = colors.accent || '#ffffff';
      const peakYTop = centerY - (this.peakHoldTop[i] * maxHalfHeight) - 3;
      const peakYBottom = centerY + (this.peakHoldBottom[i] * maxHalfHeight) + 1;

      ctx.fillRect(x, Math.max(10, peakYTop), barWidth, 2.5);
      ctx.fillRect(x, Math.min(height - 12, peakYBottom), barWidth, 2.5);
    }

    ctx.restore();
  }

  resize(): void {}
  destroy(): void {}
}
