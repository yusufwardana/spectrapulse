import React, { useRef } from 'react';
import {
  Ghost,
  Grid,
  Image as ImageIcon,
  Layers,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
  Zap,
} from 'lucide-react';
import { BackgroundConfig, BackgroundType } from '../types';

interface BackgroundPanelProps {
  config: BackgroundConfig;
  onChange: (newConfig: Partial<BackgroundConfig>) => void;
}

export const BackgroundPanel: React.FC<BackgroundPanelProps> = ({ config, onChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          onChange({
            imageUrl: event.target.result as string,
            type: 'image',
          });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6 pb-6 text-neutral-200">
      {/* Background Style Selector */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
          Background Canvas Mode
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'gradient', label: 'Gradient', icon: <Layers className="w-4 h-4 text-cyan-400" /> },
            { id: 'starfield', label: 'Starfield', icon: <Star className="w-4 h-4 text-amber-400" /> },
            { id: 'grid', label: 'Retro Grid', icon: <Grid className="w-4 h-4 text-pink-400" /> },
            { id: 'solid', label: 'Solid Dark', icon: <div className="w-4 h-4 rounded bg-neutral-800 border border-neutral-700" /> },
            { id: 'image', label: 'Custom Image', icon: <ImageIcon className="w-4 h-4 text-emerald-400" /> },
            { id: 'transparent', label: 'Transparent (OBS)', icon: <Ghost className="w-4 h-4 text-indigo-400" /> },
          ].map((mode) => (
            <button
              key={mode.id}
              onClick={() => onChange({ type: mode.id as BackgroundType })}
              className={`p-2.5 rounded-xl border text-left flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                config.type === mode.id
                  ? 'bg-neutral-800 border-cyan-500 shadow-md shadow-cyan-500/10 text-white font-bold'
                  : 'bg-neutral-950/60 border-neutral-800 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/60'
              }`}
            >
              {mode.icon}
              <span className="text-xs">{mode.label}</span>
            </button>
          ))}
        </div>

        {/* Custom image upload option */}
        {config.type === 'image' && (
          <div className="space-y-3 pt-2">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="p-4 rounded-xl border-2 border-dashed border-neutral-700 hover:border-cyan-500/80 bg-neutral-950/60 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors text-center"
            >
              <UploadCloud className="w-5 h-5 text-cyan-400" />
              <div className="text-xs font-semibold text-neutral-200">Upload Background Image</div>
              <div className="text-[10px] text-neutral-400">1920x1080 or stage poster</div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />

            {config.imageUrl && (
              <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-950 border border-neutral-800">
                <img src={config.imageUrl} alt="Background" className="w-12 h-7 object-cover rounded" />
                <button
                  onClick={() => onChange({ imageUrl: null, type: 'gradient' })}
                  className="p-1.5 text-neutral-400 hover:text-rose-400 transition-colors cursor-pointer"
                  title="Remove image"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Gradient stops */}
        {config.type === 'gradient' && (
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-neutral-300">Gradient Start</label>
              <div className="flex items-center gap-2 bg-neutral-950 p-1.5 rounded-lg border border-neutral-800">
                <input
                  type="color"
                  value={config.gradientA}
                  onChange={(e) => onChange({ gradientA: e.target.value })}
                  className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                />
                <span className="text-xs font-mono text-neutral-300 uppercase">{config.gradientA}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-neutral-300">Gradient End</label>
              <div className="flex items-center gap-2 bg-neutral-950 p-1.5 rounded-lg border border-neutral-800">
                <input
                  type="color"
                  value={config.gradientB}
                  onChange={(e) => onChange({ gradientB: e.target.value })}
                  className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                />
                <span className="text-xs font-mono text-neutral-300 uppercase">{config.gradientB}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Audio Reactive Background Features */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-cyan-400" />
          <span>Audio-Reactive Dynamics</span>
        </div>

        {/* Bass Zoom */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-300 font-medium">Bass Breathing Zoom</span>
            <input
              type="checkbox"
              checked={config.reactBassZoom}
              onChange={(e) => onChange({ reactBassZoom: e.target.checked })}
              className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
            />
          </div>
          {config.reactBassZoom && (
            <input
              type="range"
              min="0.02"
              max="0.25"
              step="0.01"
              value={config.zoomStrength}
              onChange={(e) => onChange({ zoomStrength: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>

        {/* Beat Pulse */}
        <div className="space-y-1.5 pt-2 border-t border-neutral-800">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-300 font-medium">Kick / Beat Flash Pulse</span>
            <input
              type="checkbox"
              checked={config.reactBeatPulse}
              onChange={(e) => onChange({ reactBeatPulse: e.target.checked })}
              className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
            />
          </div>
          {config.reactBeatPulse && (
            <input
              type="range"
              min="0.05"
              max="0.4"
              step="0.02"
              value={config.pulseStrength}
              onChange={(e) => onChange({ pulseStrength: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>

        {/* Treble Brightness */}
        <div className="space-y-1.5 pt-2 border-t border-neutral-800">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-300 font-medium">Treble Ambient Glow</span>
            <input
              type="checkbox"
              checked={config.reactTrebleBright}
              onChange={(e) => onChange({ reactTrebleBright: e.target.checked })}
              className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
            />
          </div>
          {config.reactTrebleBright && (
            <input
              type="range"
              min="0.05"
              max="0.5"
              step="0.05"
              value={config.brightStrength}
              onChange={(e) => onChange({ brightStrength: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>
      </div>
    </div>
  );
};
