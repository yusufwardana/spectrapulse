import React from 'react';
import { Keyboard, X } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: '1 – 8', action: 'Quick Switch Presets (1: Neon Spectrum, 2: Cyber Circle, etc.)' },
    { key: 'Space', action: 'Tap Manual Beat / Trigger Visual Pulse' },
    { key: 'O', action: 'Popout Screen Window (2nd Monitor / Projector / OBS Output)' },
    { key: 'P', action: 'Toggle Performance Mode (Clean Stage Output)' },
    { key: 'F', action: 'Toggle Browser Fullscreen' },
    { key: 'V', action: 'Cycle Next Visualizer Style' },
    { key: 'L', action: 'Toggle Logo Visibility' },
    { key: 'B', action: 'Toggle Background Audio-Reactivity' },
    { key: 'M', action: 'Mute / Stop Audio Stream' },
    { key: '← / →', action: 'Previous / Next Preset' },
    { key: 'Esc', action: 'Exit Performance Mode / Close Modals' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl max-w-lg w-full p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-wide">Live Performance Hotkeys</h2>
              <p className="text-xs text-neutral-400">DJ / VJ Stage Keyboard Controls</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
          {shortcuts.map((sc, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-950/70 border border-neutral-800/80 text-sm"
            >
              <span className="text-neutral-300 font-medium">{sc.action}</span>
              <kbd className="px-2.5 py-1 text-xs font-mono font-bold text-sky-300 bg-sky-950/60 border border-sky-500/30 rounded shadow">
                {sc.key}
              </kbd>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-neutral-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-sky-500 hover:bg-sky-600 rounded-lg transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
