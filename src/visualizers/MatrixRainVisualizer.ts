import { AudioData, ColorConfig, VisualizerConfig } from '../types';
import { Visualizer } from './VisualizerInterface';

interface RainColumn {
  x: number;
  y: number;
  speed: number;
  chars: string[];
  length: number;
}

export class MatrixRainVisualizer implements Visualizer {
  private columns: RainColumn[] = [];
  private glyphs = '0123456789ABCDEFｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ';

  init(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.createColumns(width, height);
  }

  private createColumns(width: number, height: number) {
    this.columns = [];
    const colWidth = 20;
    const count = Math.floor(width / colWidth);

    for (let i = 0; i < count; i++) {
      const chars: string[] = [];
      const len = Math.floor(Math.random() * 15 + 10);
      for (let j = 0; j < len; j++) {
        chars.push(this.glyphs[Math.floor(Math.random() * this.glyphs.length)]);
      }
      this.columns.push({
        x: i * colWidth,
        y: Math.random() * height,
        speed: Math.random() * 3 + 2,
        chars,
        length: len,
      });
    }
  }

  update(audioData: AudioData, deltaTime: number, config: VisualizerConfig): void {
    const height = window.innerHeight || 720;
    const spectrum = audioData.normalizedSpectrum;

    for (let i = 0; i < this.columns.length; i++) {
      const col = this.columns[i];
      const bandIdx = Math.floor((i / this.columns.length) * (spectrum.length * 0.7));
      const bandVal = spectrum[bandIdx] || 0;
      
      const speedMult = 1.0 + bandVal * 2.5 + audioData.beatIntensity * 3.0;
      col.y += col.speed * speedMult;

      if (Math.random() < 0.08) {
        const randIdx = Math.floor(Math.random() * col.chars.length);
        col.chars[randIdx] = this.glyphs[Math.floor(Math.random() * this.glyphs.length)];
      }

      if (col.y > height + col.length * 20) {
        col.y = -col.length * 20;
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
    const { glow = true, glowStrength = 14 } = config;

    ctx.save();
    ctx.font = '14px monospace';

    if (glow) {
      ctx.shadowBlur = glowStrength + audioData.beatIntensity * 10;
      ctx.shadowColor = colors.primary;
    }

    for (let i = 0; i < this.columns.length; i++) {
      const col = this.columns[i];
      for (let j = 0; j < col.chars.length; j++) {
        const charY = col.y + j * 18;
        if (charY < -20 || charY > height + 20) continue;

        if (j === col.chars.length - 1) {
          // Leading white glow glyph
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.95;
        } else {
          ctx.fillStyle = j % 2 === 0 ? colors.primary : colors.secondary;
          ctx.globalAlpha = (j / col.chars.length) * 0.85;
        }

        ctx.fillText(col.chars[j], col.x, charY);
      }
    }

    ctx.restore();
  }

  resize(width: number, height: number): void {
    this.createColumns(width, height);
  }

  destroy(): void {
    this.columns = [];
  }
}
