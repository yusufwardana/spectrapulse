import { AudioData, ColorConfig, VisualizerConfig } from '../types';
import { getStyleColor, Visualizer } from './VisualizerInterface';

export class WaveformVisualizer implements Visualizer {
  private smoothedWave: Float32Array = new Float32Array(512);

  init(): void {
    this.smoothedWave.fill(0);
  }

  update(audioData: AudioData, deltaTime: number, config: VisualizerConfig): void {
    const rawWave = audioData.waveform;
    const count = Math.min(rawWave.length, this.smoothedWave.length);
    const smooth = Math.max(0.1, Math.min(0.95, config.waveformSmoothing ?? 0.4));

    for (let i = 0; i < count; i++) {
      this.smoothedWave[i] = this.smoothedWave[i] * smooth + rawWave[i] * (1 - smooth);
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
    const { lineWidth = 3, waveAmplitude = 1.2, mirror = false, glow = true, glowStrength = 15, waveFill = false } = config;
    const centerY = height / 2;
    const pointsCount = 256;
    const step = width / (pointsCount - 1);
    const amp = (height * 0.38) * waveAmplitude * (1 + audioData.volume * 0.4);

    ctx.save();

    const style = getStyleColor(ctx, colors, 0, 0, width, 0);

    // Render glow layer
    if (glow) {
      ctx.shadowBlur = glowStrength + audioData.beatIntensity * 12;
      ctx.shadowColor = colors.primary;
    }

    // Outer thick neon ambient line
    ctx.strokeStyle = style;
    ctx.lineWidth = lineWidth + 3;
    ctx.globalAlpha = 0.4;
    this.drawCurve(ctx, pointsCount, step, centerY, amp, mirror);
    ctx.stroke();

    // Main sharp crisp stroke
    ctx.lineWidth = lineWidth;
    ctx.globalAlpha = 1.0;
    this.drawCurve(ctx, pointsCount, step, centerY, amp, mirror);
    ctx.stroke();

    // Optional fill underneath
    if (waveFill) {
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle = style;
      ctx.globalAlpha = 0.12;
      ctx.fill();
    }

    // Inner bright white core
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, lineWidth * 0.4);
    ctx.globalAlpha = 0.85;
    this.drawCurve(ctx, pointsCount, step, centerY, amp, mirror);
    ctx.stroke();

    ctx.restore();
  }

  private drawCurve(
    ctx: CanvasRenderingContext2D,
    pointsCount: number,
    step: number,
    centerY: number,
    amp: number,
    mirror: boolean
  ) {
    ctx.beginPath();
    const waveLen = this.smoothedWave.length;

    for (let i = 0; i < pointsCount; i++) {
      const idx = Math.floor((i / pointsCount) * waveLen);
      const val = this.smoothedWave[idx] || 0;
      const x = i * step;
      const y = centerY + val * amp;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        const prevIdx = Math.floor(((i - 1) / pointsCount) * waveLen);
        const prevVal = this.smoothedWave[prevIdx] || 0;
        const prevX = (i - 1) * step;
        const prevY = centerY + prevVal * amp;
        const cpX = (prevX + x) / 2;
        ctx.quadraticCurveTo(prevX, prevY, cpX, (prevY + y) / 2);
      }
    }

    if (mirror) {
      for (let i = pointsCount - 1; i >= 0; i--) {
        const idx = Math.floor((i / pointsCount) * waveLen);
        const val = this.smoothedWave[idx] || 0;
        const x = i * step;
        const y = centerY - val * amp;
        ctx.lineTo(x, y);
      }
    }
  }

  resize(): void {}
  destroy(): void {}
}
