import {
  AudioData,
  BackgroundConfig,
  ColorConfig,
  EffectsConfig,
  GraphicLayer,
  LogoConfig,
  PerformanceStats,
  ReactivityMapping,
  VisualizerConfig,
  VisualizerMode,
} from '../types';
import { audioEngine } from '../audio/AudioEngine';
import { BarSpectrumVisualizer } from '../visualizers/BarSpectrumVisualizer';
import { CircularSpectrumVisualizer } from '../visualizers/CircularSpectrumVisualizer';
import { LogoReactiveVisualizer } from '../visualizers/LogoReactiveVisualizer';
import { MatrixRainVisualizer } from '../visualizers/MatrixRainVisualizer';
import { MirrorSpectrumVisualizer } from '../visualizers/MirrorSpectrumVisualizer';
import { ParticleVisualizer } from '../visualizers/ParticleVisualizer';
import { PulseShapesVisualizer } from '../visualizers/PulseShapesVisualizer';
import { RadialWaveformVisualizer } from '../visualizers/RadialWaveform';
import { TunnelVortexVisualizer } from '../visualizers/TunnelVortexVisualizer';
import { Visualizer } from '../visualizers/VisualizerInterface';
import { WaveformVisualizer } from '../visualizers/WaveformVisualizer';

export class VisualizerEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private offscreenCanvas: HTMLCanvasElement | null = null;
  private offscreenCtx: CanvasRenderingContext2D | null = null;
  private secondaryCanvases: Set<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }> = new Set();

  private animationFrameId: number | null = null;
  private isRunning = false;

  // Active visualizer instances map
  private visualizers: Map<VisualizerMode, Visualizer> = new Map();
  private currentMode: VisualizerMode = 'bar-spectrum';

  // Loaded images cache
  private imageCache: Map<string, HTMLImageElement> = new Map();

  // Engine state configuration
  private visualizerConfig: VisualizerConfig;
  private colorConfig: ColorConfig;
  private backgroundConfig: BackgroundConfig;
  private effectsConfig: EffectsConfig;
  private logoConfig: LogoConfig;
  private graphicLayers: GraphicLayer[] = [];
  private reactivity: ReactivityMapping;

  // Frame timing & FPS telemetry
  private lastTime = 0;
  private frameCount = 0;
  private lastFpsUpdate = 0;
  private currentFps = 60;
  private frameTimeMs = 16.6;

  // Interactive Logo Dragging state
  public isDraggingLogo = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private initialLogoX = 50;
  private initialLogoY = 50;

  // Starfield & Grid background state
  private stars: Array<{ x: number; y: number; z: number; size: number }> = [];
  private gridOffset = 0;

  private onStatsUpdate?: (stats: PerformanceStats) => void;

  private manualBeatTriggered = false;

  constructor(
    visualizerConfig?: VisualizerConfig,
    colorConfig?: ColorConfig,
    backgroundConfig?: BackgroundConfig,
    effectsConfig?: EffectsConfig,
    logoConfig?: LogoConfig,
    graphicLayers?: GraphicLayer[],
    reactivity?: ReactivityMapping
  ) {
    this.visualizerConfig = visualizerConfig || {
      mode: 'bar-spectrum',
      barCount: 64,
      barWidth: 6,
      barSpacing: 4,
      barRounded: true,
      heightMultiplier: 1.2,
      mirror: false,
      glow: true,
      glowStrength: 20,
      bassEmphasis: 0.8,
      innerRadius: 100,
      outerRadius: 280,
      circularDirection: 'outward',
      rotationSpeed: 1,
      lineWidth: 3,
      waveformSmoothing: 0.4,
      waveAmplitude: 1.2,
      waveFill: false,
      particleCount: 200,
      particleSize: 3,
      particleSpeed: 1,
      particleSpread: 1,
      particleOpacity: 0.8,
      particleTrails: false,
      shapeType: 'hexagon',
      shapeCount: 5,
      shapeMorphing: true,
    };
    this.colorConfig = colorConfig || {
      mode: 'dual-gradient',
      primary: '#06b6d4',
      secondary: '#ec4899',
      accent: '#38bdf8',
      background: '#09090c',
      spectrumColors: ['#06b6d4', '#3b82f6', '#8b5cf6', '#d946ef', '#ec4899'],
      colorShiftSpeed: 1,
    };
    this.backgroundConfig = backgroundConfig || {
      type: 'gradient',
      color: '#09090c',
      gradientA: '#090d16',
      gradientB: '#020408',
      gradientDirection: 135,
      imageUrl: null,
      brightness: 100,
      blur: 0,
      saturation: 100,
      reactBassZoom: true,
      zoomStrength: 0.08,
      reactBeatPulse: true,
      pulseStrength: 0.15,
      reactTrebleBright: true,
      brightStrength: 0.25,
    };
    this.effectsConfig = effectsConfig || {
      glow: true,
      glowIntensity: 20,
      bloom: true,
      bloomIntensity: 1.0,
      blur: 0,
      motionTrails: false,
      trailAlpha: 0.35,
      vignette: true,
      vignetteStrength: 0.75,
      rgbSplit: true,
      rgbSplitStrength: 6,
      screenShake: false,
      shakeStrength: 8,
      zoomPulse: true,
      zoomStrength: 0.12,
      rotationPulse: false,
      scanlines: true,
      scanlineIntensity: 0.3,
      noise: false,
      noiseIntensity: 0.1,
      reducedFlashing: false,
    };
    this.logoConfig = logoConfig || {
      url: null,
      name: null,
      enabled: false,
      x: 50,
      y: 50,
      scale: 1.0,
      rotation: 0,
      opacity: 1.0,
      brightness: 100,
      contrast: 100,
      saturation: 100,
      blur: 0,
      glow: true,
      glowColor: '#38bdf8',
      glowIntensity: 15,
      reactScaleSource: 'bass',
      reactScaleStrength: 0.35,
      reactRotationSource: 'mid',
      reactRotationStrength: 15,
      reactGlowSource: 'treble',
      reactGlowStrength: 20,
      reactBeatPulse: true,
    };
    this.graphicLayers = graphicLayers || [];
    this.reactivity = reactivity || {
      visualizerScaleSource: 'bass',
      visualizerScaleStrength: 0.3,
      visualizerRotationSource: 'mid',
      visualizerRotationStrength: 20,
      particleSpeedSource: 'beat',
      particleSpeedStrength: 1.5,
      particleCountSource: 'volume',
      particleCountStrength: 1.0,
      backgroundZoomSource: 'bass',
      backgroundZoomStrength: 0.1,
      colorShiftSource: 'beat',
      colorShiftStrength: 1.0,
    };
    this.currentMode = this.visualizerConfig.mode;

    // Instantiate all visualizer modules
    this.visualizers.set('bar-spectrum', new BarSpectrumVisualizer());
    this.visualizers.set('mirror-spectrum', new MirrorSpectrumVisualizer());
    this.visualizers.set('circular-spectrum', new CircularSpectrumVisualizer());
    this.visualizers.set('waveform', new WaveformVisualizer());
    this.visualizers.set('radial-waveform', new RadialWaveformVisualizer());
    this.visualizers.set('particle-storm', new ParticleVisualizer());
    this.visualizers.set('pulse-shapes', new PulseShapesVisualizer());
    this.visualizers.set('logo-reactive', new LogoReactiveVisualizer());
    this.visualizers.set('tunnel-vortex', new TunnelVortexVisualizer());
    this.visualizers.set('matrix-rain', new MatrixRainVisualizer());

    this.initStarfield();
  }

  private initStarfield() {
    this.stars = [];
    for (let i = 0; i < 200; i++) {
      this.stars.push({
        x: (Math.random() - 0.5) * 2000,
        y: (Math.random() - 0.5) * 2000,
        z: Math.random() * 1000 + 1,
        size: Math.random() * 2 + 1,
      });
    }
  }

  public setStatsCallback(cb: (stats: PerformanceStats) => void) {
    this.onStatsUpdate = cb;
  }

  public getPerformanceStats(): PerformanceStats {
    return {
      fps: this.currentFps,
      frameTimeMs: Math.round(this.frameTimeMs * 10) / 10,
      droppedFrames: Math.max(0, 60 - this.currentFps),
      particleCount: this.visualizerConfig?.particleCount || 200,
      audioActive: audioEngine.getInputSource() !== 'none',
    };
  }

  public triggerBeat() {
    this.manualBeatTriggered = true;
  }

  public getMasterCanvas(): HTMLCanvasElement | null {
    return this.canvas;
  }

  public addSecondaryCanvas(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (ctx) {
      this.secondaryCanvases.add({ canvas, ctx });
    }
  }

  public removeSecondaryCanvas(canvas: HTMLCanvasElement) {
    for (const item of this.secondaryCanvases) {
      if (item.canvas === canvas) {
        this.secondaryCanvases.delete(item);
        break;
      }
    }
  }

  public setCanvas(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });

    // Setup offscreen canvas for RGB split & post-processing
    this.offscreenCanvas = document.createElement('canvas');
    this.offscreenCanvas.width = canvas.width;
    this.offscreenCanvas.height = canvas.height;
    this.offscreenCtx = this.offscreenCanvas.getContext('2d', { alpha: true });

    if (this.ctx) {
      this.visualizers.forEach((v) => v.init(this.ctx!, canvas.width, canvas.height));
    }
  }

  public updateConfigs(
    configsOrViz:
      | {
          visualizer?: VisualizerConfig;
          colors?: ColorConfig;
          background?: BackgroundConfig;
          effects?: EffectsConfig;
          logo?: LogoConfig;
          layers?: GraphicLayer[];
          reactivity?: ReactivityMapping;
        }
      | VisualizerConfig,
    colorConfig?: ColorConfig,
    bgConfig?: BackgroundConfig,
    fxConfig?: EffectsConfig,
    logoConfig?: LogoConfig,
    layers?: GraphicLayer[],
    reactivity?: ReactivityMapping
  ) {
    if (configsOrViz && typeof configsOrViz === 'object' && ('visualizer' in configsOrViz || 'colors' in configsOrViz || 'effects' in configsOrViz)) {
      const opts = configsOrViz as {
        visualizer?: VisualizerConfig;
        colors?: ColorConfig;
        background?: BackgroundConfig;
        effects?: EffectsConfig;
        logo?: LogoConfig;
        layers?: GraphicLayer[];
        reactivity?: ReactivityMapping;
      };
      if (opts.visualizer) {
        if (opts.visualizer.mode !== this.currentMode) {
          this.currentMode = opts.visualizer.mode;
          const currentViz = this.visualizers.get(this.currentMode);
          if (currentViz && this.ctx && this.canvas) {
            currentViz.init(this.ctx, this.canvas.width, this.canvas.height);
          }
        }
        this.visualizerConfig = opts.visualizer;
      }
      if (opts.colors) this.colorConfig = opts.colors;
      if (opts.background) this.backgroundConfig = opts.background;
      if (opts.effects) this.effectsConfig = opts.effects;
      if (opts.logo) this.logoConfig = opts.logo;
      if (opts.layers) this.graphicLayers = opts.layers;
      if (opts.reactivity) this.reactivity = opts.reactivity;
    } else {
      const vizConfig = configsOrViz as VisualizerConfig | undefined;
      if (vizConfig) {
        if (vizConfig.mode !== this.currentMode) {
          this.currentMode = vizConfig.mode;
          const currentViz = this.visualizers.get(this.currentMode);
          if (currentViz && this.ctx && this.canvas) {
            currentViz.init(this.ctx, this.canvas.width, this.canvas.height);
          }
        }
        this.visualizerConfig = vizConfig;
      }
      if (colorConfig) this.colorConfig = colorConfig;
      if (bgConfig) this.backgroundConfig = bgConfig;
      if (fxConfig) this.effectsConfig = fxConfig;
      if (logoConfig) this.logoConfig = logoConfig;
      if (layers) this.graphicLayers = layers;
      if (reactivity) this.reactivity = reactivity;
    }
  }

  public preloadImage(url: string): HTMLImageElement {
    if (this.imageCache.has(url)) {
      return this.imageCache.get(url)!;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    this.imageCache.set(url, img);
    return img;
  }

  public start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    this.lastFpsUpdate = this.lastTime;
    this.frameCount = 0;

    const renderLoop = (time: number) => {
      if (!this.isRunning) return;
      const deltaTime = time - this.lastTime;
      this.lastTime = time;
      this.frameTimeMs = deltaTime;

      this.frameCount++;
      if (time - this.lastFpsUpdate >= 500) {
        this.currentFps = Math.round((this.frameCount * 1000) / (time - this.lastFpsUpdate));
        this.frameCount = 0;
        this.lastFpsUpdate = time;

        if (this.onStatsUpdate) {
          this.onStatsUpdate({
            fps: this.currentFps,
            frameTimeMs: Math.round(deltaTime * 10) / 10,
            droppedFrames: Math.max(0, 60 - this.currentFps),
            particleCount: this.visualizerConfig.particleCount || 200,
            audioActive: audioEngine.getInputSource() !== 'none',
          });
        }
      }

      this.renderFrame(deltaTime);
      this.animationFrameId = requestAnimationFrame(renderLoop);
    };

    this.animationFrameId = requestAnimationFrame(renderLoop);
  }

  public stop() {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private renderFrame(deltaTime: number) {
    if (!this.canvas || !this.ctx) return;
    const width = this.canvas.width;
    const height = this.canvas.height;
    if (width === 0 || height === 0) return;

    const audioData = audioEngine.getAudioData();

    // 1. Screen Shake effect calculations
    let shakeX = 0;
    let shakeY = 0;
    if (
      this.effectsConfig.screenShake &&
      !this.effectsConfig.reducedFlashing &&
      (audioData.isBeat || audioData.beatIntensity > 0.4)
    ) {
      const mag = this.effectsConfig.shakeStrength * audioData.beatIntensity;
      shakeX = (Math.random() - 0.5) * mag;
      shakeY = (Math.random() - 0.5) * mag;
    }

    // 2. Clear canvas or render motion trails
    this.ctx.save();
    if (shakeX !== 0 || shakeY !== 0) {
      this.ctx.translate(shakeX, shakeY);
    }

    if (this.effectsConfig.motionTrails && this.backgroundConfig.type !== 'transparent') {
      const trailAlpha = Math.max(0.05, Math.min(0.9, this.effectsConfig.trailAlpha ?? 0.35));
      this.ctx.fillStyle = `rgba(10, 10, 15, ${trailAlpha})`;
      this.ctx.fillRect(-20, -20, width + 40, height + 40);
    } else {
      this.ctx.clearRect(0, 0, width, height);
    }

    // 3. Render Background Layer
    this.renderBackground(this.ctx, width, height, audioData, deltaTime);

    // 4. Render Lower Custom Graphic Layers
    this.renderGraphicLayers(this.ctx, width, height, audioData, false);

    // 5. Render Active Visualizer
    const currentViz = this.visualizers.get(this.currentMode);
    if (currentViz) {
      // Zoom pulse transform if enabled
      let zoomScale = 1.0;
      if (this.effectsConfig.zoomPulse && (audioData.isBeat || audioData.beatIntensity > 0.3)) {
        zoomScale += audioData.beatIntensity * (this.effectsConfig.zoomStrength || 0.15);
      }

      this.ctx.save();
      if (zoomScale !== 1.0) {
        this.ctx.translate(width / 2, height / 2);
        this.ctx.scale(zoomScale, zoomScale);
        this.ctx.translate(-width / 2, -height / 2);
      }

      currentViz.update(audioData, deltaTime, this.visualizerConfig, this.colorConfig);
      currentViz.render(this.ctx, width, height, audioData, this.visualizerConfig, this.colorConfig);
      this.ctx.restore();
    }

    // 6. Render Custom Logo Layer
    this.renderLogo(this.ctx, width, height, audioData);

    // 7. Render Upper Custom Graphic Layers
    this.renderGraphicLayers(this.ctx, width, height, audioData, true);

    // 8. Post Processing Effects (Vignette, Scanlines, Noise, RGB Split)
    this.renderPostProcessing(this.ctx, width, height, audioData);

    this.ctx.restore();

    // 9. Replicate final composite frame to Popout Window / Secondary Output Canvases
    if (this.secondaryCanvases.size > 0 && this.canvas) {
      for (const sec of this.secondaryCanvases) {
        try {
          sec.ctx.drawImage(this.canvas, 0, 0, sec.canvas.width, sec.canvas.height);
        } catch {
          // secondary canvas might be detached
        }
      }
    }
  }

  private renderBackground(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    audioData: AudioData,
    deltaTime: number
  ) {
    const bg = this.backgroundConfig;
    const bgZoom = bg.reactBassZoom ? 1 + audioData.bass * (bg.zoomStrength || 0.1) : 1;
    const bgPulse = bg.reactBeatPulse ? audioData.beatIntensity * (bg.pulseStrength || 0.2) : 0;
    const bgTreble = bg.reactTrebleBright ? audioData.treble * (bg.brightStrength || 0.3) : 0;

    ctx.save();

    if (bg.type === 'transparent') {
      ctx.restore();
      return;
    }

    if (bg.type === 'solid') {
      ctx.fillStyle = bg.color || '#09090c';
      ctx.fillRect(0, 0, width, height);
    } else if (bg.type === 'gradient' || bg.type === 'animated-gradient') {
      const angleRad = ((bg.gradientDirection || 45) * Math.PI) / 180;
      const cx = width / 2;
      const cy = height / 2;
      const len = Math.max(width, height);
      const x1 = cx - Math.cos(angleRad) * (len / 2);
      const y1 = cy - Math.sin(angleRad) * (len / 2);
      const x2 = cx + Math.cos(angleRad) * (len / 2);
      const y2 = cy + Math.sin(angleRad) * (len / 2);

      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, bg.gradientA || '#0f172a');
      grad.addColorStop(1, bg.gradientB || '#020617');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    } else if (bg.type === 'image' && bg.imageUrl) {
      const img = this.preloadImage(bg.imageUrl);
      if (img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.translate(width / 2, height / 2);
        ctx.scale(bgZoom, bgZoom);
        ctx.drawImage(img, -width / 2, -height / 2, width, height);
        ctx.restore();
      }
    } else if (bg.type === 'starfield') {
      // 3D Starfield warp
      ctx.fillStyle = '#050508';
      ctx.fillRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const warpSpeed = 4 * (1 + audioData.bass * 3.0 + audioData.beatIntensity * 4.0);

      ctx.fillStyle = this.colorConfig.primary || '#38bdf8';
      for (const s of this.stars) {
        s.z -= warpSpeed;
        if (s.z <= 0) {
          s.z = 1000;
          s.x = (Math.random() - 0.5) * 2000;
          s.y = (Math.random() - 0.5) * 2000;
        }
        const k = 400 / s.z;
        const px = s.x * k + cx;
        const py = s.y * k + cy;
        if (px >= 0 && px <= width && py >= 0 && py <= height) {
          const size = (1 - s.z / 1000) * s.size * (1 + audioData.treble);
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.5, size), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (bg.type === 'grid') {
      // Synthwave cyber grid horizon
      ctx.fillStyle = '#06060c';
      ctx.fillRect(0, 0, width, height);
      this.gridOffset = (this.gridOffset + 1.2 * (1 + audioData.mids * 2.5)) % 30;

      ctx.strokeStyle = `${this.colorConfig.primary}40`;
      ctx.lineWidth = 1;
      const horizonY = height * 0.55;

      // Perspective vertical lines
      for (let x = -width; x < width * 2; x += 60) {
        ctx.beginPath();
        ctx.moveTo(width / 2, horizonY);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      // Horizontal depth lines
      for (let y = horizonY + this.gridOffset; y < height; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    }

    // Audio-reactive brightness flash/pulse
    if (bgPulse > 0 || bgTreble > 0) {
      ctx.fillStyle = `rgba(255,255,255, ${Math.min(0.3, bgPulse * 0.2 + bgTreble * 0.15)})`;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.restore();
  }

  private renderLogo(ctx: CanvasRenderingContext2D, width: number, height: number, audioData: AudioData) {
    const logo = this.logoConfig;
    if (!logo.enabled || !logo.url) return;

    const img = this.preloadImage(logo.url);
    if (!img.complete || img.naturalWidth === 0) return;

    ctx.save();

    // Position in canvas coordinates
    const logoX = (logo.x / 100) * width;
    const logoY = (logo.y / 100) * height;

    // Reactivity calculations
    let scaleReactive = 1.0;
    if (logo.reactScaleSource === 'bass') scaleReactive += audioData.bass * logo.reactScaleStrength;
    else if (logo.reactScaleSource === 'mid') scaleReactive += audioData.mids * logo.reactScaleStrength;
    else if (logo.reactScaleSource === 'treble') scaleReactive += audioData.treble * logo.reactScaleStrength;
    else if (logo.reactScaleSource === 'beat') scaleReactive += audioData.beatIntensity * logo.reactScaleStrength;

    let rotReactive = 0;
    if (logo.reactRotationSource === 'mid') rotReactive += (audioData.mids - 0.5) * logo.reactRotationStrength;
    else if (logo.reactRotationSource === 'beat') rotReactive += audioData.beatIntensity * logo.reactRotationStrength * 0.2;

    let glowReactive = logo.glowIntensity;
    if (logo.reactGlowSource === 'treble') glowReactive += audioData.treble * logo.reactGlowStrength;
    else if (logo.reactGlowSource === 'beat') glowReactive += audioData.beatIntensity * logo.reactGlowStrength;

    const finalScale = logo.scale * scaleReactive;
    const finalRot = ((logo.rotation + rotReactive) * Math.PI) / 180;

    ctx.translate(logoX, logoY);
    ctx.rotate(finalRot);
    ctx.scale(finalScale, finalScale);
    ctx.globalAlpha = logo.opacity;

    if (logo.blendMode) {
      ctx.globalCompositeOperation = logo.blendMode;
    }

    if (glowReactive > 0) {
      ctx.shadowBlur = glowReactive;
      ctx.shadowColor = logo.glowColor || this.colorConfig.primary;
    }

    // Filter adjustments (brightness, contrast, blur)
    const filters: string[] = [];
    if (logo.brightness !== 100) filters.push(`brightness(${logo.brightness}%)`);
    if (logo.contrast !== 100) filters.push(`contrast(${logo.contrast}%)`);
    if (logo.saturation !== 100) filters.push(`saturate(${logo.saturation}%)`);
    if (logo.blur > 0) filters.push(`blur(${logo.blur}px)`);

    if (filters.length > 0) {
      ctx.filter = filters.join(' ');
    }

    const drawW = img.naturalWidth;
    const drawH = img.naturalHeight;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

    // If dragging, draw bounding box indicator
    if (this.isDraggingLogo) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-drawW / 2 - 6, -drawH / 2 - 6, drawW + 12, drawH + 12);
    }

    ctx.restore();
  }

  private renderGraphicLayers(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    audioData: AudioData,
    topHalf: boolean
  ) {
    const sorted = [...this.graphicLayers].sort((a, b) => a.zIndex - b.zIndex);
    const midPoint = Math.floor(sorted.length / 2);
    const layersToRender = topHalf ? sorted.slice(midPoint) : sorted.slice(0, midPoint);

    for (const layer of layersToRender) {
      if (!layer.visible || !layer.url) continue;
      const img = this.preloadImage(layer.url);
      if (!img.complete || img.naturalWidth === 0) continue;

      ctx.save();
      const lx = (layer.x / 100) * width;
      const ly = (layer.y / 100) * height;

      let scale = layer.scale;
      if (layer.reactPulse && audioData.isBeat) {
        scale *= 1 + (layer.pulseStrength || 0.15) * audioData.beatIntensity;
      }

      ctx.translate(lx, ly);
      ctx.rotate((layer.rotation * Math.PI) / 180);
      ctx.scale(scale, scale);
      ctx.globalAlpha = layer.opacity;

      if (layer.blendMode) {
        ctx.globalCompositeOperation = layer.blendMode;
      }

      const lw = img.naturalWidth;
      const lh = img.naturalHeight;
      ctx.drawImage(img, -lw / 2, -lh / 2, lw, lh);
      ctx.restore();
    }
  }

  private renderPostProcessing(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    audioData: AudioData
  ) {
    const fx = this.effectsConfig;

    // 1. RGB Split / Chromatic Aberration on kick / beat
    if (
      fx.rgbSplit &&
      !fx.reducedFlashing &&
      (audioData.beatIntensity > 0.35 || fx.rgbSplitStrength > 5)
    ) {
      const split = (fx.rgbSplitStrength || 8) * (1 + audioData.beatIntensity * 1.5);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(ctx.canvas, split, 0, width, height, 0, 0, width, height);
      ctx.drawImage(ctx.canvas, -split, 0, width, height, 0, 0, width, height);
      ctx.restore();
    }

    // 2. Scanlines
    if (fx.scanlines) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      const step = 4;
      for (let y = 0; y < height; y += step * 2) {
        ctx.fillRect(0, y, width, step);
      }
      ctx.restore();
    }

    // 3. Vignette
    if (fx.vignette) {
      ctx.save();
      const radius = Math.max(width, height) * 0.75;
      const vignetteGrad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        radius * 0.45,
        width / 2,
        height / 2,
        radius
      );
      vignetteGrad.addColorStop(0, 'rgba(0,0,0,0)');
      vignetteGrad.addColorStop(1, `rgba(0,0,0,${fx.vignetteStrength || 0.85})`);
      ctx.fillStyle = vignetteGrad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // 4. Subtle film noise
    if (fx.noise && fx.noiseIntensity > 0.05) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      const numDots = Math.floor(width * height * 0.0003 * fx.noiseIntensity);
      for (let i = 0; i < numDots; i++) {
        ctx.globalAlpha = Math.random() * fx.noiseIntensity;
        ctx.fillRect(Math.random() * width, Math.random() * height, 1, 1);
      }
      ctx.restore();
    }
  }

  // Interactive on-canvas logo dragging handlers
  public handleMouseDown(canvasX: number, canvasY: number, width: number, height: number): boolean {
    if (!this.logoConfig.enabled || !this.logoConfig.url) return false;

    const logoX = (this.logoConfig.x / 100) * width;
    const logoY = (this.logoConfig.y / 100) * height;
    const dist = Math.hypot(canvasX - logoX, canvasY - logoY);

    if (dist < 100 * this.logoConfig.scale) {
      this.isDraggingLogo = true;
      this.dragStartX = canvasX;
      this.dragStartY = canvasY;
      this.initialLogoX = this.logoConfig.x;
      this.initialLogoY = this.logoConfig.y;
      return true;
    }
    return false;
  }

  public handleMouseMove(
    canvasX: number,
    canvasY: number,
    width: number,
    height: number,
    onLogoUpdate: (newX: number, newY: number) => void
  ) {
    if (!this.isDraggingLogo) return;

    const dx = ((canvasX - this.dragStartX) / width) * 100;
    const dy = ((canvasY - this.dragStartY) / height) * 100;

    const clampedX = Math.max(0, Math.min(100, Math.round(this.initialLogoX + dx)));
    const clampedY = Math.max(0, Math.min(100, Math.round(this.initialLogoY + dy)));

    onLogoUpdate(clampedX, clampedY);
  }

  public handleMouseUp() {
    this.isDraggingLogo = false;
  }

  /**
   * Renders a full frame directly to a target canvas context (e.g. for Popout Window)
   */
  public renderFrameToTarget(targetCtx: CanvasRenderingContext2D, width: number, height: number, deltaTime: number) {
    if (width === 0 || height === 0) return;

    const audioData = audioEngine.getAudioData();

    // 1. Screen Shake
    let shakeX = 0;
    let shakeY = 0;
    if (
      this.effectsConfig.screenShake &&
      !this.effectsConfig.reducedFlashing &&
      (audioData.isBeat || audioData.beatIntensity > 0.4)
    ) {
      const mag = this.effectsConfig.shakeStrength * audioData.beatIntensity;
      shakeX = (Math.random() - 0.5) * mag;
      shakeY = (Math.random() - 0.5) * mag;
    }

    targetCtx.save();
    if (shakeX !== 0 || shakeY !== 0) {
      targetCtx.translate(shakeX, shakeY);
    }

    if (this.effectsConfig.motionTrails && this.backgroundConfig.type !== 'transparent') {
      const trailAlpha = Math.max(0.05, Math.min(0.9, this.effectsConfig.trailAlpha ?? 0.35));
      targetCtx.fillStyle = `rgba(10, 10, 15, ${trailAlpha})`;
      targetCtx.fillRect(-20, -20, width + 40, height + 40);
    } else {
      targetCtx.clearRect(0, 0, width, height);
    }

    // 3. Background
    this.renderBackground(targetCtx, width, height, audioData, deltaTime);

    // 4. Lower Layers
    this.renderGraphicLayers(targetCtx, width, height, audioData, false);

    // 5. Visualizer Mode
    const currentViz = this.visualizers.get(this.currentMode);
    if (currentViz) {
      let zoomScale = 1.0;
      if (this.effectsConfig.zoomPulse && (audioData.isBeat || audioData.beatIntensity > 0.3)) {
        zoomScale += audioData.beatIntensity * (this.effectsConfig.zoomStrength || 0.15);
      }

      targetCtx.save();
      if (zoomScale !== 1.0) {
        targetCtx.translate(width / 2, height / 2);
        targetCtx.scale(zoomScale, zoomScale);
        targetCtx.translate(-width / 2, -height / 2);
      }

      currentViz.update(audioData, deltaTime, this.visualizerConfig, this.colorConfig);
      currentViz.render(targetCtx, width, height, audioData, this.visualizerConfig, this.colorConfig);
      targetCtx.restore();
    }

    // 6. Logo
    this.renderLogo(targetCtx, width, height, audioData);

    // 7. Upper Layers
    this.renderGraphicLayers(targetCtx, width, height, audioData, true);

    // 8. Post Processing
    this.renderPostProcessing(targetCtx, width, height, audioData);

    targetCtx.restore();
  }

  public resize(width: number, height: number) {
    if (!this.canvas) return;
    this.canvas.width = width;
    this.canvas.height = height;
    if (this.offscreenCanvas) {
      this.offscreenCanvas.width = width;
      this.offscreenCanvas.height = height;
    }
    this.visualizers.forEach((v) => v.resize(width, height));
  }

  public destroy() {
    this.stop();
    this.visualizers.forEach((v) => v.destroy());
    this.visualizers.clear();
    this.imageCache.clear();
  }
}

export const visualizerEngine = new VisualizerEngine();

if (typeof window !== 'undefined') {
  (window as unknown as { __SPECTRAN_VISUALIZER_ENGINE__?: VisualizerEngine }).__SPECTRAN_VISUALIZER_ENGINE__ =
    visualizerEngine;
}

