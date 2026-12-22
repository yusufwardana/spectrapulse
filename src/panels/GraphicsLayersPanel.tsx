import React, { useRef } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { GraphicLayer } from '../types';

interface GraphicsLayersPanelProps {
  layers: GraphicLayer[];
  onChange: (layers: GraphicLayer[]) => void;
}

const SAMPLE_OVERLAYS = [
  {
    name: 'Cyber HUD Frame',
    type: 'frame' as const,
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 225'><rect x='10' y='10' width='380' height='205' fill='none' stroke='%2338bdf8' stroke-width='2' stroke-dasharray='30 10 10 10'/><polygon points='10,10 40,10 10,40' fill='%2338bdf8'/><polygon points='390,10 360,10 390,40' fill='%2338bdf8'/><polygon points='10,215 40,215 10,185' fill='%2338bdf8'/><polygon points='390,215 360,215 390,185' fill='%2338bdf8'/><text x='25' y='30' fill='%2338bdf8' font-family='monospace' font-size='8'>REC ● LIVE VJ</text></svg>",
  },
  {
    name: 'Laser Grid Overlay',
    type: 'texture' as const,
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><defs><pattern id='p1' width='20' height='20' patternUnits='userSpaceOnUse'><path d='M 20 0 L 0 0 0 20' fill='none' stroke='%23ec4899' stroke-width='0.5' opacity='0.3'/></pattern></defs><rect width='200' height='200' fill='url(%23p1)'/></svg>",
  },
  {
    name: 'Neon Hex Shield',
    type: 'decoration' as const,
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><polygon points='100,20 170,60 170,140 100,180 30,140 30,60' fill='none' stroke='%23f59e0b' stroke-width='3'/><polygon points='100,40 150,70 150,130 100,160 50,130 50,70' fill='none' stroke='%23ef4444' stroke-width='1.5' opacity='0.7'/></svg>",
  },
];

export const GraphicsLayersPanel: React.FC<GraphicsLayersPanelProps> = ({ layers, onChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const newLayer: GraphicLayer = {
            id: `layer-${Date.now()}`,
            name: file.name.replace(/\.[^/.]+$/, ''),
            url: event.target.result as string,
            type: 'overlay',
            visible: true,
            opacity: 0.85,
            blendMode: 'screen',
            x: 50,
            y: 50,
            scale: 1.0,
            rotation: 0,
            zIndex: layers.length + 1,
            reactPulse: true,
            pulseStrength: 0.15,
          };
          onChange([...layers, newLayer]);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const addSample = (sample: typeof SAMPLE_OVERLAYS[0]) => {
    const newLayer: GraphicLayer = {
      id: `layer-${Date.now()}`,
      name: sample.name,
      url: sample.url,
      type: sample.type,
      visible: true,
      opacity: 0.8,
      blendMode: 'screen',
      x: 50,
      y: 50,
      scale: 1.0,
      rotation: 0,
      zIndex: layers.length + 1,
      reactPulse: true,
      pulseStrength: 0.12,
    };
    onChange([...layers, newLayer]);
  };

  const updateLayer = (id: string, partial: Partial<GraphicLayer>) => {
    onChange(layers.map((l) => (l.id === id ? { ...l, ...partial } : l)));
  };

  const deleteLayer = (id: string) => {
    onChange(layers.filter((l) => l.id !== id));
  };

  const moveLayer = (idx: number, dir: 'up' | 'down') => {
    if ((dir === 'up' && idx === 0) || (dir === 'down' && idx === layers.length - 1)) return;
    const newLayers = [...layers];
    const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
    const temp = newLayers[idx];
    newLayers[idx] = newLayers[targetIdx];
    newLayers[targetIdx] = temp;
    // update zIndex
    newLayers.forEach((l, i) => {
      l.zIndex = i + 1;
    });
    onChange(newLayers);
  };

  return (
    <div className="space-y-6 pb-6 text-neutral-200">
      {/* Upload Custom Graphic Card */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Add Graphic Layer
          </div>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-cyan-500 hover:bg-cyan-600 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Upload Image</span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/svg+xml,image/webp,image/jpeg"
          onChange={handleFileUpload}
          className="hidden"
        />

        {/* Quick sample overlays */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-mono text-neutral-400">Quick Stage Overlays:</div>
          <div className="grid grid-cols-3 gap-2">
            {SAMPLE_OVERLAYS.map((sample) => (
              <button
                key={sample.name}
                onClick={() => addSample(sample)}
                className="p-2 rounded-lg bg-neutral-950 border border-neutral-800 hover:border-cyan-500/60 flex flex-col items-center gap-1 transition-colors cursor-pointer"
              >
                <img src={sample.url} alt={sample.name} className="w-7 h-7 object-contain" />
                <span className="text-[10px] text-neutral-300 font-medium truncate w-full text-center">
                  {sample.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Layer List Card */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
          <span>Active Layers ({layers.length})</span>
          <span className="text-[10px] text-neutral-500">Rendered top to bottom</span>
        </div>

        {layers.length === 0 ? (
          <div className="p-6 text-center text-xs text-neutral-500 border border-dashed border-neutral-800 rounded-xl">
            No graphic layers added yet. Upload an overlay or select a sample above.
          </div>
        ) : (
          <div className="space-y-3">
            {layers.map((layer, idx) => (
              <div
                key={layer.id}
                className="p-3 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <img
                      src={layer.url}
                      alt={layer.name}
                      className="w-6 h-6 object-contain rounded bg-neutral-900 p-0.5"
                    />
                    <span className="text-xs font-bold text-neutral-200 truncate">{layer.name}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updateLayer(layer.id, { visible: !layer.visible })}
                      className="p-1 rounded text-neutral-400 hover:text-white transition-colors cursor-pointer"
                      title="Toggle Visibility"
                    >
                      {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-neutral-600" />}
                    </button>
                    <button
                      onClick={() => moveLayer(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1 rounded text-neutral-400 hover:text-white disabled:opacity-30 cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => moveLayer(idx, 'down')}
                      disabled={idx === layers.length - 1}
                      className="p-1 rounded text-neutral-400 hover:text-white disabled:opacity-30 cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteLayer(layer.id)}
                      className="p-1 rounded text-neutral-400 hover:text-rose-400 transition-colors cursor-pointer"
                      title="Delete Layer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Layer Parameters */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[10px] text-neutral-400">
                      <span>Opacity</span>
                      <span className="text-cyan-400">{Math.round(layer.opacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.1"
                      max="1.0"
                      step="0.05"
                      value={layer.opacity}
                      onChange={(e) => updateLayer(layer.id, { opacity: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-neutral-900 rounded appearance-none cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[10px] text-neutral-400">
                      <span>Scale</span>
                      <span className="text-cyan-400">{(layer.scale ?? 1.0).toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.2"
                      max="2.5"
                      step="0.05"
                      value={layer.scale ?? 1.0}
                      onChange={(e) => updateLayer(layer.id, { scale: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-neutral-900 rounded appearance-none cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-neutral-900 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-neutral-400">Blend:</span>
                    <select
                      value={layer.blendMode}
                      onChange={(e) => updateLayer(layer.id, { blendMode: e.target.value as any })}
                      className="bg-neutral-900 border border-neutral-800 text-[11px] rounded px-1.5 py-0.5 text-neutral-300"
                    >
                      <option value="source-over">Normal</option>
                      <option value="screen">Screen (Glow)</option>
                      <option value="overlay">Overlay</option>
                      <option value="lighten">Lighten</option>
                      <option value="color-dodge">Color Dodge</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <span className="text-[11px] text-neutral-400">Beat Pulse</span>
                    <input
                      type="checkbox"
                      checked={layer.reactPulse}
                      onChange={(e) => updateLayer(layer.id, { reactPulse: e.target.checked })}
                      className="w-3.5 h-3.5 accent-cyan-500 rounded cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
