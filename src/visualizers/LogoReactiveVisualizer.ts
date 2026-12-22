import { AudioData, ColorConfig, VisualizerConfig } from '../types';
import { Visualizer } from './VisualizerInterface';

export class LogoReactiveVisualizer implements Visualizer {
  private rotationAngle = 0;
  private shockwaves: Array<{ radius: number; maxRadius: number; alpha: number; color: string }> = [];

  init(): void {
    this.rotationAngle = 0;
    this.shockwaves = [];
  }

  update(audioData: AudioData, deltaTime: number, config: VisualizerConfig, colors: ColorConfig): void {
    const speed = (config.rotationSpeed ?? 1) * 0.0007;
    this.rotationAngle += speed * deltaTime * (1 + audioData.mids);

    if (audioData.isBeat || audioData.beatIntensity > 0.65) {
      if (this.shockwaves.length < 6) {
        this.shockwaves.push({
          radius: 120,
          maxRadius: Math.max(window.innerWidth, window.innerHeight) * 0.7,
          alpha: 0.85,
          color: colors.primary,
        });
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += 10 * (1 + audioData.bass * 1.5);
      sw.alpha *= 0.94;
      if (sw.alpha < 0.01) {
        this.shockwaves.splice(i, 1);
      }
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
    const centerX = width / 2;
    const centerY = height / 2;
    const { glow = true, glowStrength = 20 } = config;

    ctx.save();
    ctx.translate(centerX, centerY);

    if (glow) {
      ctx.shadowBlur = glowStrength + audioData.beatIntensity * 20;
      ctx.shadowColor = colors.primary;
    }

    // 1. Render expanding acoustic shockwaves
    for (const sw of this.shockwaves) {
      ctx.beginPath();
      ctx.arc(0, 0, sw.radius, 0, Math.PI * 2);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 2.5 + audioData.beatIntensity * 3;
      ctx.globalAlpha = sw.alpha;
      ctx.stroke();
    }

    // 2. Frequency Equalizer Halo around logo perimeter
    const haloRadius = 140 * (1 + audioData.subBass * 0.25 + audioData.beatIntensity * 0.15);
    const spectrum = audioData.normalizedSpectrum;
    const barCount = 72;
    const angleStep = (Math.PI * 2) / barCount;

    ctx.save();
    ctx.rotate(this.rotationAngle);

    for (let i = 0; i < barCount; i++) {
      const sampleIdx = Math.floor((i / barCount) * (spectrum.length * 0.7));
      const val = (spectrum[sampleIdx] || 0) * (1 + audioData.bass * 0.5);
      const barLen = Math.max(3, val * 85);
      const angle = i * angleStep;

      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = i % 2 === 0 ? colors.primary : (colors.secondary || colors.accent);
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-2, haloRadius, 4, barLen);
      ctx.restore();
    }
    ctx.restore();

    // 3. Central pulsating containment orb / energy shield
    const orbRadius = 135 * (1 + audioData.subBass * 0.2);
    ctx.beginPath();
    ctx.arc(0, 0, orbRadius, 0, Math.PI * 2);
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 3 + audioData.beatIntensity * 4;
    ctx.globalAlpha = 0.9;
    ctx.stroke();

    // Subtle inner glowing fill
    const orbGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, orbRadius);
    orbGrad.addColorStop(0, 'rgba(255,255,255,0.12)');
    orbGrad.addColorStop(0.7, `${colors.primary}15`);
    orbGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = orbGrad;
    ctx.fill();

    ctx.restore();
  }

  resize(): void {}
  destroy(): void {}
}
