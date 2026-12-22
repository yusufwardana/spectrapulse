import React, { useRef } from 'react';
import {
  AlignEndHorizontal,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  Eye,
  Flame,
  Image as ImageIcon,
  Move,
  RotateCw,
  Sparkles,
  Trash2,
  UploadCloud,
  Zap,
} from 'lucide-react';
import { LogoConfig, ReactivitySource } from '../types';

interface LogoPanelProps {
  config: LogoConfig;
  onChange: (newConfig: Partial<LogoConfig>) => void;
}

// Built-in crisp SVG sample logos as data URIs so users can test immediately without uploading
const SAMPLE_LOGOS = [
  {
    name: 'Spectra Pulse DJ',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><defs><linearGradient id='g1' x1='0%' y1='0%' x2='100%' y2='100%'><stop offset='0%' stop-color='%2338bdf8'/><stop offset='100%' stop-color='%23ec4899'/></linearGradient></defs><circle cx='100' cy='100' r='90' fill='none' stroke='url(%23g1)' stroke-width='6'/><polygon points='100,30 160,150 40,150' fill='none' stroke='%2338bdf8' stroke-width='4'/><circle cx='100' cy='110' r='25' fill='%23ec4899'/><text x='100' y='185' font-family='sans-serif' font-size='14' font-weight='900' fill='white' text-anchor='middle' letter-spacing='3'>SPECTRA</text></svg>",
  },
  {
    name: 'Cyber Skull',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><defs><linearGradient id='g2' x1='0%' y1='0%' x2='100%' y2='100%'><stop offset='0%' stop-color='%2310b981'/><stop offset='100%' stop-color='%2306b6d4'/></linearGradient></defs><path d='M50 80 C50 35 150 35 150 80 C150 110 135 125 130 145 L70 145 C65 125 50 110 50 80 Z' fill='none' stroke='url(%23g2)' stroke-width='6'/><circle cx='75' cy='85' r='14' fill='%2310b981'/><circle cx='125' cy='85' r='14' fill='%2310b981'/><polygon points='100,105 92,120 108,120' fill='%2306b6d4'/><rect x='82' y='145' width='8' height='15' fill='white'/><rect x='96' y='145' width='8' height='15' fill='white'/><rect x='110' y='145' width='8' height='15' fill='white'/></svg>",
  },
  {
    name: 'Neon Crown',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><defs><linearGradient id='g3' x1='0%' y1='0%' x2='100%' y2='100%'><stop offset='0%' stop-color='%23f59e0b'/><stop offset='100%' stop-color='%23ef4444'/></linearGradient></defs><polygon points='30,140 30,70 65,110 100,50 135,110 170,70 170,140' fill='none' stroke='url(%23g3)' stroke-width='6'/><circle cx='30' cy='65' r='6' fill='%23f59e0b'/><circle cx='100' cy='45' r='8' fill='%23ef4444'/><circle cx='170' cy='65' r='6' fill='%23f59e0b'/><rect x='30' y='145' width='140' height='10' rx='4' fill='url(%23g3)'/></svg>",
  },
];

export const LogoPanel: React.FC<LogoPanelProps> = ({ config, onChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          onChange({
            url: event.target.result as string,
            name: file.name,
            enabled: true,
          });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          onChange({
            url: event.target.result as string,
            name: file.name,
            enabled: true,
          });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const setAlignment = (align: 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right') => {
    switch (align) {
      case 'center':
        onChange({ x: 50, y: 50 });
        break;
      case 'top-left':
        onChange({ x: 15, y: 15 });
        break;
      case 'top-right':
        onChange({ x: 85, y: 15 });
        break;
      case 'bottom-left':
        onChange({ x: 15, y: 85 });
        break;
      case 'bottom-right':
        onChange({ x: 85, y: 85 });
        break;
    }
  };

  return (
    <div className="space-y-6 pb-6 text-neutral-200">
      {/* Upload & Sample Logos Card */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Custom Logo / Emblem
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-400">Visible</span>
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => onChange({ enabled: e.target.checked })}
              className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
            />
          </div>
        </div>

        {/* Drag and drop upload zone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="p-4 rounded-xl border-2 border-dashed border-neutral-700 hover:border-cyan-500/80 bg-neutral-950/60 hover:bg-neutral-950 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors text-center"
        >
          <UploadCloud className="w-6 h-6 text-cyan-400" />
          <div className="text-xs font-semibold text-neutral-200">
            Upload Logo (PNG, SVG, WEBP, JPG)
          </div>
          <div className="text-[10px] text-neutral-400">Click or drag & drop transparent logo here</div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/svg+xml,image/webp,image/jpeg"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        {/* Sample logos quick select */}
        <div className="space-y-1.5 pt-1">
          <div className="text-[11px] font-mono text-neutral-400">Or use sample DJ emblems:</div>
          <div className="grid grid-cols-3 gap-2">
            {SAMPLE_LOGOS.map((sample) => (
              <button
                key={sample.name}
                onClick={() => onChange({ url: sample.url, name: sample.name, enabled: true })}
                className="p-2 rounded-lg bg-neutral-950 border border-neutral-800 hover:border-cyan-500/60 flex flex-col items-center gap-1 transition-colors cursor-pointer"
              >
                <img src={sample.url} alt={sample.name} className="w-8 h-8 object-contain" />
                <span className="text-[10px] text-neutral-300 font-medium truncate w-full text-center">
                  {sample.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {config.url && (
          <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-950 border border-neutral-800">
            <div className="flex items-center gap-2 overflow-hidden">
              <img src={config.url} alt="Logo" className="w-8 h-8 object-contain rounded bg-neutral-900 p-1" />
              <div className="text-xs font-mono text-neutral-200 truncate">{config.name || 'Current Logo'}</div>
            </div>
            <button
              onClick={() => onChange({ url: null, enabled: false })}
              className="p-1.5 text-neutral-400 hover:text-rose-400 transition-colors cursor-pointer"
              title="Remove Logo"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Alignment Presets & Position Controls */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Position & Transform
          </div>
          <span className="text-[10px] text-cyan-400 font-mono flex items-center gap-1">
            <Move className="w-3 h-3" /> Drag on canvas
          </span>
        </div>

        {/* Alignment quick presets */}
        <div className="grid grid-cols-5 gap-1.5">
          {[
            { id: 'top-left', label: 'TL' },
            { id: 'top-right', label: 'TR' },
            { id: 'center', label: 'Center' },
            { id: 'bottom-left', label: 'BL' },
            { id: 'bottom-right', label: 'BR' },
          ].map((pos) => (
            <button
              key={pos.id}
              onClick={() => setAlignment(pos.id as any)}
              className="py-1.5 text-xs font-mono rounded bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 transition-colors cursor-pointer text-center"
            >
              {pos.label}
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Position X</span>
            <span className="text-cyan-400">{config.x}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={config.x}
            onChange={(e) => onChange({ x: parseInt(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Position Y</span>
            <span className="text-cyan-400">{config.y}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={config.y}
            onChange={(e) => onChange({ y: parseInt(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Scale</span>
            <span className="text-cyan-400">{(config.scale ?? 1.0).toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min="0.2"
            max="2.5"
            step="0.05"
            value={config.scale ?? 1.0}
            onChange={(e) => onChange({ scale: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Rotation</span>
            <span className="text-cyan-400">{config.rotation}°</span>
          </div>
          <input
            type="range"
            min="0"
            max="360"
            value={config.rotation}
            onChange={(e) => onChange({ rotation: parseInt(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Glow Intensity</span>
            <span className="text-cyan-400">{config.glowIntensity}px</span>
          </div>
          <input
            type="range"
            min="0"
            max="40"
            value={config.glowIntensity}
            onChange={(e) => onChange({ glowIntensity: parseInt(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>

      {/* Audio-Reactivity Mapping */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-cyan-400" />
          <span>Audio Reactivity Mapping</span>
        </div>

        {/* Scale Reactivity */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="text-neutral-300 font-medium">Logo Scale Reaction</span>
            <select
              value={config.reactScaleSource}
              onChange={(e) => onChange({ reactScaleSource: e.target.value as ReactivitySource })}
              className="bg-neutral-950 border border-neutral-800 text-cyan-400 rounded px-2 py-1 text-xs cursor-pointer"
            >
              <option value="none">None</option>
              <option value="bass">Bass / Sub</option>
              <option value="beat">Kick / Beat</option>
              <option value="mid">Mids</option>
              <option value="treble">Treble</option>
            </select>
          </div>
          {config.reactScaleSource !== 'none' && (
            <input
              type="range"
              min="0.1"
              max="1.5"
              step="0.1"
              value={config.reactScaleStrength}
              onChange={(e) => onChange({ reactScaleStrength: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>

        {/* Rotation Reactivity */}
        <div className="space-y-2 pt-2 border-t border-neutral-800/80">
          <div className="flex justify-between items-center text-xs">
            <span className="text-neutral-300 font-medium">Logo Spin / Rotation</span>
            <select
              value={config.reactRotationSource}
              onChange={(e) => onChange({ reactRotationSource: e.target.value as ReactivitySource })}
              className="bg-neutral-950 border border-neutral-800 text-cyan-400 rounded px-2 py-1 text-xs cursor-pointer"
            >
              <option value="none">None</option>
              <option value="mid">Mids</option>
              <option value="beat">Beat / Pulse</option>
              <option value="bass">Bass</option>
            </select>
          </div>
          {config.reactRotationSource !== 'none' && (
            <input
              type="range"
              min="10"
              max="180"
              step="10"
              value={config.reactRotationStrength}
              onChange={(e) => onChange({ reactRotationStrength: parseInt(e.target.value) })}
              className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>

        {/* Glow Reactivity */}
        <div className="space-y-2 pt-2 border-t border-neutral-800/80">
          <div className="flex justify-between items-center text-xs">
            <span className="text-neutral-300 font-medium">Logo Glow Flash</span>
            <select
              value={config.reactGlowSource}
              onChange={(e) => onChange({ reactGlowSource: e.target.value as ReactivitySource })}
              className="bg-neutral-950 border border-neutral-800 text-cyan-400 rounded px-2 py-1 text-xs cursor-pointer"
            >
              <option value="none">None</option>
              <option value="treble">Treble Sparkle</option>
              <option value="beat">Kick / Beat</option>
              <option value="bass">Bass</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
