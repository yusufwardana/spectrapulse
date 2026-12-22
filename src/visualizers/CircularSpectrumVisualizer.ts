import { AudioData, ColorConfig, VisualizerConfig } from '../types';
import { Visualizer } from './VisualizerInterface';

export class CircularSpectrumVisualizer implements Visualizer {
  private rotationAngle = 0;

  init(): void {
    this.rotationAngle = 0;
  }

  update(audioData: AudioData, deltaTime: number, config: VisualizerConfig): void {
    const speed = (config.rotationSpeed ?? 1) * 0.0008;
    // Speed increases slightly on beat
    this.rotationAngle += speed * deltaTime * (1 + audioData.beatIntensity * 0.8 + audioData.bass * 0.4);
  }

  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    audioData: AudioData,
    config: VisualizerConfig,
    colors: ColorConfig
  ): void {
    const {
      barCount = 96,
      barWidth = 4,
      innerRadius = 100,
      heightMultiplier = 1.2,
      circularDirection = 'outward',
      glow,
      glowStrength = 18,
      bassEmphasis = 0.5,
    } = config;

    const spectrum = audioData.normalizedSpectrum;
    const totalBars = Math.min(barCount, 180);
    const centerX = width / 2;
    const centerY = height / 2;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(this.rotationAngle);

    // Audio-reactive base radius
    const baseRadius = innerRadius * (1.0 + audioData.subBass * 0.25 * bassEmphasis + audioData.beatIntensity * 0.15);
    const maxBarLen = (Math.min(width, height) * 0.35) * heightMultiplier;

    if (glow) {
      ctx.shadowBlur = glowStrength + audioData.beatIntensity * 12;
      ctx.shadowColor = colors.primary;
    }

    // Inner glowing ring
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(10, baseRadius - 2), 0, Math.PI * 2);
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2 + audioData.beatIntensity * 3;
    ctx.stroke();

    // Secondary ripple ring on beat
    if (audioData.beatIntensity > 0.2) {
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius + audioData.beatIntensity * 40, 0, Math.PI * 2);
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = audioData.beatIntensity * 0.8;
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    }

    const angleStep = (Math.PI * 2) / totalBars;

    for (let i = 0; i < totalBars; i++) {
      // Symmetrical indexing for circular harmony
      const normIdx = i < totalBars / 2 ? i / (totalBars / 2) : (totalBars - i) / (totalBars / 2);
      const sampleIdx = Math.floor(Math.pow(normIdx, 1.4) * (spectrum.length * 0.75));
      let val = (spectrum[sampleIdx] || 0) * (1.0 + audioData.bass * bassEmphasis * 0.5);
      if (normIdx < 0.2) val *= (1.0 + audioData.subBass * 0.5);
      val = Math.min(1.0, val);

      const barLen = Math.max(4, val * maxBarLen);
      const angle = i * angleStep;

      ctx.save();
      ctx.rotate(angle);

      // Gradient color interpolation along circle
      const colorRatio = i / totalBars;
      ctx.fillStyle = colorRatio < 0.5 ? colors.primary : (colors.secondary || colors.accent || colors.primary);

      const bWidth = Math.max(2, barWidth);

      if (circularDirection === 'outward') {
        ctx.beginPath();
        ctx.roundRect(-bWidth / 2, baseRadius, bWidth, barLen, [2, 2, 0, 0]);
        ctx.fill();

        // Tip light dot
        ctx.fillStyle = colors.accent || '#ffffff';
        ctx.beginPath();
        ctx.arc(0, baseRadius + barLen + 3, Math.min(bWidth / 2, 3), 0, Math.PI * 2);
        ctx.fill();
      } else if (circularDirection === 'inward') {
        const inLen = Math.min(baseRadius - 8, barLen * 0.7);
        ctx.beginPath();
        ctx.roundRect(-bWidth / 2, baseRadius - inLen, bWidth, inLen, [2, 2, 0, 0]);
        ctx.fill();
      } else {
        // Mirrored (both inward and outward)
        const half = barLen * 0.6;
        ctx.beginPath();
        ctx.roundRect(-bWidth / 2, baseRadius - half * 0.6, bWidth, half * 1.6, [2, 2, 2, 2]);
        ctx.fill();
      }

      ctx.restore();
    }

    ctx.restore();
  }

  resize(): void {}
  destroy(): void {}
}
