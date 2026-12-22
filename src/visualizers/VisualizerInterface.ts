import { AudioData, ColorConfig, VisualizerConfig } from '../types';

export interface Visualizer {
  init(ctx: CanvasRenderingContext2D, width: number, height: number): void;
  update(audioData: AudioData, deltaTime: number, config: VisualizerConfig, colors: ColorConfig): void;
  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    audioData: AudioData,
    config: VisualizerConfig,
    colors: ColorConfig
  ): void;
  resize(width: number, height: number): void;
  destroy(): void;
}

/**
 * Utility to get primary color or gradient for canvas styling
 */
export function getStyleColor(
  ctx: CanvasRenderingContext2D,
  colors: ColorConfig,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): string | CanvasGradient {
  if (colors.mode === 'single') {
    return colors.primary;
  }
  
  if (colors.mode === 'dual-gradient') {
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, colors.primary);
    grad.addColorStop(1, colors.secondary);
    return grad;
  }
  
  if (colors.mode === 'multi-gradient') {
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, colors.primary);
    grad.addColorStop(0.5, colors.secondary);
    grad.addColorStop(1, colors.accent);
    return grad;
  }

  // Rainbow / spectrum mode
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  const rainbow = colors.spectrumColors && colors.spectrumColors.length > 0
    ? colors.spectrumColors
    : ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7'];
  
  rainbow.forEach((col, idx) => {
    grad.addColorStop(idx / (rainbow.length - 1), col);
  });
  return grad;
}
