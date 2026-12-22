import React from 'react';
import { Palette, Sparkles, Wand2, Zap } from 'lucide-react';
import { ColorConfig, ColorMode } from '../types';

interface ColorsPanelProps {
  config: ColorConfig;
  onChange: (newConfig: Partial<ColorConfig>) => void;
}

const THEME_PALETTES = [
  {
    name: 'Cyberpunk Neon',
    mode: 'dual-gradient' as ColorMode,
    primary: '#06b6d4',
    secondary: '#ec4899',
    accent: '#38bdf8',
    background: '#09090c',
    spectrumColors: ['#06b6d4', '#3b82f6', '#8b5cf6', '#d946ef', '#ec4899'],
  },
  {
    name: 'Acid Glow',
    mode: 'dual-gradient' as ColorMode,
    primary: '#10b981',
    secondary: '#eab308',
    accent: '#a3e635',
    background: '#040d0a',
    spectrumColors: ['#10b981', '#84cc16', '#eab308'],
  },
  {
    name: 'Red Inferno',
    mode: 'dual-gradient' as ColorMode,
    primary: '#ef4444',
    secondary: '#f97316',
    accent: '#fef08a',
    background: '#090505',
    spectrumColors: ['#dc2626', '#ea580c', '#f59e0b', '#ef4444'],
  },
  {
    name: 'Gold Luxury',
    mode: 'multi-gradient' as ColorMode,
    primary: '#f59e0b',
    secondary: '#d97706',
    accent: '#fef08a',
    background: '#0a0907',
    spectrumColors: ['#f59e0b', '#fbbf24', '#fef08a', '#d97706'],
  },
  {
    name: 'Sunset Synthwave',
    mode: 'multi-gradient' as ColorMode,
    primary: '#f43f5e',
    secondary: '#8b5cf6',
    accent: '#fbbf24',
    background: '#080511',
    spectrumColors: ['#f43f5e', '#d946ef', '#8b5cf6', '#06b6d4'],
  },
  {
    name: 'Royal Violet',
    mode: 'dual-gradient' as ColorMode,
    primary: '#8b5cf6',
    secondary: '#06b6d4',
    accent: '#c084fc',
    background: '#07050e',
    spectrumColors: ['#8b5cf6', '#a855f7', '#6366f1', '#06b6d4'],
  },
  {
    name: 'Spectrum Rainbow',
    mode: 'rainbow' as ColorMode,
    primary: '#ef4444',
    secondary: '#06b6d4',
    accent: '#eab308',
    background: '#050508',
    spectrumColors: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7'],
  },
  {
    name: 'Monochrome Ice',
    mode: 'single' as ColorMode,
    primary: '#e2e8f0',
    secondary: '#94a3b8',
    accent: '#ffffff',
    background: '#05070a',
    spectrumColors: ['#f8fafc', '#e2e8f0', '#cbd5e1'],
  },
];

export const ColorsPanel: React.FC<ColorsPanelProps> = ({ config, onChange }) => {
  const applyPalette = (p: typeof THEME_PALETTES[0]) => {
    onChange({
      mode: p.mode,
      primary: p.primary,
      secondary: p.secondary,
      accent: p.accent,
      background: p.background,
      spectrumColors: p.spectrumColors,
    });
  };

  return (
    <div className="space-y-6 pb-6 text-neutral-200">
      {/* Theme Palettes Grid */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
          <Wand2 className="w-3.5 h-3.5 text-cyan-400" />
          <span>Preset Color Themes</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {THEME_PALETTES.map((p) => (
            <button
              key={p.name}
              onClick={() => applyPalette(p)}
              className="p-2.5 rounded-xl bg-neutral-950/70 border border-neutral-800 hover:border-neutral-700 transition-all text-left cursor-pointer space-y-2"
            >
              <div className="text-xs font-semibold text-neutral-200">{p.name}</div>
              <div className="flex h-3 rounded overflow-hidden shadow-inner">
                {p.spectrumColors.map((c, i) => (
                  <div key={i} className="flex-1 h-full" style={{ backgroundColor: c }} />
                ))}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Color Mode & Custom Swatches */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
          Color Blending Mode
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {(['single', 'dual-gradient', 'multi-gradient', 'rainbow'] as ColorMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => onChange({ mode })}
              className={`py-1.5 px-2 rounded text-[11px] font-medium capitalize transition-colors cursor-pointer text-center ${
                config.mode === mode
                  ? 'bg-cyan-500 text-black font-bold shadow'
                  : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
              }`}
            >
              {mode.replace('-', ' ')}
            </button>
          ))}
        </div>

        {/* Custom Color Pickers */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-neutral-300">Primary Color</label>
            <div className="flex items-center gap-2 bg-neutral-950 p-1.5 rounded-lg border border-neutral-800">
              <input
                type="color"
                value={config.primary}
                onChange={(e) => onChange({ primary: e.target.value })}
                className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer"
              />
              <span className="text-xs font-mono text-neutral-300 uppercase">{config.primary}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-neutral-300">Secondary Color</label>
            <div className="flex items-center gap-2 bg-neutral-950 p-1.5 rounded-lg border border-neutral-800">
              <input
                type="color"
                value={config.secondary}
                onChange={(e) => onChange({ secondary: e.target.value })}
                className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer"
              />
              <span className="text-xs font-mono text-neutral-300 uppercase">{config.secondary}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-neutral-300">Accent Highlight</label>
            <div className="flex items-center gap-2 bg-neutral-950 p-1.5 rounded-lg border border-neutral-800">
              <input
                type="color"
                value={config.accent}
                onChange={(e) => onChange({ accent: e.target.value })}
                className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer"
              />
              <span className="text-xs font-mono text-neutral-300 uppercase">{config.accent}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-neutral-300">Canvas Base Dark</label>
            <div className="flex items-center gap-2 bg-neutral-950 p-1.5 rounded-lg border border-neutral-800">
              <input
                type="color"
                value={config.background}
                onChange={(e) => onChange({ background: e.target.value })}
                className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer"
              />
              <span className="text-xs font-mono text-neutral-300 uppercase">{config.background}</span>
            </div>
          </div>
        </div>

        {/* Color Shift Speed */}
        <div className="space-y-1.5 pt-2 border-t border-neutral-800">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Dynamic Color Shift Speed</span>
            <span className="text-cyan-400">{(config.colorShiftSpeed ?? 1.0).toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.0"
            max="4.0"
            step="0.2"
            value={config.colorShiftSpeed ?? 1.0}
            onChange={(e) => onChange({ colorShiftSpeed: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};
