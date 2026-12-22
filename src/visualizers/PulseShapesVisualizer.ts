import { AudioData, ColorConfig, ShapeType, VisualizerConfig } from '../types';
import { Visualizer } from './VisualizerInterface';

export class PulseShapesVisualizer implements Visualizer {
  private rotationAngle = 0;
  private shapeRings: Array<{ scale: number; rotOffset: number }> = [];

  init(): void {
    this.rotationAngle = 0;
    this.shapeRings = [
      { scale: 0.35, rotOffset: 0 },
      { scale: 0.55, rotOffset: Math.PI / 6 },
      { scale: 0.8, rotOffset: Math.PI / 4 },
      { scale: 1.1, rotOffset: Math.PI / 3 },
      { scale: 1.45, rotOffset: Math.PI / 2 },
    ];
  }

  update(audioData: AudioData, deltaTime: number, config: VisualizerConfig): void {
    const speed = (config.rotationSpeed ?? 1) * 0.0006;
    this.rotationAngle += speed * deltaTime * (1 + audioData.mids * 1.5);
  }

  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    audioData: AudioData,
    config: VisualizerConfig,
    colors: ColorConfig
  ): void {
    const { shapeType = 'hexagon', glow = true, glowStrength = 18 } = config;
    const centerX = width / 2;
    const centerY = height / 2;
    const baseRadius = Math.min(width, height) * 0.3;

    ctx.save();
    ctx.translate(centerX, centerY);

    if (glow) {
      ctx.shadowBlur = glowStrength + audioData.beatIntensity * 15;
      ctx.shadowColor = colors.primary;
    }

    const spectrum = audioData.normalizedSpectrum;

    this.shapeRings.forEach((ring, idx) => {
      ctx.save();
      // Alternating rotation directions for kaleidoscopic depth
      const dir = idx % 2 === 0 ? 1 : -1;
      ctx.rotate((this.rotationAngle * dir) + ring.rotOffset);

      // Bass scale punch
      const bandVal = (spectrum[idx * 8] || 0);
      const scalePunch = 1.0 + (audioData.subBass * 0.35 + audioData.beatIntensity * 0.25 + bandVal * 0.2) * (1 / (idx + 1));
      const radius = baseRadius * ring.scale * scalePunch;

      // Color scheme
      const ringColor = idx === 0 ? colors.accent : (idx % 2 === 0 ? colors.primary : colors.secondary || colors.primary);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2.5 + (4 - idx) * 0.8 + audioData.beatIntensity * 3;
      ctx.globalAlpha = Math.max(0.2, 0.95 - idx * 0.15);

      this.drawShape(ctx, shapeType, radius, audioData);
      ctx.stroke();

      // Draw secondary interior vertices/constellation lines
      if (shapeType === 'hexagon' || shapeType === 'triangle' || shapeType === 'star') {
        ctx.fillStyle = ringColor;
        ctx.globalAlpha = 0.08 + audioData.beatIntensity * 0.15;
        ctx.fill();
      }

      ctx.restore();
    });

    ctx.restore();
  }

  private drawShape(ctx: CanvasRenderingContext2D, type: ShapeType, radius: number, audioData: AudioData): void {
    ctx.beginPath();
    let sides = 6;
    if (type === 'triangle') sides = 3;
    else if (type === 'square') sides = 4;
    else if (type === 'circle' || type === 'ring') {
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      return;
    } else if (type === 'hexagon') sides = 6;
    else if (type === 'star') sides = 8;

    const angleStep = (Math.PI * 2) / sides;
    const wave = audioData.waveform;

    for (let i = 0; i < sides; i++) {
      const angle = i * angleStep;
      // Vertex distortion based on audio waveform
      const waveIdx = Math.floor((i / sides) * wave.length);
      const distort = (wave[waveIdx] || 0) * radius * 0.15;
      const r = radius + distort;

      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);

      if (type === 'star') {
        const halfAngle = angle + angleStep / 2;
        const innerR = r * 0.5;
        ctx.lineTo(Math.cos(halfAngle) * innerR, Math.sin(halfAngle) * innerR);
      }
    }
    ctx.closePath();
  }

  resize(): void {}
  destroy(): void {}
}
