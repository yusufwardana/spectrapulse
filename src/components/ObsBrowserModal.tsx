import React, { useState, useMemo } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Ghost,
  HelpCircle,
  Layers,
  Monitor,
  Radio,
  Sliders,
  Sparkles,
  Tv,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { BUILT_IN_PRESETS } from '../presets/presetData';
import { Preset } from '../types';

interface ObsBrowserModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPresetId: string | null;
  userPresets: Preset[];
  onSelectPreset?: (preset: Preset) => void;
}

export const ObsBrowserModal: React.FC<ObsBrowserModalProps> = ({
  isOpen,
  onClose,
  currentPresetId,
  userPresets,
  onSelectPreset,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(currentPresetId || 'neon-spectrum');
  const [isTransparent, setIsTransparent] = useState<boolean>(true);
  const [audioSource, setAudioSource] = useState<'sync' | 'demo' | 'mic'>('sync');
  const [syncRoom, setSyncRoom] = useState<string>('default');
  const [resolution, setResolution] = useState<{ width: number; height: number; label: string }>({
    width: 1920,
    height: 1080,
    label: '1920 × 1080 (16:9 Full HD Stream)',
  });
  const [targetFps, setTargetFps] = useState<number>(60);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCss, setCopiedCss] = useState(false);
  const [activeTab, setActiveTab] = useState<'url-generator' | 'obs-guide'>('url-generator');

  const allPresets = useMemo(() => [...BUILT_IN_PRESETS, ...userPresets], [userPresets]);

  // Generate dynamic OBS Browser Source URL
  const generatedObsUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const origin = window.location.origin;
    const pathname = window.location.pathname;
    const params = new URLSearchParams();

    params.set('mode', 'obs');
    if (selectedPresetId) {
      params.set('preset', selectedPresetId);
    }
    if (isTransparent) {
      params.set('transparent', '1');
    }
    if (syncRoom && syncRoom !== 'default') {
      params.set('room', syncRoom);
    }
    if (audioSource !== 'sync') {
      params.set('audio', audioSource);
    }
    if (targetFps !== 60) {
      params.set('fps', targetFps.toString());
    }

    return `${origin}${pathname}?${params.toString()}`;
  }, [selectedPresetId, isTransparent, syncRoom, audioSource, targetFps]);

  const recommendedObsCss = `body {
  background-color: rgba(0, 0, 0, 0);
  margin: 0px auto;
  overflow: hidden;
}`;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(generatedObsUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // Fallback
    }
  };

  const handleCopyCss = async () => {
    try {
      await navigator.clipboard.writeText(recommendedObsCss);
      setCopiedCss(true);
      setTimeout(() => setCopiedCss(false), 2200);
    } catch {
      // Fallback
    }
  };

  const handleOpenTestWindow = () => {
    window.open(
      generatedObsUrl,
      'SpectraPulseOBSPreview',
      `width=${resolution.width > 1280 ? 1280 : resolution.width},height=${resolution.height > 720 ? 720 : resolution.height},menubar=no,toolbar=no,location=no,status=no`
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-md animate-fade-in">
      <div
        className="relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-neutral-900 border border-neutral-800 shadow-2xl overflow-hidden text-neutral-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Radio className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                OBS Browser Source URL
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  OBS Studio & Streamlabs
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                Tampilkan visualizer audio langsung ke siaran live streaming atau rekaman OBS.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 pt-3 flex gap-2 border-b border-neutral-800/80 bg-neutral-900">
          <button
            onClick={() => setActiveTab('url-generator')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'url-generator'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            URL Generator & Konfigurasi
          </button>
          <button
            onClick={() => setActiveTab('obs-guide')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'obs-guide'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Panduan Pasang di OBS Studio
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar">
          {activeTab === 'url-generator' ? (
            <>
              {/* Output URL Box */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-cyan-400" />
                    Generated OBS Browser URL
                  </span>
                  <span className="text-[11px] text-emerald-400 font-medium">Ready to Paste</span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={generatedObsUrl}
                    className="flex-1 px-3 py-2 text-xs font-mono text-cyan-300 bg-neutral-900/90 border border-neutral-700/80 rounded-lg selection:bg-cyan-500/30 focus:outline-none select-all"
                  />
                  <button
                    onClick={handleCopyUrl}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                      copiedUrl
                        ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-extrabold shadow-lg shadow-cyan-500/20'
                    }`}
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-4 h-4" />
                        Tersalin!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Salin URL
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] text-neutral-400">
                  <span>Cukup masukkan link ini ke Source Browser OBS Studio Anda.</span>
                  <button
                    onClick={handleOpenTestWindow}
                    className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Test Preview OBS
                  </button>
                </div>
              </div>

              {/* Configuration Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Preset Selector */}
                <div className="p-3.5 rounded-xl bg-neutral-950/60 border border-neutral-800/80 space-y-2">
                  <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    Pilih Visualizer Preset
                  </label>
                  <select
                    value={selectedPresetId}
                    onChange={(e) => {
                      setSelectedPresetId(e.target.value);
                      const found = allPresets.find((p) => p.id === e.target.value);
                      if (found && onSelectPreset) onSelectPreset(found);
                    }}
                    className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-neutral-900 border border-neutral-700 text-neutral-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    {allPresets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.visualizerConfig.mode})
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-neutral-400 leading-tight">
                    Preset yang dipilih akan otomatis dimuat saat OBS Browser Source dibuka.
                  </p>
                </div>

                {/* 2. Transparent Background Toggle */}
                <div className="p-3.5 rounded-xl bg-neutral-950/60 border border-neutral-800/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                      <Ghost className="w-3.5 h-3.5 text-indigo-400" />
                      Background Transparan
                    </label>
                    <input
                      type="checkbox"
                      checked={isTransparent}
                      onChange={(e) => setIsTransparent(e.target.checked)}
                      className="w-4 h-4 text-cyan-500 rounded border-neutral-700 focus:ring-cyan-500 cursor-pointer"
                    />
                  </div>
                  <p className="text-[11px] text-neutral-400 leading-tight">
                    {isTransparent
                      ? '✓ Alpha channel aktif. Visualizer menimpa game/kamera tanpa layar hitam.'
                      : 'Background warna/starfield bawaan preset tetap ditampilkan.'}
                  </p>
                </div>

                {/* 3. Audio Sync Mechanism */}
                <div className="p-3.5 rounded-xl bg-neutral-950/60 border border-neutral-800/80 space-y-2">
                  <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    Sumber Audio Visualizer
                  </label>
                  <select
                    value={audioSource}
                    onChange={(e) => setAudioSource(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-neutral-900 border border-neutral-700 text-neutral-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="sync">Cross-Window Sync (Sinkron Tab Utama)</option>
                    <option value="demo">Auto Synth Beat Demo (Stand-alone)</option>
                    <option value="mic">Input Audio OBS / Direct Mic</option>
                  </select>
                  <p className="text-[11px] text-neutral-400 leading-tight">
                    {audioSource === 'sync'
                      ? 'Direkomendasikan! Audio yang ditangkap di SpectraPulse otomatis disinkronkan ke OBS.'
                      : audioSource === 'demo'
                      ? 'Visualizer memainkan demo synth beat otomatis.'
                      : 'OBS menangkap mikrofon atau audio sistem secara langsung.'}
                  </p>
                </div>

                {/* 4. Stream Resolution Presets */}
                <div className="p-3.5 rounded-xl bg-neutral-950/60 border border-neutral-800/80 space-y-2">
                  <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5 text-cyan-400" />
                    Resolusi Stream Target
                  </label>
                  <select
                    value={`${resolution.width}x${resolution.height}`}
                    onChange={(e) => {
                      const [w, h] = e.target.value.split('x').map(Number);
                      setResolution({
                        width: w,
                        height: h,
                        label: `${w} × ${h}`,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-neutral-900 border border-neutral-700 text-neutral-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="1920x1080">1920 × 1080 (16:9 Full HD Stream)</option>
                    <option value="1280x720">1280 × 720 (16:9 720p HD)</option>
                    <option value="2560x1440">2560 × 1440 (16:9 2K QHD)</option>
                    <option value="1080x1920">1080 × 1920 (9:16 Vertical TikTok / Reels)</option>
                    <option value="1080x1080">1080 × 1080 (1:1 Square Overlay)</option>
                  </select>
                  <p className="text-[11px] text-neutral-400 leading-tight">
                    Gunakan nilai Width & Height ini saat menambahkan Browser Source di OBS.
                  </p>
                </div>
              </div>
            </>
          ) : (
            /* OBS Studio Step-by-Step Guide */
            <div className="space-y-4 text-xs leading-relaxed text-neutral-300">
              <div className="p-4 rounded-xl bg-neutral-950/80 border border-neutral-800 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-mono">
                    1
                  </span>
                  Tambahkan Browser Source di OBS Studio
                </h3>
                <ol className="list-decimal list-inside space-y-1.5 pl-2 text-neutral-300">
                  <li>Buka aplikasi <strong>OBS Studio</strong> atau <strong>Streamlabs OBS</strong>.</li>
                  <li>Di panel <strong>Sources (Sumber)</strong>, klik tombol <strong>+ (Tambah)</strong>.</li>
                  <li>Pilih <strong>Browser (Peramban)</strong> dan beri nama (contoh: <em>SpectraPulse Visualizer</em>).</li>
                </ol>
              </div>

              <div className="p-4 rounded-xl bg-neutral-950/80 border border-neutral-800 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-mono">
                    2
                  </span>
                  Atur Properti Browser Source
                </h3>
                <div className="grid grid-cols-2 gap-2.5 pl-2">
                  <div className="p-2.5 rounded-lg bg-neutral-900 border border-neutral-800">
                    <div className="text-[11px] font-bold text-neutral-400">URL</div>
                    <div className="font-mono text-cyan-300 text-[11px] truncate">Tempel URL yang sudah disalin</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-neutral-900 border border-neutral-800">
                    <div className="text-[11px] font-bold text-neutral-400">Width & Height</div>
                    <div className="font-mono text-white text-[11px]">{resolution.width} × {resolution.height}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-neutral-900 border border-neutral-800">
                    <div className="text-[11px] font-bold text-neutral-400">FPS</div>
                    <div className="font-mono text-white text-[11px]">60 FPS</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-neutral-900 border border-neutral-800">
                    <div className="text-[11px] font-bold text-neutral-400">Pengaturan Tambahan</div>
                    <div className="text-[11px] text-neutral-300">Centang "Shutdown source when not visible"</div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-neutral-950/80 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-mono">
                      3
                    </span>
                    Custom CSS OBS (Opsional Transparansi)
                  </h3>
                  <button
                    onClick={handleCopyCss}
                    className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCss ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCss ? 'Tersalin' : 'Salin CSS'}
                  </button>
                </div>
                <pre className="p-2.5 rounded-lg bg-neutral-900 border border-neutral-800 font-mono text-[11px] text-neutral-300 overflow-x-auto">
                  {recommendedObsCss}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-neutral-800 flex items-center justify-between bg-neutral-950/60">
          <div className="text-[11px] text-neutral-400 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Mode OBS berjalan real-time dengan akselerasi GPU Canvas 60 FPS.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Tutup
            </button>
            <button
              onClick={handleCopyUrl}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-neutral-950 transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-cyan-500/20"
            >
              {copiedUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedUrl ? 'URL Tersalin!' : 'Salin OBS Browser URL'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
