import React from 'react';
import {
  Activity,
  AlertCircle,
  Eye,
  Layers,
  Radio,
  ShieldCheck,
  Sparkles,
  Tv,
  Zap,
} from 'lucide-react';
import { EffectsConfig } from '../types';

interface EffectsPanelProps {
  config: EffectsConfig;
  onChange: (newConfig: Partial<EffectsConfig>) => void;
}

export const EffectsPanel: React.FC<EffectsPanelProps> = ({ config, onChange }) => {
  return (
    <div className="space-y-6 pb-6 text-neutral-200">
      {/* Accessibility / Safety Toggle */}
      <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0" />
          <div>
            <div className="text-xs font-bold text-neutral-200">Reduced Flashing (Safety)</div>
            <div className="text-[10px] text-neutral-400">
              Suppresses rapid strobe flashes and screen shake for photosensitive comfort
            </div>
          </div>
        </div>
        <input
          type="checkbox"
          checked={config.reducedFlashing}
          onChange={(e) => onChange({ reducedFlashing: e.target.checked })}
          className="w-4 h-4 accent-cyan-500 rounded cursor-pointer shrink-0"
        />
      </div>

      {/* Optical & Glow Post-Processing */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Optical & Glow FX</span>
        </div>

        {/* Glow Intensity */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Glow & Bloom Intensity</span>
            <span className="text-cyan-400">{config.glowIntensity}px</span>
          </div>
          <input
            type="range"
            min="0"
            max="40"
            step="1"
            value={config.glowIntensity}
            onChange={(e) => onChange({ glowIntensity: parseInt(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* RGB Split / Chromatic Aberration */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">RGB Split / Chromatic Aberration</span>
            <span className="text-rose-400">{config.rgbSplitStrength}px</span>
          </div>
          <input
            type="range"
            min="0"
            max="24"
            step="1"
            value={config.rgbSplitStrength}
            onChange={(e) =>
              onChange({
                rgbSplitStrength: parseInt(e.target.value),
                rgbSplit: parseInt(e.target.value) > 0,
              })
            }
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Vignette */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Dark Vignette Strength</span>
            <span className="text-cyan-400">{Math.round(config.vignetteStrength * 100)}%</span>
          </div>
          <input
            type="range"
            min="0.0"
            max="1.0"
            step="0.05"
            value={config.vignetteStrength}
            onChange={(e) =>
              onChange({
                vignetteStrength: parseFloat(e.target.value),
                vignette: parseFloat(e.target.value) > 0,
              })
            }
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>

      {/* Motion & Camera Reactivity FX */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-cyan-400" />
          <span>Motion & Stage Dynamics</span>
        </div>

        {/* Motion Trails */}
        <div className="flex items-center justify-between text-xs">
          <span className="text-neutral-300 font-medium">Motion Trails (Phosphor Decay)</span>
          <input
            type="checkbox"
            checked={config.motionTrails}
            onChange={(e) => onChange({ motionTrails: e.target.checked })}
            className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
          />
        </div>

        {config.motionTrails && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-neutral-400">Trail Persistence</span>
              <span className="text-cyan-400">{Math.round(config.trailAlpha * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="0.8"
              step="0.05"
              value={config.trailAlpha}
              onChange={(e) => onChange({ trailAlpha: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>
        )}

        {/* Screen Shake */}
        <div className="space-y-1.5 pt-2 border-t border-neutral-800">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-300 font-medium">Kick Screen Shake</span>
            <input
              type="checkbox"
              checked={config.screenShake}
              onChange={(e) => onChange({ screenShake: e.target.checked })}
              className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
            />
          </div>
          {config.screenShake && (
            <input
              type="range"
              min="2"
              max="20"
              step="1"
              value={config.shakeStrength}
              onChange={(e) => onChange({ shakeStrength: parseInt(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>

        {/* Zoom Pulse on Beat */}
        <div className="space-y-1.5 pt-2 border-t border-neutral-800">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-300 font-medium">Beat Zoom Pulse</span>
            <input
              type="checkbox"
              checked={config.zoomPulse}
              onChange={(e) => onChange({ zoomPulse: e.target.checked })}
              className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
            />
          </div>
          {config.zoomPulse && (
            <input
              type="range"
              min="0.05"
              max="0.35"
              step="0.02"
              value={config.zoomStrength}
              onChange={(e) => onChange({ zoomStrength: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>
      </div>

      {/* Retro / Stage Textures FX */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
          <Tv className="w-3.5 h-3.5 text-cyan-400" />
          <span>Stage CRT & Scanlines</span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-300 font-medium">CRT Scanline Grid</span>
            <input
              type="checkbox"
              checked={config.scanlines}
              onChange={(e) => onChange({ scanlines: e.target.checked })}
              className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
            />
          </div>
          {config.scanlines && (
            <input
              type="range"
              min="0.1"
              max="0.8"
              step="0.05"
              value={config.scanlineIntensity}
              onChange={(e) => onChange({ scanlineIntensity: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>

        <div className="space-y-1.5 pt-2 border-t border-neutral-800">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-300 font-medium">Film Grain / Noise</span>
            <input
              type="checkbox"
              checked={config.noise}
              onChange={(e) => onChange({ noise: e.target.checked })}
              className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
            />
          </div>
          {config.noise && (
            <input
              type="range"
              min="0.02"
              max="0.2"
              step="0.01"
              value={config.noiseIntensity}
              onChange={(e) => onChange({ noiseIntensity: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>
      </div>
    </div>
  );
};
