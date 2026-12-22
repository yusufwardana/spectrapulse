import React, { useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Download,
  FolderOpen,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { Preset } from '../types';

interface PresetsPanelProps {
  builtInPresets: Preset[];
  userPresets: Preset[];
  activePresetId: string | null;
  onSelectPreset: (preset: Preset) => void;
  onSavePreset: (name: string, description: string, category: string) => void;
  onDeleteUserPreset: (id: string) => void;
  onExportPresets: () => void;
  onImportPresets: (presets: Preset[]) => void;
}

export const PresetsPanel: React.FC<PresetsPanelProps> = ({
  builtInPresets,
  userPresets,
  activePresetId,
  onSelectPreset,
  onSavePreset,
  onDeleteUserPreset,
  onExportPresets,
  onImportPresets,
}) => {
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetDesc, setNewPresetDesc] = useState('');
  const [newPresetCategory, setNewPresetCategory] = useState('Custom');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPresetName.trim()) return;
    onSavePreset(newPresetName.trim(), newPresetDesc.trim(), newPresetCategory);
    setNewPresetName('');
    setNewPresetDesc('');
    setShowSaveModal(false);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (Array.isArray(parsed)) {
            onImportPresets(parsed);
          } else if (parsed && parsed.id) {
            onImportPresets([parsed]);
          }
        } catch (err) {
          alert('Invalid preset JSON file format');
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-6 pb-6 text-neutral-200">
      {/* Action Header */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Stage Preset Library
          </div>
          <button
            onClick={() => setShowSaveModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-cyan-500 hover:bg-cyan-600 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Save Current</span>
          </button>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onExportPresets}
            className="flex-1 py-1.5 px-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-xs font-medium flex items-center justify-center gap-1.5 text-neutral-300 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export JSON</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 py-1.5 px-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-xs font-medium flex items-center justify-center gap-1.5 text-neutral-300 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </div>

      {/* Built-in Presets */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
          Factory Presets (10)
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {builtInPresets.map((preset, index) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => onSelectPreset(preset)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  isActive
                    ? 'bg-neutral-800/90 border-cyan-500 shadow-md shadow-cyan-500/10'
                    : 'bg-neutral-950/70 border-neutral-800/80 hover:bg-neutral-800/60 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-400">
                      {index + 1}
                    </span>
                    <span className="text-xs font-bold text-neutral-100">{preset.name}</span>
                  </div>
                  {isActive && <Check className="w-4 h-4 text-cyan-400 shrink-0" />}
                </div>

                <div className="text-[10px] text-neutral-400 line-clamp-1 mt-1 mb-2">
                  {preset.description}
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-neutral-900 text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-neutral-900 text-neutral-400 font-medium">
                    {preset.category}
                  </span>
                  <div className="flex gap-1">
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: preset.colors.primary }}
                    />
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: preset.colors.secondary }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* User Custom Presets */}
      {userPresets.length > 0 && (
        <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            User Custom Presets ({userPresets.length})
          </div>

          <div className="space-y-2">
            {userPresets.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <div
                  key={preset.id}
                  className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                    isActive
                      ? 'bg-neutral-800/90 border-cyan-500 shadow-md shadow-cyan-500/10'
                      : 'bg-neutral-950/70 border-neutral-800/80 hover:bg-neutral-800/60'
                  }`}
                >
                  <button
                    onClick={() => onSelectPreset(preset)}
                    className="flex-1 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Bookmark className="w-3.5 h-3.5 text-cyan-400" />
                      <span className="text-xs font-bold text-neutral-100">{preset.name}</span>
                    </div>
                    {preset.description && (
                      <div className="text-[10px] text-neutral-400 truncate mt-0.5">
                        {preset.description}
                      </div>
                    )}
                  </button>

                  <button
                    onClick={() => onDeleteUserPreset(preset.id)}
                    className="p-1.5 text-neutral-500 hover:text-rose-400 transition-colors cursor-pointer"
                    title="Delete Preset"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Save Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <form
            onSubmit={handleSave}
            className="bg-neutral-900 border border-neutral-800 rounded-xl max-w-sm w-full p-5 space-y-4 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-white">Save Current Visualizer Preset</h3>

            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-300">Preset Name</label>
              <input
                type="text"
                required
                placeholder="e.g., Festival Laser Drop"
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-300">Description</label>
              <input
                type="text"
                placeholder="e.g., High intensity bass reactor with screen shake"
                value={newPresetDesc}
                onChange={(e) => setNewPresetDesc(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="px-3 py-1.5 text-xs text-neutral-400 hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-bold text-white bg-cyan-500 hover:bg-cyan-600 rounded-lg transition-colors cursor-pointer"
              >
                Save Preset
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
