import { AudioData, ColorConfig, VisualizerConfig } from '../types';
import { Visualizer } from './VisualizerInterface';

export class RadialWaveformVisualizer implements Visualizer {
  private rotationAngle = 0;

  init(): void {
    this.rotationAngle = 0;
  }

  update(audioData: AudioData, deltaTime: number, config: VisualizerConfig): void {
    const speed = (config.rotationSpeed ?? 1) * 0.0006;
    this.rotationAngle += speed * deltaTime * (1 + (audioData.mids || 0) * 0.4);
  }

  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    audioData: AudioData,
    config: VisualizerConfig,
    colors: ColorConfig
  ): void {
    const { innerRadius = 120, lineWidth = 3, waveAmplitude = 1.3, glow = true, glowStrength = 16 } = config;
    const centerX = width / 2;
    const centerY = height / 2;
    const wave = audioData.waveform;
    const pointsCount = 180;
    const angleStep = (Math.PI * 2) / pointsCount;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(this.rotationAngle);

    const baseRadius = innerRadius * (1.0 + audioData.subBass * 0.25);
    const amp = (Math.min(width, height) * 0.18) * waveAmplitude;

    if (glow) {
      ctx.shadowBlur = glowStrength + audioData.beatIntensity * 15;
      ctx.shadowColor = colors.primary;
    }

    // Outer glow wave
    ctx.beginPath();
    for (let i = 0; i <= pointsCount; i++) {
      const idx = Math.floor((i % pointsCount) / pointsCount * wave.length);
      const val = wave[idx] || 0;
      const r = baseRadius + val * amp;
      const angle = i * angleStep;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = lineWidth + 2;
    ctx.globalAlpha = 0.5;
    ctx.stroke();

    // Inner bright wave
    ctx.lineWidth = lineWidth;
    ctx.globalAlpha = 1.0;
    ctx.strokeStyle = colors.secondary || colors.primary;
    ctx.stroke();

    // Concentric harmonic echo rings
    const harmonics = [0.82, 1.18];
    harmonics.forEach((hFactor, hIdx) => {
      ctx.beginPath();
      for (let i = 0; i <= pointsCount; i += 2) {
        const idx = Math.floor((i % pointsCount) / pointsCount * wave.length);
        const val = (wave[idx] || 0) * 0.5;
        const r = baseRadius * hFactor + val * amp * 0.4;
        const angle = i * angleStep;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = hIdx === 0 ? colors.accent : colors.primary;
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.4 + audioData.beatIntensity * 0.4;
      ctx.stroke();
    });

    ctx.restore();
  }

  resize(): void {}
  destroy(): void {}
}
