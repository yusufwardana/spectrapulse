import React, { useEffect, useState } from 'react';
import {
  Activity,
  ChevronDown,
  Expand,
  ExternalLink,
  HelpCircle,
  Mic,
  Monitor,
  MonitorUp,
  Music2,
  Radio,
  Sliders,
  Tv,
  VolumeX,
  X,
} from 'lucide-react';
import { AspectRatio, AudioInputSource, PerformanceStats } from '../types';
import { audioEngine } from '../audio/AudioEngine';
import { popoutManager, PopoutState } from '../engine/PopoutManager';

interface HeaderBarProps {
  inputSource: AudioInputSource;
  performanceStats: PerformanceStats;
  aspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  isPerformanceMode: boolean;
  onTogglePerformanceMode: () => void;
  onOpenShortcuts: () => void;
  onOpenObsModal?: () => void;
  onCaptureDesktop: () => void;
  onStartMic: () => void;
  onStartDemo: () => void;
  onStopAudio: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  inputSource,
  performanceStats,
  aspectRatio,
  onAspectRatioChange,
  isPerformanceMode,
  onTogglePerformanceMode,
  onOpenShortcuts,
  onOpenObsModal,
  onCaptureDesktop,
  onStartMic,
  onStartDemo,
  onStopAudio,
}) => {
  const [showInputDropdown, setShowInputDropdown] = useState(false);
  const [showPopoutDropdown, setShowPopoutDropdown] = useState(false);
  const [popoutState, setPopoutState] = useState<PopoutState>(popoutManager.getState());

  useEffect(() => {
    const unsub = popoutManager.subscribe((state) => {
      setPopoutState(state);
    });
    return unsub;
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const getSourceBadge = () => {
    switch (inputSource) {
      case 'desktop':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Desktop Audio
          </span>
        );
      case 'microphone':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            Mic / Input
          </span>
        );
      case 'file':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
            Audio File Playing
          </span>
        );
      case 'demo':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            Synth Beat Demo
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-neutral-800 text-neutral-400 border border-neutral-700">
            <span className="w-2 h-2 rounded-full bg-neutral-500" />
            No Audio Input
          </span>
        );
    }
  };

  return (
    <header className="h-14 bg-neutral-900/95 border-b border-neutral-800/90 px-4 flex items-center justify-between select-none z-30 shrink-0 backdrop-blur">
      {/* Brand & Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Radio className="w-4 h-4 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-extrabold tracking-wider text-white uppercase font-mono">
                Spectra<span className="text-cyan-400">Pulse</span>
              </h1>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20 uppercase tracking-widest">
                LIVE VJ
              </span>
            </div>
          </div>
        </div>

        <div className="h-5 w-px bg-neutral-800 hidden sm:block" />

        {/* Audio Input Control */}
        <div className="relative">
          <button
            onClick={() => setShowInputDropdown(!showInputDropdown)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
              inputSource === 'none'
                ? 'bg-sky-500 text-white border-sky-400 hover:bg-sky-600 shadow-md shadow-sky-500/20'
                : 'bg-neutral-800/80 hover:bg-neutral-800 text-neutral-200 border-neutral-700'
            }`}
          >
            {inputSource === 'desktop' && <Monitor className="w-3.5 h-3.5 text-emerald-400" />}
            {inputSource === 'microphone' && <Mic className="w-3.5 h-3.5 text-cyan-400" />}
            {inputSource === 'demo' && <Music2 className="w-3.5 h-3.5 text-amber-400" />}
            {inputSource === 'none' && <Monitor className="w-3.5 h-3.5" />}
            
            <span>{inputSource === 'none' ? 'Capture Desktop Audio' : 'Audio Source'}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </button>

          {showInputDropdown && (
            <div
              className="absolute left-0 top-full mt-1.5 w-60 rounded-xl bg-neutral-900 border border-neutral-800 p-1.5 shadow-2xl z-50 animate-fade-in"
              onMouseLeave={() => setShowInputDropdown(false)}
            >
              <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Audio Input Source
              </div>
              <button
                onClick={() => {
                  onCaptureDesktop();
                  setShowInputDropdown(false);
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                  inputSource === 'desktop'
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                    : 'text-neutral-300 hover:bg-neutral-800'
                }`}
              >
                <Monitor className="w-4 h-4 text-emerald-400" />
                <div className="flex-1">
                  <div className="font-semibold">Desktop / System Audio</div>
                  <div className="text-[10px] text-neutral-400">Share tab/screen with sound</div>
                </div>
              </button>

              <button
                onClick={() => {
                  onStartMic();
                  setShowInputDropdown(false);
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                  inputSource === 'microphone'
                    ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/20'
                    : 'text-neutral-300 hover:bg-neutral-800'
                }`}
              >
                <Mic className="w-4 h-4 text-cyan-400" />
                <div className="flex-1">
                  <div className="font-semibold">Microphone / Line In</div>
                  <div className="text-[10px] text-neutral-400">External interface or mic</div>
                </div>
              </button>

              <button
                onClick={() => {
                  onStartDemo();
                  setShowInputDropdown(false);
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                  inputSource === 'demo'
                    ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                    : 'text-neutral-300 hover:bg-neutral-800'
                }`}
              >
                <Music2 className="w-4 h-4 text-amber-400" />
                <div className="flex-1">
                  <div className="font-semibold">Built-in Synth Beat Demo</div>
                  <div className="text-[10px] text-neutral-400">Test visualizer without audio feed</div>
                </div>
              </button>

              {inputSource !== 'none' && (
                <div className="mt-1 pt-1 border-t border-neutral-800">
                  <button
                    onClick={() => {
                      onStopAudio();
                      setShowInputDropdown(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                  >
                    <VolumeX className="w-4 h-4" />
                    <span>Disconnect Audio</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live Audio Source Badge */}
        <div className="hidden lg:block">{getSourceBadge()}</div>
      </div>

      {/* Right Controls: Aspect Ratio, Stats, Performance Mode, Fullscreen */}
      <div className="flex items-center gap-3">
        {/* Aspect Ratio Selector */}
        <div className="hidden md:flex items-center gap-1 bg-neutral-950 p-0.5 rounded-lg border border-neutral-800 text-xs">
          {(['16:9', '9:16', '1:1', '4:3', '21:9', 'fill'] as AspectRatio[]).map((ratio) => (
            <button
              key={ratio}
              onClick={() => onAspectRatioChange(ratio)}
              className={`px-2 py-1 rounded text-[11px] font-mono font-medium transition-colors cursor-pointer ${
                aspectRatio === ratio
                  ? 'bg-neutral-800 text-cyan-400 font-bold shadow'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              {ratio}
            </button>
          ))}
        </div>

        {/* FPS Telemetry Badge */}
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-neutral-950/80 border border-neutral-800 text-xs font-mono">
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          <span className={`font-bold ${performanceStats.fps >= 55 ? 'text-emerald-400' : 'text-amber-400'}`}>
            {performanceStats.fps} <span className="text-[10px] text-neutral-500">FPS</span>
          </span>
          <span className="text-neutral-600">|</span>
          <span className="text-neutral-400 text-[11px]">{performanceStats.frameTimeMs}ms</span>
        </div>

        {/* Popout Screen / External Display Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowPopoutDropdown(!showPopoutDropdown)}
            title="Popout Screen / Projector / PiP [O]"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
              popoutState.isPopoutOpen || popoutState.isPiPActive
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-md shadow-emerald-500/20 ring-1 ring-emerald-500/40'
                : 'bg-neutral-800/80 hover:bg-neutral-800 text-neutral-200 border-neutral-700 hover:border-neutral-600'
            }`}
          >
            <MonitorUp className={`w-3.5 h-3.5 ${popoutState.isPopoutOpen || popoutState.isPiPActive ? 'text-emerald-400' : 'text-cyan-400'}`} />
            <span className="hidden sm:inline">
              {popoutState.isPopoutOpen ? 'Popout Aktif' : popoutState.isPiPActive ? 'PiP Aktif' : 'Popout Screen'}
            </span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>

          {showPopoutDropdown && (
            <div
              className="absolute right-0 top-full mt-1.5 w-72 rounded-xl bg-neutral-900 border border-neutral-800 p-2 shadow-2xl z-50 animate-fade-in"
              onMouseLeave={() => setShowPopoutDropdown(false)}
            >
              <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
                <span>Output Screen Popout</span>
                {popoutState.isPopoutOpen && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Live
                  </span>
                )}
              </div>

              {/* 1. Popout Window for 2nd Monitor / Projector / OBS */}
              <button
                onClick={() => {
                  popoutManager.openPopoutWindow();
                  setShowPopoutDropdown(false);
                }}
                className="w-full mt-1 flex items-start gap-2.5 px-2.5 py-2.5 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer hover:bg-neutral-800 group"
              >
                <ExternalLink className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0 group-hover:scale-110 transition-transform" />
                <div className="flex-1">
                  <div className="font-semibold text-white flex items-center justify-between">
                    <span>Popout Window Proyektor</span>
                    <kbd className="px-1 py-0.2 text-[9px] font-mono bg-neutral-950 rounded text-neutral-400">O</kbd>
                  </div>
                  <div className="text-[11px] text-neutral-400 leading-tight mt-0.5">
                    Buka jendela terpisah untuk monitor kedua, proyektor panggung, atau tangkapan OBS Studio.
                  </div>
                </div>
              </button>

              {/* 2. Floating Picture-in-Picture (PiP) */}
              <button
                onClick={async () => {
                  await popoutManager.togglePictureInPicture();
                  setShowPopoutDropdown(false);
                }}
                className="w-full flex items-start gap-2.5 px-2.5 py-2.5 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer hover:bg-neutral-800 group"
              >
                <Tv className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0 group-hover:scale-110 transition-transform" />
                <div className="flex-1">
                  <div className="font-semibold text-white">
                    <span>Floating Picture-in-Picture</span>
                  </div>
                  <div className="text-[11px] text-neutral-400 leading-tight mt-0.5">
                    Layar mini melayang (Always on top) di atas aplikasi musik/DAW/Spotify.
                  </div>
                </div>
              </button>

              {/* 3. OBS Browser Source URL */}
              {onOpenObsModal && (
                <button
                  onClick={() => {
                    onOpenObsModal();
                    setShowPopoutDropdown(false);
                  }}
                  className="w-full flex items-start gap-2.5 px-2.5 py-2.5 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer hover:bg-cyan-500/10 border border-cyan-500/20 group mt-1 bg-cyan-950/20"
                >
                  <Radio className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0 group-hover:scale-110 transition-transform animate-pulse" />
                  <div className="flex-1">
                    <div className="font-bold text-cyan-300 flex items-center justify-between">
                      <span>OBS Browser Source URL</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-mono">OBS</span>
                    </div>
                    <div className="text-[11px] text-neutral-300 leading-tight mt-0.5">
                      Dapatkan link URL transparan / live stream untuk OBS Studio & Streamlabs.
                    </div>
                  </div>
                </button>
              )}

              {/* Active Popout Close option */}
              {popoutState.isPopoutOpen && (
                <div className="mt-1 pt-1 border-t border-neutral-800">
                  <button
                    onClick={() => {
                      popoutManager.closePopoutWindow();
                      setShowPopoutDropdown(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>Tutup Popout Window</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* OBS Browser Source Button */}
        {onOpenObsModal && (
          <button
            onClick={onOpenObsModal}
            title="OBS Browser Source URL for Streaming"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-300 border-cyan-500/40 hover:border-cyan-400 shadow-sm"
          >
            <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            <span className="hidden md:inline">OBS Source</span>
            <span className="text-[9px] px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-mono hidden sm:inline">
              URL
            </span>
          </button>
        )}

        {/* Hotkeys help button */}
        <button
          onClick={onOpenShortcuts}
          title="Keyboard Shortcuts [?]"
          className="p-2 rounded-lg bg-neutral-800/80 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-700 transition-colors cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Performance / Clean Output View Mode */}
        <button
          onClick={onTogglePerformanceMode}
          title="Performance Output Mode [P]"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
            isPerformanceMode
              ? 'bg-cyan-500 text-white border-cyan-400 shadow-lg shadow-cyan-500/30'
              : 'bg-neutral-800/80 hover:bg-neutral-800 text-neutral-200 border-neutral-700 hover:border-neutral-600'
          }`}
        >
          <Tv className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Performance Mode</span>
          <kbd className="hidden md:inline px-1 py-0.2 text-[10px] font-mono bg-neutral-950/60 rounded text-neutral-400">
            P
          </kbd>
        </button>

        {/* Fullscreen Button */}
        <button
          onClick={toggleFullscreen}
          title="Fullscreen [F]"
          className="p-2 rounded-lg bg-neutral-800/80 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-700 transition-colors cursor-pointer"
        >
          <Expand className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
