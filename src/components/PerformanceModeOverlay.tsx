import React, { useEffect, useState } from 'react';
import {
  Activity,
  ExternalLink,
  Maximize2,
  Minimize2,
  MonitorUp,
  Radio,
  Sliders,
  Tv,
  X,
  Zap,
} from 'lucide-react';
import { AudioInputSource, PerformanceStats, Preset } from '../types';
import { popoutManager, PopoutState } from '../engine/PopoutManager';

interface PerformanceModeOverlayProps {
  isVisible: boolean;
  onExit: () => void;
  inputSource: AudioInputSource;
  performanceStats: PerformanceStats;
  presets: Preset[];
  activePresetId: string | null;
  onSelectPreset: (preset: Preset) => void;
  onTriggerBeat: () => void;
}

export const PerformanceModeOverlay: React.FC<PerformanceModeOverlayProps> = ({
  isVisible,
  onExit,
  inputSource,
  performanceStats,
  presets,
  activePresetId,
  onSelectPreset,
  onTriggerBeat,
}) => {
  const [showControls, setShowControls] = useState(true);
  const [timeoutId, setTimeoutId] = useState<NodeJS.Timeout | null>(null);
  const [popoutState, setPopoutState] = useState<PopoutState>(popoutManager.getState());

  useEffect(() => {
    const unsub = popoutManager.subscribe((state) => {
      setPopoutState(state);
    });
    return unsub;
  }, []);

  // Auto-hide controls after 3.5s of inactivity
  useEffect(() => {
    if (!isVisible) return;

    const handleActivity = () => {
      setShowControls(true);
      if (timeoutId) clearTimeout(timeoutId);
      const id = setTimeout(() => {
        setShowControls(false);
      }, 3500);
      setTimeoutId(id);
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    handleActivity();

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div
      className={`fixed inset-0 pointer-events-none z-40 transition-opacity duration-500 ${
        showControls ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Top Floating Bar */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-3 bg-neutral-950/80 backdrop-blur-md border border-neutral-800/80 px-3 py-1.5 rounded-full shadow-2xl">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span className="text-xs font-mono font-bold text-white tracking-wider">STAGE OUT</span>
          </div>
          <span className="text-neutral-700">|</span>
          <span className="text-xs font-mono text-cyan-400 font-bold">
            {performanceStats.fps} FPS
          </span>
        </div>

        {/* Popout & Stage Controls */}
        <div className="flex items-center gap-2 bg-neutral-950/80 backdrop-blur-md border border-neutral-800/80 p-1 rounded-full shadow-2xl">
          <button
            onClick={() => popoutManager.openPopoutWindow()}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
              popoutState.isPopoutOpen
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'text-neutral-300 hover:text-white bg-neutral-900 hover:bg-neutral-800'
            }`}
            title="Popout Screen to 2nd Monitor or Projector"
          >
            <MonitorUp className="w-3.5 h-3.5 text-cyan-400" />
            <span>{popoutState.isPopoutOpen ? 'Popout Aktif' : 'Popout Screen'}</span>
          </button>

          <button
            onClick={() => popoutManager.togglePictureInPicture()}
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-neutral-300 hover:text-white bg-neutral-900 hover:bg-neutral-800 rounded-full transition-colors cursor-pointer"
            title="Picture-in-Picture Floating Window"
          >
            <Tv className="w-3.5 h-3.5 text-indigo-400" />
            <span>PiP</span>
          </button>

          <button
            onClick={onExit}
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-neutral-300 hover:text-white bg-neutral-900 hover:bg-neutral-800 rounded-full transition-colors cursor-pointer"
          >
            <span>Exit (Esc / P)</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Preset Switcher HUD */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-neutral-950/85 backdrop-blur-md border border-neutral-800/90 p-2 rounded-2xl shadow-2xl pointer-events-auto max-w-full overflow-x-auto">
        <button
          onClick={onTriggerBeat}
          title="Tap Beat (Space)"
          className="p-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 border border-cyan-500/40 transition-colors cursor-pointer shrink-0"
        >
          <Zap className="w-4 h-4" />
        </button>

        <div className="h-6 w-px bg-neutral-800 shrink-0" />

        {/* First 8 Presets */}
        <div className="flex items-center gap-1.5">
          {presets.slice(0, 8).map((preset, index) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => onSelectPreset(preset)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  isActive
                    ? 'bg-cyan-500 text-black font-bold shadow-lg shadow-cyan-500/30 scale-105'
                    : 'bg-neutral-900/90 text-neutral-300 hover:bg-neutral-800 border border-neutral-800'
                }`}
              >
                <span className={`text-[10px] font-mono ${isActive ? 'text-black/70' : 'text-neutral-500'}`}>
                  [{index + 1}]
                </span>
                <span>{preset.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
