import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileAudio,
  Flame,
  HelpCircle,
  Info,
  Mic,
  Monitor,
  Music2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sliders,
  Upload,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { AudioData, AudioEngineConfig, AudioInputSource, FilePlaybackState } from '../types';
import { audioEngine } from '../audio/AudioEngine';

interface AudioPanelProps {
  inputSource: AudioInputSource;
  config: AudioEngineConfig;
  onConfigChange: (newConfig: Partial<AudioEngineConfig>) => void;
  onCaptureDesktop: () => void;
  onStartMic: () => void;
  onStartDemo: () => void;
  onStopAudio: () => void;
  onTriggerBeat: () => void;
  errorMessage?: string | null;
}

export const AudioPanel: React.FC<AudioPanelProps> = ({
  inputSource,
  config,
  onConfigChange,
  onCaptureDesktop,
  onStartMic,
  onStartDemo,
  onStopAudio,
  onTriggerBeat,
  errorMessage,
}) => {
  // Live reactive meters state (sampled at ~20fps for UI smoothness)
  const [liveData, setLiveData] = useState<AudioData | null>(null);
  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [filePlayback, setFilePlayback] = useState<FilePlaybackState>(audioEngine.getFilePlaybackState());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setLiveData(audioEngine.getAudioData());
    }, 45);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const unsub = audioEngine.subscribeFilePlayback((state) => {
      setFilePlayback(state);
    });
    return unsub;
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      audioEngine.loadAudioFile(files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('audio/') || file.name.match(/\.(mp3|wav|ogg|flac|aac|m4a)$/i)) {
        audioEngine.loadAudioFile(file);
      }
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const bands = [
    { label: 'Sub (20-60Hz)', val: liveData?.subBass ?? 0, color: 'bg-rose-500' },
    { label: 'Bass (60-250Hz)', val: liveData?.bass ?? 0, color: 'bg-amber-500' },
    { label: 'Low-Mid (250-500Hz)', val: liveData?.lowMid ?? 0, color: 'bg-yellow-400' },
    { label: 'Mid (500-2kHz)', val: liveData?.mids ?? 0, color: 'bg-emerald-500' },
    { label: 'High-Mid (2-6kHz)', val: liveData?.highMid ?? 0, color: 'bg-cyan-500' },
    { label: 'Treble (6-16kHz)', val: liveData?.treble ?? 0, color: 'bg-indigo-500' },
  ];

  return (
    <div className="space-y-6 pb-6 text-neutral-200">
      {/* Audio Capture Action Card */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Sumber Input Audio
          </div>
          <button
            onClick={() => setShowGuide(!showGuide)}
            className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium transition-colors cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{showGuide ? 'Sembunyikan Panduan' : 'Panduan Capture Audio'}</span>
            {showGuide ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {/* Primary Desktop Capture Button */}
        <button
          onClick={onCaptureDesktop}
          className={`w-full py-3.5 px-4 rounded-xl flex items-center justify-center gap-2.5 font-bold text-sm transition-all cursor-pointer shadow-lg ${
            inputSource === 'desktop'
              ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/25 ring-2 ring-emerald-400/50'
              : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-cyan-500/20'
          }`}
        >
          <Monitor className="w-5 h-5" />
          <span>{inputSource === 'desktop' ? '✓ Desktop Audio Terhubung (Aktif)' : 'Capture Desktop Audio (YouTube / Spotify)'}</span>
        </button>

        {/* Step-by-step Desktop Capture Guide */}
        {showGuide && (
          <div className="p-3.5 rounded-xl bg-cyan-950/30 border border-cyan-500/30 text-xs text-neutral-300 space-y-2.5">
            <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs">
              <Info className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Cara Menghubungkan Audio Desktop (PENTING):</span>
            </div>

            <div className="space-y-2 text-[11px] leading-relaxed">
              <div className="flex items-start gap-2 bg-neutral-950/60 p-2 rounded-lg border border-neutral-800/80">
                <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center shrink-0 text-[10px]">
                  1
                </span>
                <div>
                  Klik tombol <strong>Capture Desktop Audio</strong> di atas. Dialog share browser akan terbuka.
                </div>
              </div>

              <div className="flex items-start gap-2 bg-neutral-950/60 p-2 rounded-lg border border-neutral-800/80">
                <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center shrink-0 text-[10px]">
                  2
                </span>
                <div>
                  Pilih tab <strong>"Tab Chrome" (Chrome Tab)</strong> (misal tab YouTube / Spotify) ATAU <strong>"Seluruh Layar" (Entire Screen)</strong>.
                  <span className="block text-amber-300/90 font-medium mt-0.5">
                    * Pengguna Mac (macOS): browser hanya bisa menangkap audio jika memilih <strong>"Tab Chrome"</strong>.
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2 bg-emerald-950/40 p-2 rounded-lg border border-emerald-500/40">
                <span className="w-5 h-5 rounded-full bg-emerald-500/30 text-emerald-300 font-bold flex items-center justify-center shrink-0 text-[10px]">
                  3
                </span>
                <div>
                  <strong className="text-emerald-300">WAJIB CENTANG:</strong> Di pojok kiri bawah jendela dialog, centang kotak{' '}
                  <span className="underline font-bold text-white">"Bagikan audio tab" / "Share audio"</span> sebelum klik Share!
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Fallback Inputs & File Upload */}
        <div className="space-y-2 pt-1">
          <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
            Alternatif Input Lainnya:
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onStartMic}
              className={`py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                inputSource === 'microphone'
                  ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40 ring-1 ring-cyan-500/40'
                  : 'bg-neutral-800/80 hover:bg-neutral-800 text-neutral-300 border-neutral-700'
              }`}
            >
              <Mic className="w-3.5 h-3.5 text-cyan-400" />
              <span>Microphone / Line-In</span>
            </button>

            <button
              onClick={onStartDemo}
              className={`py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                inputSource === 'demo'
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 ring-1 ring-amber-500/40'
                  : 'bg-neutral-800/80 hover:bg-neutral-800 text-neutral-300 border-neutral-700'
              }`}
            >
              <Music2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Synth Beat Demo</span>
            </button>
          </div>
        </div>

        {/* Audio File Player & Drop Zone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className={`p-3.5 rounded-xl border transition-all ${
            inputSource === 'file'
              ? 'bg-indigo-950/30 border-indigo-500/50 ring-1 ring-indigo-500/30'
              : 'bg-neutral-950/60 border-neutral-800 hover:border-neutral-700'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="audio/*,.mp3,.wav,.ogg,.flac,.aac,.m4a"
            className="hidden"
          />

          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-300">
              <FileAudio className="w-4 h-4 text-indigo-400" />
              <span>Putar File Musik (MP3 / WAV / FLAC)</span>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow"
            >
              <Upload className="w-3 h-3" />
              <span>Pilih File</span>
            </button>
          </div>

          {inputSource === 'file' && filePlayback.fileName ? (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-white truncate max-w-[200px]" title={filePlayback.fileName}>
                  {filePlayback.fileName}
                </span>
                <span className="font-mono text-[10px] text-neutral-400">
                  {formatTime(filePlayback.currentTime)} / {formatTime(filePlayback.duration)}
                </span>
              </div>

              {/* Progress Seek Bar */}
              <input
                type="range"
                min="0"
                max={filePlayback.duration || 100}
                step="0.1"
                value={filePlayback.currentTime}
                onChange={(e) => audioEngine.seekFile(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-neutral-900 rounded-lg appearance-none cursor-pointer accent-indigo-400"
              />

              {/* Controls */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => audioEngine.toggleFilePlay()}
                    className="p-1.5 rounded-full bg-indigo-500 hover:bg-indigo-400 text-white transition-colors cursor-pointer shadow"
                  >
                    {filePlayback.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                  </button>
                  <button
                    onClick={() => audioEngine.toggleFileLoop()}
                    className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer border ${
                      filePlayback.isLoop
                        ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                        : 'bg-neutral-900 text-neutral-400 border-neutral-800'
                    }`}
                    title="Ulangi Lagu (Loop)"
                  >
                    <Repeat className="w-3 h-3" />
                    <span className="text-[10px]">Loop</span>
                  </button>
                </div>

                {/* Volume Slider */}
                <div className="flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-neutral-400" />
                  <input
                    type="range"
                    min="0"
                    max="1.5"
                    step="0.05"
                    value={filePlayback.volume}
                    onChange={(e) => audioEngine.setFileVolume(parseFloat(e.target.value))}
                    className="w-16 h-1 bg-neutral-900 rounded appearance-none cursor-pointer accent-indigo-400"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="py-3 px-2 text-center rounded-lg border border-dashed border-neutral-800 hover:border-indigo-500/50 cursor-pointer transition-colors"
            >
              <p className="text-[11px] text-neutral-400">
                Klik atau Drag & Drop file audio di sini untuk memutar lagu langsung di visualizer
              </p>
            </div>
          )}
        </div>

        {inputSource !== 'none' && (
          <button
            onClick={onStopAudio}
            className="w-full py-2 px-3 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <VolumeX className="w-3.5 h-3.5" />
            <span>Matikan Input Audio</span>
          </button>
        )}

        {/* Error notification banner if any */}
        {errorMessage && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <div className="leading-relaxed">{errorMessage}</div>
          </div>
        )}
      </div>

      {/* Live Equalizer & Beat Meters */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Analisis Spektrum Real-Time
          </div>
          {/* Transient Beat & Kick LEDs */}
          <div className="flex items-center gap-2">
            <span
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-all ${
                liveData?.kickDetected || (liveData?.beatIntensity ?? 0) > 0.5
                  ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/50 scale-105'
                  : 'bg-neutral-800 text-neutral-500'
              }`}
            >
              <Flame className="w-3 h-3" />
              Kick
            </span>
            <span
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-all ${
                liveData?.isBeat
                  ? 'bg-cyan-400 text-black shadow-lg shadow-cyan-400/50 scale-105'
                  : 'bg-neutral-800 text-neutral-500'
              }`}
            >
              <Zap className="w-3 h-3" />
              Beat
            </span>
          </div>
        </div>

        {/* Master Volume Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-400">Master Level (RMS)</span>
            <span className="text-cyan-400">{Math.round((liveData?.volume ?? 0) * 100)}%</span>
          </div>
          <div className="h-2 rounded-full bg-neutral-950 overflow-hidden border border-neutral-800">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-75"
              style={{ width: `${Math.min(100, (liveData?.volume ?? 0) * 100)}%` }}
            />
          </div>
        </div>

        {/* 6-Band EQ Spectrum Bars */}
        <div className="space-y-2 pt-1">
          <div className="text-[11px] font-mono text-neutral-400">Frequency Bands:</div>
          <div className="grid grid-cols-6 gap-1.5 h-20 bg-neutral-950 p-2 rounded-lg border border-neutral-800 items-end">
            {bands.map((b, i) => (
              <div key={i} className="flex flex-col items-center h-full justify-end group">
                <div
                  className={`w-full rounded-t ${b.color} transition-all duration-75 shadow`}
                  style={{ height: `${Math.max(4, Math.min(100, b.val * 100))}%` }}
                />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-6 gap-1 text-[9px] font-mono text-center text-neutral-400">
            <span>SUB</span>
            <span>BASS</span>
            <span>L-MID</span>
            <span>MID</span>
            <span>H-MID</span>
            <span>TREB</span>
          </div>
        </div>

        {/* Manual Tap Beat Button */}
        <button
          onClick={onTriggerBeat}
          className="w-full py-2 px-3 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-200 flex items-center justify-center gap-2 border border-neutral-700 transition-colors cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5 text-cyan-400" />
          <span>Tap Beat / Pulse Manual (Spacebar)</span>
        </button>
      </div>

      {/* Audio Engine Parameters */}
      <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-cyan-400" />
          <span>DSP & Gain Parameters</span>
        </div>

        {/* Master Sensitivity */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Master Gain / Sensitivity</span>
            <span className="text-cyan-400">{(config.sensitivity ?? 1.2).toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.2"
            max="3.5"
            step="0.1"
            value={config.sensitivity ?? 1.2}
            onChange={(e) => onConfigChange({ sensitivity: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Smoothing */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Time Smoothing (Jitter filter)</span>
            <span className="text-cyan-400">{(config.smoothingTimeConstant ?? 0.82).toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.0"
            max="0.95"
            step="0.02"
            value={config.smoothingTimeConstant ?? 0.82}
            onChange={(e) => onConfigChange({ smoothingTimeConstant: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Bass Sensitivity */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Bass Band Multiplier</span>
            <span className="text-rose-400">{(config.bassSensitivity ?? 1.3).toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.2"
            max="3.0"
            step="0.1"
            value={config.bassSensitivity ?? 1.3}
            onChange={(e) => onConfigChange({ bassSensitivity: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Mid Sensitivity */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Mid Band Multiplier</span>
            <span className="text-emerald-400">{(config.midSensitivity ?? 1.0).toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.2"
            max="3.0"
            step="0.1"
            value={config.midSensitivity ?? 1.0}
            onChange={(e) => onConfigChange({ midSensitivity: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Treble Sensitivity */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Treble Band Multiplier</span>
            <span className="text-indigo-400">{(config.trebleSensitivity ?? 1.1).toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.2"
            max="3.0"
            step="0.1"
            value={config.trebleSensitivity ?? 1.1}
            onChange={(e) => onConfigChange({ trebleSensitivity: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* FFT Size selector */}
        <div className="space-y-1.5 pt-1">
          <label className="text-xs font-mono text-neutral-300">FFT Analysis Resolution</label>
          <div className="grid grid-cols-4 gap-1.5">
            {[512, 1024, 2048, 4096].map((size) => (
              <button
                key={size}
                onClick={() => onConfigChange({ fftSize: size })}
                className={`py-1.5 rounded text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  (config.fftSize ?? 2048) === size
                    ? 'bg-cyan-500 text-black shadow'
                    : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        {/* Beat Detection Sensitivity */}
        <div className="space-y-1.5 pt-2 border-t border-neutral-800">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-neutral-300">Beat Transient Sensitivity</span>
            <span className="text-cyan-400">{(config.beatSensitivity ?? 1.4).toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="3.0"
            step="0.1"
            value={config.beatSensitivity ?? 1.4}
            onChange={(e) => onConfigChange({ beatSensitivity: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-neutral-950 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};
