export type AudioInputSource = 'desktop' | 'microphone' | 'file' | 'demo' | 'none';

export interface FilePlaybackState {
  fileName: string | null;
  duration: number;
  currentTime: number;
  isPlaying: boolean;
  isLoop: boolean;
  volume: number;
}

export interface AudioBands {
  sub: number;       // 20-60 Hz
  bass: number;      // 60-250 Hz
  lowMid: number;    // 250-500 Hz
  mid: number;       // 500-2000 Hz
  highMid: number;   // 2000-6000 Hz
  treble: number;    // 6000-16000 Hz
}

export interface AudioData {
  volume: number;          // RMS volume 0.0 - 1.0
  peak: number;            // Peak instantaneous amplitude 0.0 - 1.0
  bass: number;            // Normalized Bass 0.0 - 1.0
  subBass: number;         // Normalized Sub-bass 0.0 - 1.0
  lowMid: number;          // Normalized Low Mid 0.0 - 1.0
  mids: number;            // Normalized Mids 0.0 - 1.0
  highMid: number;         // Normalized High Mid 0.0 - 1.0
  treble: number;          // Normalized Treble 0.0 - 1.0
  waveform: Float32Array;  // Time domain data -1.0 to 1.0
  spectrum: Uint8Array;    // Frequency data 0 to 255
  normalizedSpectrum: Float32Array; // 0.0 to 1.0
  beatIntensity: number;   // 0.0 to 1.0 transient punch
  isBeat: boolean;         // Beat trigger this frame
  kickDetected: boolean;   // Kick drum detected
  energy: number;          // Rolling spectral energy
}

export interface AudioEngineConfig {
  fftSize: number;               // 256, 512, 1024, 2048, 4096
  smoothingTimeConstant: number; // 0.0 to 0.99
  sensitivity: number;           // 0.1 to 5.0 (Gain multiplier)
  bassSensitivity: number;       // 0.1 to 3.0
  midSensitivity: number;        // 0.1 to 3.0
  trebleSensitivity: number;     // 0.1 to 3.0
  beatSensitivity: number;       // 0.5 to 3.0
  beatThreshold: number;         // 1.0 to 2.5
  beatDecay: number;             // 0.90 to 0.99
}

export type VisualizerMode =
  | 'bar-spectrum'
  | 'mirror-spectrum'
  | 'circular-spectrum'
  | 'waveform'
  | 'radial-waveform'
  | 'particle-storm'
  | 'pulse-shapes'
  | 'logo-reactive'
  | 'tunnel-vortex'
  | 'matrix-rain';

export type ShapeType = 'circle' | 'ring' | 'triangle' | 'square' | 'hexagon' | 'star';

export interface VisualizerConfig {
  mode: VisualizerMode;
  // Spectrum & Bars
  barCount: number;           // 16 to 256
  barWidth: number;           // 1 to 30
  barSpacing: number;         // 0 to 20
  barRounded: boolean;
  heightMultiplier: number;   // 0.2 to 3.0
  mirror: boolean;
  glow: boolean;
  glowStrength: number;       // 5 to 50
  bassEmphasis: number;       // 0.0 to 2.0
  
  // Circular & Radial
  innerRadius: number;        // 20 to 300
  outerRadius: number;        // 50 to 500
  circularDirection: 'outward' | 'inward' | 'mirrored';
  rotationSpeed: number;      // -5 to 5
  
  // Waveform
  lineWidth: number;          // 1 to 15
  waveformSmoothing: number;  // 0.0 to 0.9
  waveAmplitude: number;      // 0.2 to 3.0
  waveFill: boolean;
  
  // Particles
  particleCount: number;      // 50 to 1000
  particleSize: number;       // 1 to 20
  particleSpeed: number;      // 0.1 to 5.0
  particleSpread: number;     // 0.1 to 3.0
  particleOpacity: number;    // 0.1 to 1.0
  particleTrails: boolean;
  
  // Shapes & Geometry
  shapeType: ShapeType;
  shapeCount: number;         // 1 to 10
  shapeMorphing: boolean;
}

export type ReactivitySource = 'bass' | 'mid' | 'treble' | 'volume' | 'beat' | 'none';

export interface LogoConfig {
  enabled: boolean;
  url: string | null;
  name: string | null;
  x: number;               // 0 to 100 percentage
  y: number;               // 0 to 100 percentage
  scale: number;           // 0.1 to 3.0
  rotation: number;        // 0 to 360 degrees
  opacity: number;         // 0.0 to 1.0
  brightness: number;      // 0 to 200%
  contrast: number;        // 0 to 200%
  saturation: number;      // 0 to 200%
  blur: number;            // 0 to 20px
  glow?: boolean;
  glowIntensity: number;   // 0 to 50px
  glowColor: string;
  blendMode?: GlobalCompositeOperation;
  
  // Reactivity mappings
  reactScaleSource: ReactivitySource;
  reactScaleStrength: number; // 0 to 2.0
  
  reactRotationSource: ReactivitySource;
  reactRotationStrength: number; // 0 to 180
  
  reactGlowSource: ReactivitySource;
  reactGlowStrength: number; // 0 to 50
  
  reactPulseSource?: ReactivitySource;
  reactPulseStrength?: number; // 0 to 2.0
  
  reactDisplacement?: boolean;
  reactBeatPulse?: boolean;
}

export interface GraphicLayer {
  id: string;
  name: string;
  url: string;
  type: 'overlay' | 'frame' | 'texture' | 'decoration';
  visible: boolean;
  opacity: number;
  blendMode: GlobalCompositeOperation;
  x: number;              // 0 to 100 %
  y: number;              // 0 to 100 %
  scale: number;          // 0.1 to 3.0
  rotation: number;       // 0 to 360
  zIndex: number;
  reactPulse: boolean;
  pulseStrength: number;
}

export type BackgroundType = 'solid' | 'gradient' | 'animated-gradient' | 'image' | 'starfield' | 'grid' | 'transparent';

export interface BackgroundConfig {
  type: BackgroundType;
  color: string;
  gradientA: string;
  gradientB: string;
  gradientDirection: number; // 0 to 360 degrees
  imageUrl: string | null;
  brightness: number;        // 0 to 200%
  blur: number;              // 0 to 30px
  saturation: number;        // 0 to 200%
  
  // Reactivity
  reactBassZoom: boolean;
  zoomStrength: number;      // 0 to 0.5
  reactBeatPulse: boolean;
  pulseStrength: number;     // 0 to 0.5
  reactTrebleBright: boolean;
  brightStrength: number;    // 0 to 1.0
}

export type ColorMode = 'single' | 'dual-gradient' | 'multi-gradient' | 'rainbow';

export interface ColorConfig {
  mode: ColorMode;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  spectrumColors: string[];
  colorShiftSpeed: number; // 0 to 5
}

export interface EffectsConfig {
  glow: boolean;
  glowIntensity: number;       // 0 to 50
  bloom: boolean;
  bloomIntensity: number;      // 0 to 2.0
  blur: number;                // 0 to 20px
  motionTrails: boolean;
  trailAlpha: number;          // 0.05 to 0.95 (lower = longer trails)
  vignette: boolean;
  vignetteStrength: number;    // 0 to 1.0
  rgbSplit: boolean;
  rgbSplitStrength: number;    // 0 to 30px
  screenShake: boolean;
  shakeStrength: number;       // 0 to 20px
  zoomPulse: boolean;
  zoomStrength: number;        // 0 to 0.3
  rotationPulse: boolean;
  scanlines: boolean;
  scanlineIntensity: number;   // 0 to 1.0
  noise: boolean;
  noiseIntensity: number;      // 0 to 0.5
  reducedFlashing: boolean;    // Accessibility / Photosensitivity safeguard
}

export interface ReactivityMapping {
  visualizerScaleSource: ReactivitySource;
  visualizerScaleStrength: number;
  visualizerRotationSource: ReactivitySource;
  visualizerRotationStrength: number;
  particleSpeedSource: ReactivitySource;
  particleSpeedStrength: number;
  particleCountSource: ReactivitySource;
  particleCountStrength: number;
  backgroundZoomSource: ReactivitySource;
  backgroundZoomStrength: number;
  colorShiftSource: ReactivitySource;
  colorShiftStrength: number;
}

export type ReactivityConfig = ReactivityMapping;

export interface Preset {
  id: string;
  name: string;
  description: string;
  category: 'Electronic' | 'Ambient' | 'Rock' | 'Club' | 'Minimal' | 'Custom' | string;
  audioConfig: Partial<AudioEngineConfig>;
  visualizerConfig: VisualizerConfig;
  colors: ColorConfig;
  background: BackgroundConfig;
  effects: EffectsConfig;
  reactivity: ReactivityMapping;
  logoConfig?: Partial<LogoConfig>;
  logoSettings?: Partial<LogoConfig>;
}

export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:3' | '21:9' | 'fill';
export type QualityMode = 'low' | 'medium' | 'high' | 'ultra';

export interface PerformanceStats {
  fps: number;
  frameTimeMs: number;
  droppedFrames: number;
  particleCount: number;
  audioActive: boolean;
}
