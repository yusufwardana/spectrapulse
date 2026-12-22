import { AudioData, ColorConfig, VisualizerConfig } from '../types';
import { Visualizer } from './VisualizerInterface';

export class TunnelVortexVisualizer implements Visualizer {
  private depthOffset = 0;
  private ringCount = 24;

  init(): void {
    this.depthOffset = 0;
  }

  update(audioData: AudioData, deltaTime: number, config: VisualizerConfig): void {
    const speed = (config.rotationSpeed ?? 1) * 0.0015;
    this.depthOffset = (this.depthOffset + speed * deltaTime * (1 + audioData.mids * 1.5 + audioData.beatIntensity * 1.2)) % 1;
  }

  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    audioData: AudioData,
    config: VisualizerConfig,
    colors: ColorConfig
  ): void {
    const centerX = width / 2;
    const centerY = height / 2;
    const maxRadius = Math.max(width, height) * 0.8;
    const { glow = true, glowStrength = 16 } = config;

    ctx.save();
    ctx.translate(centerX, centerY);

    if (glow) {
      ctx.shadowBlur = glowStrength + audioData.beatIntensity * 12;
      ctx.shadowColor = colors.primary;
    }

    const spectrum = audioData.normalizedSpectrum;

    for (let i = 0; i < this.ringCount; i++) {
      const normDepth = ((i / this.ringCount) + this.depthOffset) % 1;
      // Exponential perspective mapping
      const scale = Math.pow(normDepth, 2.4);
      const radius = maxRadius * scale;
      if (radius < 5) continue;

      const bandIdx = Math.floor(normDepth * (spectrum.length * 0.5));
      const bandVal = spectrum[bandIdx] || 0;
      const audioRadius = radius * (1.0 + bandVal * 0.35 + audioData.subBass * 0.2);

      // Color transition as rings rush towards user
      const ringColor = normDepth > 0.6 ? colors.primary : (normDepth > 0.3 ? colors.secondary : colors.accent);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = Math.max(1, 4 * scale + audioData.beatIntensity * 2);
      ctx.globalAlpha = Math.min(1.0, normDepth * 1.2);

      ctx.beginPath();
      // Draw polygonal cyber tunnel ring with rotation twist
      const sides = 8;
      const twist = (1 - normDepth) * Math.PI + (audioData.mids * 0.5);
      const angleStep = (Math.PI * 2) / sides;

      for (let s = 0; s < sides; s++) {
        const angle = s * angleStep + twist;
        const x = Math.cos(angle) * audioRadius;
        const y = Math.sin(angle) * audioRadius;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    ctx.restore();
  }

  resize(): void {}
  destroy(): void {}
}
