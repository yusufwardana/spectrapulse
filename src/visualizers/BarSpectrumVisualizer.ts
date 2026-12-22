import { AudioData, ColorConfig, VisualizerConfig } from '../types';
import { getStyleColor, Visualizer } from './VisualizerInterface';

export class BarSpectrumVisualizer implements Visualizer {
  private peakHold: Float32Array = new Float32Array(256);
  private peakFallSpeed = 0.015;

  init(): void {
    this.peakHold.fill(0);
  }

  update(audioData: AudioData): void {
    // Peak hold drop logic
    const count = this.peakHold.length;
    for (let i = 0; i < count; i++) {
      this.peakHold[i] = Math.max(0, this.peakHold[i] - this.peakFallSpeed);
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
    const { barCount = 64, barSpacing = 4, heightMultiplier = 1.2, glow, glowStrength = 15, mirror, barRounded = true, bassEmphasis = 0.5 } = config;
    const spectrum = audioData.normalizedSpectrum;
    const totalBars = Math.min(barCount, spectrum.length);

    if (totalBars === 0) return;

    ctx.save();

    if (glow) {
      ctx.shadowBlur = glowStrength;
      ctx.shadowColor = colors.primary;
    }

    const availableWidth = width * 0.9;
    const startX = (width - availableWidth) / 2;
    const barWidth = Math.max(2, (availableWidth - (totalBars - 1) * barSpacing) / totalBars);
    const baselineY = height * 0.85;
    const maxHeight = height * 0.75 * heightMultiplier;

    const style = getStyleColor(ctx, colors, 0, baselineY - maxHeight, 0, baselineY);
    ctx.fillStyle = style;

    // Bass punch extra boost
    const bassBoost = 1.0 + audioData.bass * bassEmphasis * 0.5;

    for (let i = 0; i < totalBars; i++) {
      // Logarithmic sampling to give more emphasis to bass/mids
      const sampleIdx = Math.floor(Math.pow(i / totalBars, 1.6) * (spectrum.length * 0.85));
      let val = (spectrum[sampleIdx] || 0) * bassBoost;
      if (i < totalBars * 0.2) val *= (1 + audioData.subBass * 0.6); // Low end punch
      val = Math.min(1.0, val);

      const barHeight = Math.max(3, val * maxHeight);
      const x = startX + i * (barWidth + barSpacing);
      const y = baselineY - barHeight;

      // Draw bar
      if (barRounded) {
        ctx.beginPath();
        const r = Math.min(barWidth / 2, 6);
        ctx.roundRect(x, y, barWidth, barHeight, [r, r, 0, 0]);
        ctx.fill();
      } else {
        ctx.fillRect(x, y, barWidth, barHeight);
      }

      // Peak hold dot
      if (val > this.peakHold[i]) {
        this.peakHold[i] = val;
      }
      const peakY = baselineY - (this.peakHold[i] * maxHeight) - 4;
      ctx.fillStyle = colors.accent || '#ffffff';
      ctx.fillRect(x, Math.max(baselineY - maxHeight - 8, peakY), barWidth, 3);
      ctx.fillStyle = style;

      // Optional horizontal symmetry / mirror
      if (mirror) {
        const mirrorX = width - (startX + (i + 1) * (barWidth + barSpacing)) + barSpacing;
        if (barRounded) {
          ctx.beginPath();
          const r = Math.min(barWidth / 2, 6);
          ctx.roundRect(mirrorX, y, barWidth, barHeight, [r, r, 0, 0]);
          ctx.fill();
        } else {
          ctx.fillRect(mirrorX, y, barWidth, barHeight);
        }
      }
    }

    ctx.restore();
  }

  resize(): void {}
  destroy(): void {}
}
