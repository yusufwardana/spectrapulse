import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Mic,
  Monitor,
  Music2,
  Radio,
  Sparkles,
  Volume2,
  Wifi,
} from 'lucide-react';
import { audioEngine } from './audio/AudioEngine';
import { audioSyncBridge } from './audio/AudioSyncBridge';
import { HeaderBar } from './components/HeaderBar';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { ObsBrowserModal } from './components/ObsBrowserModal';
import { PerformanceModeOverlay } from './components/PerformanceModeOverlay';
import { Sidebar, SidebarTab } from './components/Sidebar';
import { VisualizerCanvas } from './components/VisualizerCanvas';
import { visualizerEngine } from './engine/VisualizerEngine';
import { popoutManager } from './engine/PopoutManager';
import { AudioPanel } from './panels/AudioPanel';
import { BackgroundPanel } from './panels/BackgroundPanel';
import { ColorsPanel } from './panels/ColorsPanel';
import { EffectsPanel } from './panels/EffectsPanel';
import { GraphicsLayersPanel } from './panels/GraphicsLayersPanel';
import { LogoPanel } from './panels/LogoPanel';
import { PresetsPanel } from './panels/PresetsPanel';
import { VisualizerPanel } from './panels/VisualizerPanel';
import { BUILT_IN_PRESETS } from './presets/presetData';
import {
  AspectRatio,
  AudioEngineConfig,
  AudioInputSource,
  BackgroundConfig,
  ColorConfig,
  EffectsConfig,
  GraphicLayer,
  LogoConfig,
  PerformanceStats,
  Preset,
  ReactivityConfig,
  VisualizerConfig,
  VisualizerMode,
} from './types';

const INITIAL_PRESET = BUILT_IN_PRESETS[0];

const DEFAULT_AUDIO_CONFIG: AudioEngineConfig = {
  fftSize: 2048,
  smoothingTimeConstant: 0.82,
  sensitivity: 1.2,
  bassSensitivity: 1.3,
  midSensitivity: 1.0,
  trebleSensitivity: 1.1,
  beatSensitivity: 1.4,
  beatThreshold: 1.2,
  beatDecay: 0.93,
};

export default function App() {
  // OBS Studio Mode detection from URL
  const [isObsMode, setIsObsMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return (
      params.get('mode') === 'obs' ||
      params.get('obs') === '1' ||
      params.get('obs') === 'true' ||
      params.get('stage') === '1'
    );
  });
  const [isObsModalOpen, setIsObsModalOpen] = useState(false);
  const [showObsHud, setShowObsHud] = useState(true);
  const [isRemoteAudioLive, setIsRemoteAudioLive] = useState(false);

  // App UI States
  const [activeTab, setActiveTab] = useState<SidebarTab>('audio');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isPerformanceMode, setIsPerformanceMode] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('fill');
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [inputSource, setInputSource] = useState<AudioInputSource>('none');
  const [audioErrorMessage, setAudioErrorMessage] = useState<string | null>(null);

  // Engine Configuration States
  const [audioConfig, setAudioConfig] = useState<AudioEngineConfig>({
    ...DEFAULT_AUDIO_CONFIG,
    ...(INITIAL_PRESET.audioConfig || {}),
  });
  const [visualizerConfig, setVisualizerConfig] = useState<VisualizerConfig>(INITIAL_PRESET.visualizerConfig);
  const [colors, setColors] = useState<ColorConfig>(INITIAL_PRESET.colors);
  const [background, setBackground] = useState<BackgroundConfig>(INITIAL_PRESET.background);
  const [effects, setEffects] = useState<EffectsConfig>(INITIAL_PRESET.effects);
  const [reactivity, setReactivity] = useState<ReactivityConfig>(INITIAL_PRESET.reactivity);

  // Logo & Layers States
  const [logoConfig, setLogoConfig] = useState<LogoConfig>({
    url: null,
    name: null,
    enabled: false,
    x: 50,
    y: 50,
    scale: 1.0,
    rotation: 0,
    opacity: 1.0,
    brightness: 100,
    contrast: 100,
    saturation: 100,
    blur: 0,
    glow: true,
    glowColor: '#38bdf8',
    glowIntensity: 15,
    reactScaleSource: 'bass',
    reactScaleStrength: 0.35,
    reactRotationSource: 'mid',
    reactRotationStrength: 15,
    reactGlowSource: 'treble',
    reactGlowStrength: 20,
    reactBeatPulse: true,
  });

  const [layers, setLayers] = useState<GraphicLayer[]>([]);

  // Presets Management
  const [activePresetId, setActivePresetId] = useState<string | null>(INITIAL_PRESET.id);
  const [userPresets, setUserPresets] = useState<Preset[]>(() => {
    try {
      const saved = localStorage.getItem('spectrapulse_user_presets');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Performance Telemetry
  const [performanceStats, setPerformanceStats] = useState<PerformanceStats>({
    fps: 60,
    frameTimeMs: 16.6,
    droppedFrames: 0,
  });

  // Sync state changes with the decoupled visualizer engine
  useEffect(() => {
    visualizerEngine.updateConfigs({
      visualizer: visualizerConfig,
      colors,
      background,
      effects,
      reactivity,
      logo: logoConfig,
      layers,
    });
  }, [visualizerConfig, colors, background, effects, reactivity, logoConfig, layers]);

  // Sync audio configs with audio engine
  useEffect(() => {
    audioEngine.updateConfig(audioConfig);
  }, [audioConfig]);

  // Start engine loop & stats ticker on mount
  useEffect(() => {
    visualizerEngine.start();

    const statsInterval = setInterval(() => {
      setPerformanceStats(visualizerEngine.getPerformanceStats());
      setInputSource(audioEngine.getInputSource());
    }, 250);

    return () => {
      visualizerEngine.stop();
      clearInterval(statsInterval);
    };
  }, []);

  // Audio actions
  const handleCaptureDesktop = useCallback(async () => {
    setAudioErrorMessage(null);
    try {
      await audioEngine.startDesktopCapture();
      setInputSource('desktop');
    } catch (err: any) {
      setAudioErrorMessage(
        err?.message || 'Could not capture desktop audio. Please make sure to check "Share tab audio".'
      );
    }
  }, []);

  const handleStartMic = useCallback(async () => {
    setAudioErrorMessage(null);
    try {
      await audioEngine.startMicrophone();
      setInputSource('microphone');
    } catch (err: any) {
      setAudioErrorMessage(err?.message || 'Could not access microphone input.');
    }
  }, []);

  const handleStartDemo = useCallback(() => {
    setAudioErrorMessage(null);
    audioEngine.startDemoBeat();
    setInputSource('demo');
  }, []);

  const handleStopAudio = useCallback(() => {
    audioEngine.stop();
    setInputSource('none');
  }, []);

  const handleTriggerBeat = useCallback(() => {
    visualizerEngine.triggerBeat();
  }, []);

  // Preset Selection
  const handleSelectPreset = useCallback((preset: Preset) => {
    setActivePresetId(preset.id);
    if (preset.audioConfig) setAudioConfig((prev) => ({ ...prev, ...preset.audioConfig }));
    setVisualizerConfig((prev) => ({ ...prev, ...preset.visualizerConfig }));
    setColors((prev) => ({ ...prev, ...preset.colors }));
    setBackground((prev) => ({ ...prev, ...preset.background }));
    setEffects((prev) => ({ ...prev, ...preset.effects }));
    if (preset.reactivity) setReactivity((prev) => ({ ...prev, ...preset.reactivity }));
    if (preset.logoConfig) setLogoConfig((prev) => ({ ...prev, ...preset.logoConfig }));
  }, []);

  // Sync callbacks with Popout Manager
  useEffect(() => {
    popoutManager.setCallbacks({
      onPresetChange: (idx) => {
        if (BUILT_IN_PRESETS[idx]) {
          handleSelectPreset(BUILT_IN_PRESETS[idx]);
        }
      },
      onTriggerBeat: handleTriggerBeat,
    });
  }, [handleSelectPreset, handleTriggerBeat]);

  // Preset Saving
  const handleSavePreset = useCallback(
    (name: string, description: string, category: string) => {
      const newPreset: Preset = {
        id: `user-preset-${Date.now()}`,
        name,
        description,
        category,
        audioConfig,
        visualizerConfig,
        colors,
        background,
        effects,
        reactivity,
        logoConfig,
      };
      const updated = [...userPresets, newPreset];
      setUserPresets(updated);
      setActivePresetId(newPreset.id);
      try {
        localStorage.setItem('spectrapulse_user_presets', JSON.stringify(updated));
      } catch {}
    },
    [userPresets, audioConfig, visualizerConfig, colors, background, effects, reactivity, logoConfig]
  );

  const handleDeleteUserPreset = useCallback((id: string) => {
    setUserPresets((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      try {
        localStorage.setItem('spectrapulse_user_presets', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  const handleExportPresets = useCallback(() => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify([...BUILT_IN_PRESETS, ...userPresets], null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `spectrapulse-presets-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }, [userPresets]);

  const handleImportPresets = useCallback((imported: Preset[]) => {
    setUserPresets((prev) => {
      const updated = [...prev, ...imported];
      try {
        localStorage.setItem('spectrapulse_user_presets', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  // Handle OBS query parameters on load
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const obsParam =
      params.get('mode') === 'obs' ||
      params.get('obs') === '1' ||
      params.get('obs') === 'true' ||
      params.get('stage') === '1';

    if (!obsParam) return;

    // Preset lookup by ID or index
    const presetParam = params.get('preset');
    if (presetParam) {
      const allPresets = [...BUILT_IN_PRESETS, ...userPresets];
      const match =
        allPresets.find((p) => p.id.toLowerCase() === presetParam.toLowerCase()) ||
        allPresets[parseInt(presetParam, 10) - 1];
      if (match) {
        handleSelectPreset(match);
      }
    }

    // Transparent background
    if (params.get('transparent') === '1' || params.get('transparent') === 'true') {
      setBackground((prev) => ({ ...prev, type: 'transparent' }));
    }

    // Audio source selection
    const audioParam = params.get('audio');
    if (audioParam === 'demo') {
      handleStartDemo();
    } else if (audioParam === 'mic') {
      handleStartMic();
    }

    // Auto-hide OBS HUD after 4 seconds
    const timer = setTimeout(() => {
      setShowObsHud(false);
    }, 4000);

    return () => clearTimeout(timer);
  }, [handleSelectPreset, handleStartDemo, handleStartMic, userPresets]);

  // Master Controller Tab: Broadcast Full Visual & Preset state changes
  useEffect(() => {
    if (isObsMode) return;
    audioSyncBridge.broadcast('FULL_PRESET_SYNC', {
      activePresetId,
      visualizerConfig,
      colors,
      background,
      effects,
      reactivity,
      logoConfig,
    });
  }, [isObsMode, activePresetId, visualizerConfig, colors, background, effects, reactivity, logoConfig]);

  // OBS Mode & Receivers: Subscribe to Master Tab State & Sync Handshake
  useEffect(() => {
    const unsubscribe = audioSyncBridge.subscribe((msg) => {
      if (msg.type === 'SYNC_REQUEST_STATE') {
        if (!isObsMode) {
          audioSyncBridge.broadcast(
            'FULL_PRESET_SYNC',
            {
              activePresetId,
              visualizerConfig,
              colors,
              background,
              effects,
              reactivity,
              logoConfig,
            },
            true
          );
        }
      } else if (msg.type === 'FULL_PRESET_SYNC' && msg.payload) {
        if (isObsMode) {
          const p = msg.payload;
          if (p.activePresetId) setActivePresetId(p.activePresetId);
          if (p.visualizerConfig) setVisualizerConfig((prev) => ({ ...prev, ...p.visualizerConfig }));
          if (p.colors) setColors((prev) => ({ ...prev, ...p.colors }));
          if (p.background) {
            const isObsTransparent =
              typeof window !== 'undefined' &&
              (new URLSearchParams(window.location.search).get('transparent') === '1' ||
                new URLSearchParams(window.location.search).get('transparent') === 'true');
            setBackground((prev) => ({
              ...prev,
              ...p.background,
              type: isObsTransparent ? 'transparent' : p.background.type,
            }));
          }
          if (p.effects) setEffects((prev) => ({ ...prev, ...p.effects }));
          if (p.reactivity) setReactivity((prev) => ({ ...prev, ...p.reactivity }));
          if (p.logoConfig) setLogoConfig((prev) => ({ ...prev, ...p.logoConfig }));
        }
      }
    });

    return unsubscribe;
  }, [isObsMode, activePresetId, visualizerConfig, colors, background, effects, reactivity, logoConfig]);

  // Periodic check for live sync audio stream
  useEffect(() => {
    const interval = setInterval(() => {
      setIsRemoteAudioLive(audioEngine.isSyncedReceiving());
    }, 250);
    return () => clearInterval(interval);
  }, []);

  // Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger hotkeys if typing in input
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      // Space -> Tap Beat Pulse
      if (e.code === 'Space') {
        e.preventDefault();
        handleTriggerBeat();
      }
      // O -> Open Popout Window
      else if (e.key.toLowerCase() === 'o') {
        popoutManager.openPopoutWindow();
      }
      // P -> Toggle Performance mode
      else if (e.key.toLowerCase() === 'p') {
        setIsPerformanceMode((prev) => !prev);
      }
      // F -> Fullscreen
      else if (e.key.toLowerCase() === 'f') {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      }
      // V -> Cycle next visualizer
      else if (e.key.toLowerCase() === 'v') {
        const modes: VisualizerMode[] = [
          'bar-spectrum',
          'mirror-spectrum',
          'circular-spectrum',
          'waveform',
          'radial-waveform',
          'particle-storm',
          'pulse-shapes',
          'logo-reactive',
          'tunnel-vortex',
          'matrix-rain',
        ];
        setVisualizerConfig((prev) => {
          const idx = modes.indexOf(prev.mode);
          const nextMode = modes[(idx + 1) % modes.length];
          return { ...prev, mode: nextMode };
        });
      }
      // L -> Toggle Logo
      else if (e.key.toLowerCase() === 'l') {
        setLogoConfig((prev) => ({ ...prev, enabled: !prev.enabled }));
      }
      // B -> Toggle Background Reactivity
      else if (e.key.toLowerCase() === 'b') {
        setBackground((prev) => ({ ...prev, reactBassZoom: !prev.reactBassZoom }));
      }
      // M -> Mute / Stop audio
      else if (e.key.toLowerCase() === 'm') {
        handleStopAudio();
      }
      // 1-8 -> Preset Quick Select
      else if (['1', '2', '3', '4', '5', '6', '7', '8'].includes(e.key)) {
        const idx = parseInt(e.key) - 1;
        if (BUILT_IN_PRESETS[idx]) {
          handleSelectPreset(BUILT_IN_PRESETS[idx]);
        }
      }
      // Arrow Right -> Next Preset
      else if (e.key === 'ArrowRight') {
        const allPresets = [...BUILT_IN_PRESETS, ...userPresets];
        const curIdx = allPresets.findIndex((p) => p.id === activePresetId);
        const nextPreset = allPresets[(curIdx + 1) % allPresets.length];
        if (nextPreset) handleSelectPreset(nextPreset);
      }
      // Arrow Left -> Prev Preset
      else if (e.key === 'ArrowLeft') {
        const allPresets = [...BUILT_IN_PRESETS, ...userPresets];
        const curIdx = allPresets.findIndex((p) => p.id === activePresetId);
        const prevPreset = allPresets[(curIdx - 1 + allPresets.length) % allPresets.length];
        if (prevPreset) handleSelectPreset(prevPreset);
      }
      // Escape -> Exit Performance Mode or Close Modals
      else if (e.key === 'Escape') {
        setIsPerformanceMode(false);
        setIsShortcutsOpen(false);
      }
      // ? -> Shortcuts Modal
      else if (e.key === '?') {
        setIsShortcutsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleTriggerBeat, handleStopAudio, handleSelectPreset, activePresetId, userPresets]);

  if (isObsMode) {
    return (
      <div
        className={`h-screen w-screen relative overflow-hidden select-none ${
          background.type === 'transparent' ? 'bg-transparent' : 'bg-black'
        }`}
      >
        <VisualizerCanvas
          aspectRatio="fill"
          logoConfig={logoConfig}
          onLogoPositionChange={(x, y) => setLogoConfig((prev) => ({ ...prev, x, y }))}
          onTriggerBeat={handleTriggerBeat}
          isPerformanceMode={true}
        />

        {/* Minimalist Floating OBS HUD Bar */}
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
            showObsHud ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 hover:opacity-100 hover:translate-y-0'
          }`}
          onMouseEnter={() => setShowObsHud(true)}
        >
          <div className="flex flex-wrap items-center justify-center gap-2.5 px-4 py-2 rounded-2xl bg-neutral-950/95 border border-neutral-800 shadow-2xl backdrop-blur-md text-xs text-neutral-200">
            {/* Live Sync Status Indicator */}
            <div className="flex items-center gap-1.5">
              {isRemoteAudioLive ? (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  Live Audio Sinkron (Host)
                </span>
              ) : inputSource !== 'none' ? (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40">
                  <Activity className="w-3 h-3 text-cyan-400" />
                  Direct OBS Audio ({inputSource})
                </span>
              ) : (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/40">
                  <Wifi className="w-3 h-3 text-amber-400" />
                  Menunggu Audio Tab Utama...
                </span>
              )}
            </div>

            <span className="text-neutral-700 hidden sm:inline">|</span>

            {/* Quick Preset Selector */}
            <div className="flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 hidden sm:inline" />
              <select
                value={activePresetId || ''}
                onChange={(e) => {
                  const found = [...BUILT_IN_PRESETS, ...userPresets].find((p) => p.id === e.target.value);
                  if (found) handleSelectPreset(found);
                }}
                className="bg-neutral-900 text-neutral-200 border border-neutral-700 rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:border-cyan-500 cursor-pointer"
              >
                {[...BUILT_IN_PRESETS, ...userPresets].map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Transparent Toggle */}
            <button
              onClick={() =>
                setBackground((prev) => ({
                  ...prev,
                  type: prev.type === 'transparent' ? 'gradient' : 'transparent',
                }))
              }
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                background.type === 'transparent'
                  ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                  : 'bg-neutral-800 text-neutral-400 border-neutral-700 hover:text-white'
              }`}
            >
              {background.type === 'transparent' ? 'Transparan (OBS)' : 'Solid BG'}
            </button>

            {/* Direct Audio options if not synced */}
            {!isRemoteAudioLive && inputSource === 'none' && (
              <div className="flex items-center gap-1">
                <button
                  onClick={handleStartMic}
                  title="Direct OBS Mic Capture"
                  className="px-2 py-1 rounded-lg text-[11px] font-bold bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 flex items-center gap-1 cursor-pointer"
                >
                  <Mic className="w-3 h-3 text-cyan-400" />
                  Mic
                </button>
                <button
                  onClick={handleStartDemo}
                  title="Play Synthetic Demo Beat"
                  className="px-2 py-1 rounded-lg text-[11px] font-bold bg-cyan-500 hover:bg-cyan-400 text-black cursor-pointer flex items-center gap-1"
                >
                  <Music2 className="w-3 h-3" />
                  Demo
                </button>
              </div>
            )}

            {/* Mute local direct input */}
            {inputSource !== 'none' && (
              <button
                onClick={handleStopAudio}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 cursor-pointer"
              >
                Mute Audio
              </button>
            )}

            {/* Request State / Resync Button */}
            <button
              onClick={() => {
                audioSyncBridge.broadcast('SYNC_REQUEST_STATE', { clientTime: Date.now() }, true);
              }}
              title="Resinkronkan dengan Tab Utama"
              className="px-2 py-1 text-[11px] font-semibold text-neutral-400 hover:text-cyan-300 transition-colors cursor-pointer hover:underline"
            >
              🔄 Resync
            </button>

            {/* Exit OBS Mode */}
            <a
              href={typeof window !== 'undefined' ? window.location.pathname : '/'}
              className="px-2 py-1 text-[11px] text-neutral-400 hover:text-white transition-colors hover:underline"
            >
              Keluar
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-black text-neutral-100 overflow-hidden font-sans select-none">
      {/* Top Navigation & Status Bar */}
      {!isPerformanceMode && (
        <HeaderBar
          inputSource={inputSource}
          performanceStats={performanceStats}
          aspectRatio={aspectRatio}
          onAspectRatioChange={setAspectRatio}
          isPerformanceMode={isPerformanceMode}
          onTogglePerformanceMode={() => setIsPerformanceMode(true)}
          onOpenShortcuts={() => setIsShortcutsOpen(true)}
          onOpenObsModal={() => setIsObsModalOpen(true)}
          onCaptureDesktop={handleCaptureDesktop}
          onStartMic={handleStartMic}
          onStartDemo={handleStartDemo}
          onStopAudio={handleStopAudio}
        />
      )}

      {/* Main Workspace Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Side Control Panel */}
        {!isPerformanceMode && (
          <Sidebar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          >
            {activeTab === 'audio' && (
              <AudioPanel
                inputSource={inputSource}
                config={audioConfig}
                onConfigChange={(newCfg) => setAudioConfig((prev) => ({ ...prev, ...newCfg }))}
                onCaptureDesktop={handleCaptureDesktop}
                onStartMic={handleStartMic}
                onStartDemo={handleStartDemo}
                onStopAudio={handleStopAudio}
                onTriggerBeat={handleTriggerBeat}
                errorMessage={audioErrorMessage}
              />
            )}

            {activeTab === 'visualizer' && (
              <VisualizerPanel
                config={visualizerConfig}
                onChange={(newCfg) => setVisualizerConfig((prev) => ({ ...prev, ...newCfg }))}
              />
            )}

            {activeTab === 'logo' && (
              <LogoPanel
                config={logoConfig}
                onChange={(newCfg) => setLogoConfig((prev) => ({ ...prev, ...newCfg }))}
              />
            )}

            {activeTab === 'layers' && (
              <GraphicsLayersPanel layers={layers} onChange={setLayers} />
            )}

            {activeTab === 'colors' && (
              <ColorsPanel
                config={colors}
                onChange={(newCfg) => setColors((prev) => ({ ...prev, ...newCfg }))}
              />
            )}

            {activeTab === 'effects' && (
              <EffectsPanel
                config={effects}
                onChange={(newCfg) => setEffects((prev) => ({ ...prev, ...newCfg }))}
              />
            )}

            {activeTab === 'background' && (
              <BackgroundPanel
                config={background}
                onChange={(newCfg) => setBackground((prev) => ({ ...prev, ...newCfg }))}
              />
            )}

            {activeTab === 'presets' && (
              <PresetsPanel
                builtInPresets={BUILT_IN_PRESETS}
                userPresets={userPresets}
                activePresetId={activePresetId}
                onSelectPreset={handleSelectPreset}
                onSavePreset={handleSavePreset}
                onDeleteUserPreset={handleDeleteUserPreset}
                onExportPresets={handleExportPresets}
                onImportPresets={handleImportPresets}
              />
            )}
          </Sidebar>
        )}

        {/* Central Visualizer Canvas Stage */}
        <main className="flex-1 h-full relative overflow-hidden bg-black flex items-center justify-center">
          <VisualizerCanvas
            aspectRatio={aspectRatio}
            logoConfig={logoConfig}
            onLogoPositionChange={(x, y) => setLogoConfig((prev) => ({ ...prev, x, y }))}
            onTriggerBeat={handleTriggerBeat}
            isPerformanceMode={isPerformanceMode}
          />
        </main>
      </div>

      {/* Floating Performance Mode HUD */}
      <PerformanceModeOverlay
        isVisible={isPerformanceMode}
        onExit={() => setIsPerformanceMode(false)}
        inputSource={inputSource}
        performanceStats={performanceStats}
        presets={[...BUILT_IN_PRESETS, ...userPresets]}
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
        onTriggerBeat={handleTriggerBeat}
      />

      {/* Keyboard Shortcuts Reference Modal */}
      <KeyboardShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      {/* OBS Studio Browser Source URL Modal */}
      <ObsBrowserModal
        isOpen={isObsModalOpen}
        onClose={() => setIsObsModalOpen(false)}
        currentPresetId={activePresetId}
        userPresets={userPresets}
        onSelectPreset={handleSelectPreset}
      />
    </div>
  );
}
