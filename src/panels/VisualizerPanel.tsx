import React from 'react';
import {
  Activity,
  BarChart3,
  CircleDot,
  Disc3,
  Eye,
  Hexagon,
  Orbit,
  Sparkles,
  Terminal,
  Waves,
} from 'lucide-react';
import { ShapeType, VisualizerConfig, VisualizerMode } from '../types';

interface VisualizerPanelProps {
  config: VisualizerConfig;
  onChange: (newConfig: Partial<VisualizerConfig>) => void;
}

export const VisualizerPanel: React.FC<VisualizerPanelProps> = ({ config, onChange }) => {
  const visualizerModes: Array<{
    id: VisualizerMode;
    label: string;
    description: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'bar-spectrum',
      label: 'Bar Spectrum',
      description: 'Classic linear frequency bars with peak hold',
      icon: <BarChart3 className="w-4 h-4 text-cyan-400" />,
    },
    {
      id: 'mirror-spectrum',
      label: 'Mirrored Spectrum',
      description: 'Vertical bidirectional EDM stage spectrum',
      icon: <Activity className="w-4 h-4 text-rose-400" />,
    },
    {
      id: 'circular-spectrum',
      label: 'Circular Spectrum',
      description: 'Rotating radial equalizer surrounding center',
      icon: <Disc3 className="w-4 h-4 text-amber-400" />,
    },
    {
      id: 'waveform',
      label: 'Audio Waveform',
      description: 'Clean oscilloscope time-domain wave line',
      icon: <Waves className="w-4 h-4 text-sky-400" />,
    },
    {
      id: 'radial-waveform',
      label: 'Radial Waveform',
      description: 'Harmonic circular oscillating mandala',
      icon: <CircleDot className="w-4 h-4 text-purple-400" />,
    },
    {
      id: 'particle-storm',
      label: 'Particle Storm',
      description: 'Vortex reacting to kick blast and treble sparkle',
      icon: <Sparkles className="w-4 h-4 text-emerald-400" />,
    },
    {
      id: 'pulse-shapes',
      label: 'Pulse Shapes',
      description: 'Geometric polygons morphing with frequencies',
      icon: <Hexagon className="w-4 h-4 text-pink-400" />,
    },
    {
      id: 'logo-reactive',
      label: 'Logo Reactive',
      description: 'Holographic centerpiece with acoustic shockwaves',
      icon: <Eye className="w-4 h-4 text-indigo-400" />,
    },
    {
      id: 'tunnel-vortex',
      label: 'Tunnel Vortex',
      description: 'Hypnotic 3D cyber tunnel flying towards camera',
      icon: <Orbit className="w-4 h-4 text-orange-400" />,
    },
    {
      id: 'matrix-rain',
      label: 'Matrix Rain',
      description: 'Audio-reactive digital glyph code columns',
      icon: <Terminal className="w-4 h-4 text-green-400" />,
    },
  ];

  return (
    <div className="space-y-6 pb-6 text-neutral-200">
      {/* Mode Selection Grid */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
          Visualizer Style
        </div>
        <div className="grid grid-cols-2 gap-2">
          {visualizerModes.map((mode) => (
            <button
              key={mode.id}
              onClick={() => onChange({ mode: mode.id })}
              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[70px] ${
                config.mode === mode.id
                  ? 'bg-neutral-800 border-cyan-500/80 shadow-md shadow-cyan-500/10'
                  : 'bg-neutral-950/60 border-neutral-800/80 hover:bg-neutral-800/60 hover:border-neutral-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="p-1 rounded bg-neutral-900 border border-neutral-800">{mode.icon}</div>
                <div className="text-xs font-bold text-neutral-100">{mode.label}</div>
              </div>
              <div className="text-[10px] text-neutral-400 line-clamp-1 mt-1">{mode.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Spectrum & Bars Fine Controls */}
      {(config.mode === 'bar-spectrum' ||
        config.mode === 'mirror-spectrum' ||
        config.mode === 'circular-spectrum' ||
        config.mode === 'logo-reactive') && (
        <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Spectrum Parameters
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-300">Bar Count</span>
              <span className="text-cyan-400">{config.barCount}</span>
            </div>
            <input
              type="range"
              min="16"
              max="160"
              step="4"
              value={config.barCount}
              onChange={(e) => onChange({ barCount: parseInt(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-300">Height Multiplier</span>
              <span className="text-cyan-400">{(config.heightMultiplier ?? 1.2).toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.3"
              max="2.5"
              step="0.1"
              value={config.heightMultiplier ?? 1.2}
              onChange={(e) => onChange({ heightMultiplier: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-300">Bar Spacing</span>
              <span className="text-cyan-400">{config.barSpacing ?? 4}px</span>
            </div>
            <input
              type="range"
              min="0"
              max="16"
              step="1"
              value={config.barSpacing ?? 4}
              onChange={(e) => onChange({ barSpacing: parseInt(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-300">Bass Emphasis Punch</span>
              <span className="text-rose-400">{(config.bassEmphasis ?? 0.8).toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.0"
              max="2.0"
              step="0.1"
              value={config.bassEmphasis ?? 0.8}
              onChange={(e) => onChange({ bassEmphasis: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-neutral-800 text-xs">
            <span className="text-neutral-300 font-medium">Rounded Bar Caps</span>
            <input
              type="checkbox"
              checked={config.barRounded}
              onChange={(e) => onChange({ barRounded: e.target.checked })}
              className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
            />
          </div>

          {config.mode === 'bar-spectrum' && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-300 font-medium">Horizontal Mirror Symmetry</span>
              <input
                type="checkbox"
                checked={config.mirror}
                onChange={(e) => onChange({ mirror: e.target.checked })}
                className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
              />
            </div>
          )}
        </div>
      )}

      {/* Circular & Radial Specific Controls */}
      {(config.mode === 'circular-spectrum' ||
        config.mode === 'radial-waveform' ||
        config.mode === 'logo-reactive' ||
        config.mode === 'tunnel-vortex') && (
        <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Circular & Radial Geometry
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-300">Inner Radius (Center Clearance)</span>
              <span className="text-cyan-400">{config.innerRadius}px</span>
            </div>
            <input
              type="range"
              min="30"
              max="260"
              step="5"
              value={config.innerRadius}
              onChange={(e) => onChange({ innerRadius: parseInt(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-300">Rotation Speed</span>
              <span className="text-cyan-400">{(config.rotationSpeed ?? 1.0).toFixed(1)}</span>
            </div>
            <input
              type="range"
              min="-3.0"
              max="3.0"
              step="0.2"
              value={config.rotationSpeed ?? 1.0}
              onChange={(e) => onChange({ rotationSpeed: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {config.mode === 'circular-spectrum' && (
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-mono text-neutral-300">Bar Radial Direction</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['outward', 'inward', 'mirrored'] as const).map((dir) => (
                  <button
                    key={dir}
                    onClick={() => onChange({ circularDirection: dir })}
                    className={`py-1.5 rounded text-xs font-medium capitalize transition-colors cursor-pointer ${
                      config.circularDirection === dir
                        ? 'bg-cyan-500 text-black font-bold shadow'
                        : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
                    }`}
                  >
                    {dir}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Waveform Controls */}
      {(config.mode === 'waveform' || config.mode === 'radial-waveform') && (
        <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Oscilloscope Waveform
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-300">Line Thickness</span>
              <span className="text-cyan-400">{config.lineWidth}px</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              step="0.5"
              value={config.lineWidth}
              onChange={(e) => onChange({ lineWidth: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-300">Wave Amplitude</span>
              <span className="text-cyan-400">{(config.waveAmplitude ?? 1.2).toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.3"
              max="3.0"
              step="0.1"
              value={config.waveAmplitude ?? 1.2}
              onChange={(e) => onChange({ waveAmplitude: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-300">Wave Smoothing</span>
              <span className="text-cyan-400">{(config.waveformSmoothing ?? 0.4).toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="0.9"
              step="0.05"
              value={config.waveformSmoothing ?? 0.4}
              onChange={(e) => onChange({ waveformSmoothing: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {config.mode === 'waveform' && (
            <div className="flex items-center justify-between pt-1 border-t border-neutral-800 text-xs">
              <span className="text-neutral-300 font-medium">Waveform Fill Underneath</span>
              <input
                type="checkbox"
                checked={config.waveFill}
                onChange={(e) => onChange({ waveFill: e.target.checked })}
                className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
              />
            </div>
          )}
        </div>
      )}

      {/* Particle Storm Controls */}
      {config.mode === 'particle-storm' && (
        <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Particle Storm Engine
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-300">Particle Count</span>
              <span className="text-cyan-400">{config.particleCount}</span>
            </div>
            <input
              type="range"
              min="80"
              max="500"
              step="20"
              value={config.particleCount}
              onChange={(e) => onChange({ particleCount: parseInt(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-300">Particle Base Speed</span>
              <span className="text-cyan-400">{(config.particleSpeed ?? 1.0).toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.2"
              max="3.0"
              step="0.1"
              value={config.particleSpeed ?? 1.0}
              onChange={(e) => onChange({ particleSpeed: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-300">Particle Size</span>
              <span className="text-cyan-400">{config.particleSize}px</span>
            </div>
            <input
              type="range"
              min="1"
              max="8"
              step="0.5"
              value={config.particleSize}
              onChange={(e) => onChange({ particleSize: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* Pulse Shapes Geometry */}
      {config.mode === 'pulse-shapes' && (
        <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Geometric Shape Form
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['triangle', 'square', 'hexagon', 'circle', 'ring', 'star'] as ShapeType[]).map((shape) => (
              <button
                key={shape}
                onClick={() => onChange({ shapeType: shape })}
                className={`py-2 px-3 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer border ${
                  config.shapeType === shape
                    ? 'bg-cyan-500 text-black font-bold border-cyan-400 shadow'
                    : 'bg-neutral-950 text-neutral-300 border-neutral-800 hover:bg-neutral-800'
                }`}
              >
                {shape}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
