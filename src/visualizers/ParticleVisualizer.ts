import { AudioData, ColorConfig, VisualizerConfig } from '../types';
import { Visualizer } from './VisualizerInterface';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  baseRadius: number;
  color: string;
  alpha: number;
  baseAlpha: number;
  life: number;
  maxLife: number;
  angle: number;
  distance: number;
  orbitSpeed: number;
}

export class ParticleVisualizer implements Visualizer {
  private particles: Particle[] = [];
  private shockwaves: Array<{ radius: number; maxRadius: number; alpha: number; color: string }> = [];

  init(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.createParticles(width, height, 250);
  }

  private createParticles(width: number, height: number, count: number): void {
    this.particles = [];
    const centerX = width / 2;
    const centerY = height / 2;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * (Math.min(width, height) * 0.45);
      const baseRadius = Math.random() * 3 + 1.5;
      const maxLife = Math.random() * 120 + 80;

      this.particles.push({
        x: centerX + Math.cos(angle) * distance,
        y: centerY + Math.sin(angle) * distance,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        radius: baseRadius,
        baseRadius,
        color: '#ffffff',
        alpha: Math.random() * 0.7 + 0.3,
        baseAlpha: Math.random() * 0.7 + 0.3,
        life: Math.random() * maxLife,
        maxLife,
        angle,
        distance,
        orbitSpeed: (Math.random() - 0.5) * 0.02,
      });
    }
  }

  update(audioData: AudioData, deltaTime: number, config: VisualizerConfig, colors: ColorConfig): void {
    const targetCount = Math.min(config.particleCount || 200, 600);
    if (this.particles.length !== targetCount) {
      this.createParticles(window.innerWidth || 1280, window.innerHeight || 720, targetCount);
    }

    const { particleSpeed = 1.0, particleSpread = 1.0 } = config;
    const centerX = (window.innerWidth || 1280) / 2;
    const centerY = (window.innerHeight || 720) / 2;

    // Trigger shockwave on beat
    if (audioData.isBeat || audioData.beatIntensity > 0.6) {
      if (this.shockwaves.length < 5) {
        this.shockwaves.push({
          radius: 10,
          maxRadius: Math.min(window.innerWidth, window.innerHeight) * 0.6,
          alpha: 0.9,
          color: colors.primary,
        });
      }
    }

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += 8 * (1 + audioData.bass);
      sw.alpha *= 0.94;
      if (sw.alpha < 0.02 || sw.radius > sw.maxRadius) {
        this.shockwaves.splice(i, 1);
      }
    }

    // Update particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.life++;

      // Orbit and radial movement
      const speedMult = particleSpeed * (1.0 + audioData.mids * 2.0);
      p.angle += p.orbitSpeed * speedMult;

      // Bass pushes particles outward
      const bassPush = audioData.bass * 4 * particleSpread + (audioData.beatIntensity * 6);
      p.distance += bassPush;

      // Treble causes jitter/sparkle
      const trebleJitter = (Math.random() - 0.5) * audioData.treble * 8;

      p.x = centerX + Math.cos(p.angle) * p.distance + trebleJitter;
      p.y = centerY + Math.sin(p.angle) * p.distance + trebleJitter;

      // Size reactivity
      p.radius = p.baseRadius * (1.0 + audioData.subBass * 1.8 + audioData.beatIntensity * 1.2);
      p.alpha = Math.min(1.0, p.baseAlpha * (0.6 + audioData.volume * 0.8 + audioData.treble * 0.5));

      // Reset when particle wanders too far or ages
      const maxDist = Math.max(centerX, centerY) * 1.1;
      if (p.distance > maxDist || p.life > p.maxLife || p.distance < 5) {
        p.distance = Math.random() * 40 + 10;
        p.angle = Math.random() * Math.PI * 2;
        p.life = 0;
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
    const { glow = true, glowStrength = 15, particleOpacity = 0.8 } = config;
    const centerX = width / 2;
    const centerY = height / 2;

    ctx.save();

    if (glow) {
      ctx.shadowBlur = glowStrength + audioData.beatIntensity * 10;
      ctx.shadowColor = colors.primary;
    }

    // Draw shockwaves
    for (const sw of this.shockwaves) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, sw.radius, 0, Math.PI * 2);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3 + audioData.beatIntensity * 2;
      ctx.globalAlpha = sw.alpha;
      ctx.stroke();
    }

    // Color distribution across particles
    const colorPalette = [colors.primary, colors.secondary || colors.primary, colors.accent || colors.primary];

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const color = colorPalette[i % colorPalette.length];

      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.5, p.radius), 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = p.alpha * particleOpacity;
      ctx.fill();

      // Treble sparkle ring
      if (i % 6 === 0 && audioData.treble > 0.4) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 2.2, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;
        ctx.globalAlpha = audioData.treble * 0.6;
        ctx.stroke();
      }
    }

    // Draw connecting neon web between nearby particles during high volume
    if (audioData.volume > 0.35 && this.particles.length < 350) {
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = colors.primary;
      const maxLineDist = 65 * (1 + audioData.volume * 0.5);

      for (let i = 0; i < this.particles.length; i += 2) {
        for (let j = i + 1; j < this.particles.length; j += 4) {
          const p1 = this.particles[i];
          const p2 = this.particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < maxLineDist * maxLineDist) {
            const alpha = (1 - Math.sqrt(distSq) / maxLineDist) * 0.25 * audioData.volume;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.globalAlpha = alpha;
            ctx.stroke();
          }
        }
      }
    }

    ctx.restore();
  }

  resize(width: number, height: number): void {
    this.createParticles(width, height, this.particles.length || 200);
  }

  destroy(): void {
    this.particles = [];
    this.shockwaves = [];
  }
}
