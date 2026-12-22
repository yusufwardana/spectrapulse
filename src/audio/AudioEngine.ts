import { AudioBands, AudioData, AudioEngineConfig, AudioInputSource, FilePlaybackState } from '../types';
import { BeatDetector } from './BeatDetector';
import { audioSyncBridge, AudioSyncMessage, SerializedAudioMetrics } from './AudioSyncBridge';

declare global {
  interface Window {
    __SPECTRAN_SHARED_AUDIO_CTX__?: AudioContext;
    __SPECTRAN_AUDIO_ENGINE__?: AudioEngine;
  }
}

export class AudioEngine {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private keepAliveGain: GainNode | null = null;
  private keepAliveOsc: OscillatorNode | null = null;
  private mediaStreamSource: MediaStreamAudioSourceNode | null = null;
  private currentStream: MediaStream | null = null;
  private beatDetector: BeatDetector;

  // Audio file player support
  private audioElement: HTMLAudioElement | null = null;
  private fileMediaElementSource: MediaElementAudioSourceNode | null = null;
  private fileGainNode: GainNode | null = null;
  private currentFileName: string | null = null;
  private fileObjectUrl: string | null = null;
  private filePlaybackListeners: Array<(state: FilePlaybackState) => void> = [];

  // Synthesizer demo generator
  private demoInterval: number | null = null;
  private demoGainNode: GainNode | null = null;

  // Cached buffers to avoid GC allocations in the render loop
  private timeDomainData: Float32Array = new Float32Array(1024);
  private frequencyData: Uint8Array = new Uint8Array(512);
  private normalizedSpectrum: Float32Array = new Float32Array(512);

  private inputSource: AudioInputSource = 'none';
  private config: AudioEngineConfig = {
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

  private onStateChangeCallbacks: Array<(source: AudioInputSource, error?: string) => void> = [];
  private lastMetricsBroadcastTime = 0;
  private remoteAudioMetrics: SerializedAudioMetrics | null = null;
  private lastRemoteMetricsTime = 0;
  private remoteSource: AudioInputSource = 'none';

  constructor() {
    this.beatDetector = new BeatDetector();

    // Check if another window (opener) already has a shared audio context
    if (typeof window !== 'undefined') {
      try {
        if (window.__SPECTRAN_SHARED_AUDIO_CTX__) {
          this.audioCtx = window.__SPECTRAN_SHARED_AUDIO_CTX__;
        } else if (window.opener && window.opener.__SPECTRAN_SHARED_AUDIO_CTX__) {
          this.audioCtx = window.opener.__SPECTRAN_SHARED_AUDIO_CTX__;
        }
      } catch {}

      window.__SPECTRAN_AUDIO_ENGINE__ = this;

      // Listen for window activation / user gesture to resume audio context
      this.attachUserGestureAutoResume(window);

      // Listen for cross-window sync messages
      audioSyncBridge.subscribe(this.handleSyncMessage.bind(this));
    }
  }

  /**
   * Attaches window-level gesture listeners to auto-resume the AudioContext seamlessly
   */
  public attachUserGestureAutoResume(targetWindow: Window) {
    if (!targetWindow) return;

    const resumeFn = () => {
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.resumeAudioContext();
      }
    };

    ['click', 'keydown', 'touchstart', 'focus', 'pointerdown'].forEach((evt) => {
      try {
        targetWindow.addEventListener(evt, resumeFn, { passive: true });
      } catch {}
    });

    try {
      targetWindow.document.addEventListener('visibilitychange', () => {
        if (targetWindow.document.visibilityState === 'visible' || this.inputSource !== 'none') {
          resumeFn();
        }
      });
    } catch {}
  }

  private handleSyncMessage(msg: AudioSyncMessage) {
    switch (msg.type) {
      case 'AUDIO_METRICS_SYNC':
        if (msg.payload) {
          this.remoteAudioMetrics = msg.payload;
          this.lastRemoteMetricsTime = Date.now();
          if (msg.payload.inputSource) {
            this.remoteSource = msg.payload.inputSource;
          }
        }
        break;
      case 'AUDIO_STATE_SYNC':
        if (msg.payload?.source) {
          this.remoteSource = msg.payload.source;
        }
        break;
      case 'AUDIO_RESUME_REQUEST':
        this.resumeAudioContext();
        break;
      case 'AUDIO_TRIGGER_BEAT':
        this.triggerManualBeat();
        break;
      case 'AUDIO_SET_CONFIG':
        if (msg.payload) this.setConfig(msg.payload, false);
        break;
      case 'AUDIO_COMMAND':
        if (msg.payload?.action === 'toggleFilePlay') this.toggleFilePlay();
        if (msg.payload?.action === 'seekFile') this.seekFile(msg.payload.seconds);
        if (msg.payload?.action === 'setFileVolume') this.setFileVolume(msg.payload.volume);
        break;
    }
  }

  public subscribeStateChange(cb: (source: AudioInputSource, error?: string) => void) {
    this.onStateChangeCallbacks.push(cb);
    return () => {
      this.onStateChangeCallbacks = this.onStateChangeCallbacks.filter((c) => c !== cb);
    };
  }

  public subscribeFilePlayback(cb: (state: FilePlaybackState) => void) {
    this.filePlaybackListeners.push(cb);
    cb(this.getFilePlaybackState());
    return () => {
      this.filePlaybackListeners = this.filePlaybackListeners.filter((c) => c !== cb);
    };
  }

  private notifyFilePlayback() {
    const state = this.getFilePlaybackState();
    for (const cb of this.filePlaybackListeners) {
      cb(state);
    }
    audioSyncBridge.broadcast('AUDIO_FILE_PLAYBACK_SYNC', state);
  }

  private notifyStateChange(source: AudioInputSource, error?: string) {
    this.inputSource = source;
    for (const cb of this.onStateChangeCallbacks) {
      cb(source, error);
    }
    audioSyncBridge.broadcast('AUDIO_STATE_SYNC', { source, error });
  }

  public getInputSource(): AudioInputSource {
    return this.inputSource;
  }

  public getConfig(): AudioEngineConfig {
    return { ...this.config };
  }

  public setConfig(partial: Partial<AudioEngineConfig>, broadcast = true) {
    this.config = { ...this.config, ...partial };
    if (this.analyser) {
      if (partial.fftSize && this.analyser.fftSize !== partial.fftSize) {
        this.analyser.fftSize = partial.fftSize;
        const binCount = this.analyser.frequencyBinCount;
        this.timeDomainData = new Float32Array(partial.fftSize);
        this.frequencyData = new Uint8Array(binCount);
        this.normalizedSpectrum = new Float32Array(binCount);
      }
      if (partial.smoothingTimeConstant !== undefined) {
        this.analyser.smoothingTimeConstant = Math.max(0, Math.min(0.99, partial.smoothingTimeConstant));
      }
    }
    if (broadcast) {
      audioSyncBridge.broadcast('AUDIO_SET_CONFIG', partial);
    }
  }

  public updateConfig(partial: Partial<AudioEngineConfig>) {
    this.setConfig(partial);
  }

  public async startDesktopCapture(): Promise<boolean> {
    return this.captureDesktopAudio();
  }

  public startDemoBeat(): boolean {
    return this.startDemoTrack();
  }

  public getAudioContext(): AudioContext | null {
    return this.audioCtx;
  }

  public getAnalyserNode(): AnalyserNode | null {
    return this.analyser;
  }

  public isContextActive(): boolean {
    return Boolean(this.audioCtx && this.audioCtx.state === 'running');
  }

  public async resumeAudioContext(): Promise<boolean> {
    if (!this.audioCtx) return false;
    if (this.audioCtx.state === 'suspended') {
      try {
        await this.audioCtx.resume();
        return true;
      } catch (e) {
        console.warn('AudioContext resume failed:', e);
        return false;
      }
    }
    return true;
  }

  /**
   * Initializes a silent keep-alive node graph that prevents the browser Web Audio thread
   * from sleeping or pausing when the hosting window tab is backgrounded.
   */
  private setupKeepAliveNode(ctx: AudioContext) {
    if (this.keepAliveOsc) return;

    try {
      // Create an ultra-low frequency oscillator with 0 gain connected to destination
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 1; // 1 Hz inaudible clock
      gain.gain.value = 0.000001; // inaudible
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.keepAliveOsc = osc;
      this.keepAliveGain = gain;
    } catch (e) {
      // Fallback
    }
  }

  private async ensureContextRunning(): Promise<AudioContext> {
    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtxClass();

      // Register globally for shared access across popouts
      if (typeof window !== 'undefined') {
        window.__SPECTRAN_SHARED_AUDIO_CTX__ = this.audioCtx;
      }

      // Auto-reconnect listener on statechange
      this.audioCtx.onstatechange = () => {
        if (this.audioCtx?.state === 'suspended' && this.inputSource !== 'none') {
          this.audioCtx.resume().catch(() => {});
        }
      };
    }

    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume().catch(() => {});
    }

    if (!this.analyser) {
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = this.config.fftSize;
      this.analyser.smoothingTimeConstant = this.config.smoothingTimeConstant;

      const binCount = this.analyser.frequencyBinCount;
      this.timeDomainData = new Float32Array(this.config.fftSize);
      this.frequencyData = new Uint8Array(binCount);
      this.normalizedSpectrum = new Float32Array(binCount);
    }

    if (!this.gainNode) {
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.value = 1.0;
    }

    this.setupKeepAliveNode(this.audioCtx);

    return this.audioCtx;
  }

  private getOrCreateContext(): AudioContext {
    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtxClass();

      if (typeof window !== 'undefined') {
        window.__SPECTRAN_SHARED_AUDIO_CTX__ = this.audioCtx;
      }

      this.audioCtx.onstatechange = () => {
        if (this.audioCtx?.state === 'suspended' && this.inputSource !== 'none') {
          this.audioCtx.resume().catch(() => {});
        }
      };
    }

    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }

    if (!this.analyser) {
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = this.config.fftSize;
      this.analyser.smoothingTimeConstant = this.config.smoothingTimeConstant;

      const binCount = this.analyser.frequencyBinCount;
      this.timeDomainData = new Float32Array(this.config.fftSize);
      this.frequencyData = new Uint8Array(binCount);
      this.normalizedSpectrum = new Float32Array(binCount);
    }

    if (!this.gainNode) {
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.value = 1.0;
    }

    this.setupKeepAliveNode(this.audioCtx);

    return this.audioCtx;
  }

  /**
   * Captures desktop/system/tab audio using getDisplayMedia
   */
  public async captureDesktopAudio(): Promise<boolean> {
    this.stopCurrentInput();

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        throw new Error(
          'Desktop audio capture is not supported in this browser. Please use Chrome/Edge on desktop, or select Microphone / File Upload.'
        );
      }

      const ctx = await this.ensureContextRunning();

      // Display media constraints tailored for high-quality audio streaming
      const displayMediaOptions: any = {
        video: {
          displaySurface: 'browser',
        },
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 2,
        },
        systemAudio: 'include',
        selfBrowserSurface: 'exclude',
        surfaceSwitching: 'include',
      };

      const stream = await navigator.mediaDevices.getDisplayMedia(displayMediaOptions);

      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        // User shared a window/screen without checking "Share audio" or tab audio
        stream.getTracks().forEach((t) => t.stop());
        const errorMsg =
          'Audio tidak terdeteksi! Saat popup muncul, pilih "Tab Chrome" (YouTube/Spotify) atau "Entire Screen" lalu WAJIB centang kotak "Share tab audio" / "Share audio" di pojok kiri bawah. (Di MacOS, wajib pilih Tab Chrome).';
        this.notifyStateChange('none', errorMsg);
        return false;
      }

      this.currentStream = stream;

      // Resume context if needed
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }

      // Listen for stream ending (e.g. user clicks "Stop sharing" in browser banner)
      stream.getVideoTracks().forEach((track) => {
        track.onended = () => {
          this.stop();
        };
      });
      audioTracks[0].onended = () => {
        this.stop();
      };

      this.mediaStreamSource = ctx.createMediaStreamSource(stream);
      this.mediaStreamSource.connect(this.analyser!);

      this.notifyStateChange('desktop');
      return true;
    } catch (err: unknown) {
      const error = err as Error;
      if (error.name === 'NotAllowedError') {
        this.notifyStateChange('none', 'Izin capture audio dibatalkan atau ditutup.');
      } else {
        this.notifyStateChange('none', error.message || 'Gagal menangkap audio desktop.');
      }
      return false;
    }
  }

  /**
   * Fallback: Captures external audio input or microphone
   */
  public async startMicrophone(): Promise<boolean> {
    this.stopCurrentInput();

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone capture is not supported in this browser environment.');
      }

      const ctx = await this.ensureContextRunning();

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      this.currentStream = stream;

      stream.getAudioTracks()[0].onended = () => {
        this.stop();
      };

      this.mediaStreamSource = ctx.createMediaStreamSource(stream);
      this.mediaStreamSource.connect(this.analyser!);

      this.notifyStateChange('microphone');
      return true;
    } catch (err: unknown) {
      const error = err as Error;
      this.notifyStateChange('none', error.message || 'Failed to access microphone.');
      return false;
    }
  }

  /**
   * Loads and plays a local audio file (MP3, WAV, FLAC, OGG, AAC)
   */
  public async loadAudioFile(file: File | Blob, customName?: string): Promise<boolean> {
    this.stopCurrentInput();

    try {
      const ctx = await this.ensureContextRunning();
      const name = customName || (file instanceof File ? file.name : 'Custom Audio Track');
      this.currentFileName = name;

      if (this.fileObjectUrl) {
        URL.revokeObjectURL(this.fileObjectUrl);
      }
      this.fileObjectUrl = URL.createObjectURL(file);

      const audio = new Audio();
      audio.src = this.fileObjectUrl;
      audio.crossOrigin = 'anonymous';
      audio.loop = true;

      this.fileGainNode = ctx.createGain();
      this.fileGainNode.gain.value = 1.0;

      this.fileMediaElementSource = ctx.createMediaElementSource(audio);
      // Route to Analyser for Visualizer
      this.fileMediaElementSource.connect(this.analyser!);
      // Route to Output Speaker so user hears their music!
      this.fileMediaElementSource.connect(this.fileGainNode);
      this.fileGainNode.connect(ctx.destination);

      this.audioElement = audio;

      audio.addEventListener('timeupdate', () => this.notifyFilePlayback());
      audio.addEventListener('play', () => this.notifyFilePlayback());
      audio.addEventListener('pause', () => this.notifyFilePlayback());
      audio.addEventListener('ended', () => this.notifyFilePlayback());
      audio.addEventListener('loadedmetadata', () => this.notifyFilePlayback());

      await audio.play();
      this.notifyStateChange('file');
      this.notifyFilePlayback();
      return true;
    } catch (err: unknown) {
      const error = err as Error;
      this.notifyStateChange('none', error.message || 'Failed to play audio file.');
      return false;
    }
  }

  public toggleFilePlay() {
    if (!this.audioElement) return;
    if (this.audioElement.paused) {
      if (this.audioCtx?.state === 'suspended') {
        this.audioCtx.resume();
      }
      this.audioElement.play().catch(() => {});
    } else {
      this.audioElement.pause();
    }
    this.notifyFilePlayback();
  }

  public seekFile(seconds: number) {
    if (!this.audioElement) return;
    this.audioElement.currentTime = Math.max(0, Math.min(this.audioElement.duration || 0, seconds));
    this.notifyFilePlayback();
  }

  public setFileVolume(volume: number) {
    if (this.fileGainNode) {
      this.fileGainNode.gain.value = Math.max(0, Math.min(1.5, volume));
    }
    this.notifyFilePlayback();
  }

  public toggleFileLoop() {
    if (!this.audioElement) return;
    this.audioElement.loop = !this.audioElement.loop;
    this.notifyFilePlayback();
  }

  public getFilePlaybackState(): FilePlaybackState {
    return {
      fileName: this.currentFileName,
      duration: this.audioElement?.duration || 0,
      currentTime: this.audioElement?.currentTime || 0,
      isPlaying: Boolean(this.audioElement && !this.audioElement.paused),
      isLoop: Boolean(this.audioElement?.loop),
      volume: this.fileGainNode?.gain.value ?? 1.0,
    };
  }

  /**
   * Fallback: Built-in Live Synth Beat Generator (synthesizes kick, bass, and chords with Web Audio API)
   */
  public startDemoTrack(): boolean {
    this.stopCurrentInput();

    try {
      const ctx = this.getOrCreateContext();
      this.demoGainNode = ctx.createGain();
      this.demoGainNode.gain.value = 0.5;
      this.demoGainNode.connect(this.analyser!);
      // Connect to destination so user can hear the demo track!
      this.demoGainNode.connect(ctx.destination);

      let step = 0;
      const bpm = 126;
      const stepDuration = 60 / bpm / 4; // 16th notes in seconds

      const chords = [
        [130.81, 164.81, 196.0], // C3 minor
        [116.54, 146.83, 174.61], // Bb2
        [103.83, 130.81, 155.56], // Ab2
        [116.54, 146.83, 174.61], // Bb2
      ];

      const playStep = () => {
        if (!this.audioCtx || this.inputSource !== 'demo') return;
        const now = this.audioCtx.currentTime;

        // Kick on every quarter note (step 0, 4, 8, 12)
        if (step % 4 === 0) {
          const osc = this.audioCtx.createOscillator();
          const gain = this.audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(140, now);
          osc.frequency.exponentialRampToValueAtTime(36, now + 0.12);
          gain.gain.setValueAtTime(1.0, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

          osc.connect(gain);
          gain.connect(this.demoGainNode!);
          osc.start(now);
          osc.stop(now + 0.36);
        }

        // Bass synth on 16th groove
        if (step % 2 === 0 && step % 4 !== 0) {
          const bassOsc = this.audioCtx.createOscillator();
          const bassGain = this.audioCtx.createGain();
          bassOsc.type = 'sawtooth';
          const rootFreq = chords[Math.floor(step / 16)][0] * 0.5;
          bassOsc.frequency.setValueAtTime(rootFreq, now);

          const bassFilter = this.audioCtx.createBiquadFilter();
          bassFilter.type = 'lowpass';
          bassFilter.frequency.setValueAtTime(450, now);
          bassFilter.frequency.exponentialRampToValueAtTime(80, now + 0.2);

          bassGain.gain.setValueAtTime(0.35, now);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

          bassOsc.connect(bassFilter);
          bassFilter.connect(bassGain);
          bassGain.connect(this.demoGainNode!);
          bassOsc.start(now);
          bassOsc.stop(now + 0.25);
        }

        // Chord Pad
        if (step % 16 === 0) {
          const currentChord = chords[Math.floor(step / 16)];
          for (const freq of currentChord) {
            const chordOsc = this.audioCtx.createOscillator();
            const chordGain = this.audioCtx.createGain();
            chordOsc.type = 'triangle';
            chordOsc.frequency.setValueAtTime(freq * 2, now);

            chordGain.gain.setValueAtTime(0.08, now);
            chordGain.gain.linearRampToValueAtTime(0.12, now + 0.4);
            chordGain.gain.exponentialRampToValueAtTime(0.001, now + stepDuration * 15.5);

            chordOsc.connect(chordGain);
            chordGain.connect(this.demoGainNode!);
            chordOsc.start(now);
            chordOsc.stop(now + stepDuration * 16);
          }
        }

        // Arpeggiated Lead Pluck
        if (step % 2 === 0) {
          const leadOsc = this.audioCtx.createOscillator();
          const leadGain = this.audioCtx.createGain();
          leadOsc.type = 'sine';
          const chord = chords[Math.floor(step / 16)];
          const note = chord[(step / 2) % chord.length] * 4;
          leadOsc.frequency.setValueAtTime(note, now);

          leadGain.gain.setValueAtTime(0.15, now);
          leadGain.gain.exponentialRampToValueAtTime(0.001, now + stepDuration * 2);

          leadOsc.connect(leadGain);
          leadGain.connect(this.demoGainNode!);
          leadOsc.start(now);
          leadOsc.stop(now + stepDuration * 2.1);
        }

        // Hi-Hat on 8ths & offbeats
        if (step % 2 === 1) {
          const bufferSize = this.audioCtx.sampleRate * 0.05;
          const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
          const output = buffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
          }
          const noise = this.audioCtx.createBufferSource();
          noise.buffer = buffer;

          const filter = this.audioCtx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.value = 7500;

          const hatGain = this.audioCtx.createGain();
          hatGain.gain.setValueAtTime(0.18, now);
          hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

          noise.connect(filter);
          filter.connect(hatGain);
          hatGain.connect(this.demoGainNode!);
          noise.start(now);
          noise.stop(now + 0.05);
        }

        step = (step + 1) % 64;
      };

      this.demoInterval = window.setInterval(playStep, stepDuration * 1000);
      this.notifyStateChange('demo');
      return true;
    } catch (err) {
      this.notifyStateChange('none', 'Failed to initialize demo synthesizer.');
      return false;
    }
  }

  private stopCurrentInput() {
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.src = '';
      this.audioElement = null;
    }
    if (this.fileObjectUrl) {
      URL.revokeObjectURL(this.fileObjectUrl);
      this.fileObjectUrl = null;
    }
    if (this.fileMediaElementSource) {
      try {
        this.fileMediaElementSource.disconnect();
      } catch {}
      this.fileMediaElementSource = null;
    }
    if (this.fileGainNode) {
      try {
        this.fileGainNode.disconnect();
      } catch {}
      this.fileGainNode = null;
    }
    this.currentFileName = null;
    this.notifyFilePlayback();

    if (this.demoInterval !== null) {
      clearInterval(this.demoInterval);
      this.demoInterval = null;
    }
    if (this.demoGainNode) {
      try {
        this.demoGainNode.disconnect();
      } catch {
        // ignore
      }
      this.demoGainNode = null;
    }
    if (this.mediaStreamSource) {
      try {
        this.mediaStreamSource.disconnect();
      } catch {
        // ignore
      }
      this.mediaStreamSource = null;
    }
    if (this.currentStream) {
      this.currentStream.getTracks().forEach((track) => track.stop());
      this.currentStream = null;
    }
    this.beatDetector.reset();
  }

  public stop() {
    this.stopCurrentInput();
    this.notifyStateChange('none');
  }

  public triggerManualBeat() {
    this.beatDetector.triggerManualBeat();
  }

  public isSyncedReceiving(): boolean {
    return this.inputSource === 'none' && Boolean(this.remoteAudioMetrics && Date.now() - this.lastRemoteMetricsTime < 2200);
  }

  public getRemoteSourceName(): AudioInputSource {
    return this.remoteSource;
  }

  /**
   * Fast, allocation-free extraction of audio metrics for the visualizer render loop
   */
  public getAudioData(): AudioData {
    const now = Date.now();

    // CASE 1: This window is an active audio source
    if (this.analyser && this.inputSource !== 'none') {
      // Populate typed array buffers
      this.analyser.getFloatTimeDomainData(this.timeDomainData);
      this.analyser.getByteFrequencyData(this.frequencyData);

      const binCount = this.analyser.frequencyBinCount;
      const sampleRate = this.audioCtx?.sampleRate || 48000;
      const nyquist = sampleRate / 2;
      const hzPerBin = nyquist / binCount;

      // 1. Calculate RMS Volume & Peak
      let sumSquares = 0;
      let peak = 0;
      for (let i = 0; i < this.timeDomainData.length; i++) {
        const sample = this.timeDomainData[i];
        const abs = Math.abs(sample);
        if (abs > peak) peak = abs;
        sumSquares += sample * sample;
      }
      const rms = Math.sqrt(sumSquares / this.timeDomainData.length);
      const volume = Math.min(1.0, rms * this.config.sensitivity * 2.2);

      // 2. Frequency Band Extraction
      const getBandEnergy = (startHz: number, endHz: number, sensitivity = 1.0): number => {
        const startBin = Math.max(0, Math.floor(startHz / hzPerBin));
        const endBin = Math.min(binCount - 1, Math.ceil(endHz / hzPerBin));
        if (startBin >= endBin) return (this.frequencyData[startBin] || 0) / 255;

        let sum = 0;
        for (let i = startBin; i <= endBin; i++) {
          sum += this.frequencyData[i];
        }
        const avg = sum / (endBin - startBin + 1) / 255;
        return Math.min(1.0, avg * sensitivity * this.config.sensitivity);
      };

      // Calculate normalized spectrum array
      for (let i = 0; i < binCount; i++) {
        this.normalizedSpectrum[i] = Math.min(1.0, (this.frequencyData[i] / 255) * this.config.sensitivity);
      }

      const subBass = getBandEnergy(20, 60, this.config.bassSensitivity * 1.25);
      const bass = getBandEnergy(60, 250, this.config.bassSensitivity);
      const lowMid = getBandEnergy(250, 500, this.config.midSensitivity);
      const mids = getBandEnergy(500, 2000, this.config.midSensitivity);
      const highMid = getBandEnergy(2000, 6000, this.config.trebleSensitivity);
      const treble = getBandEnergy(6000, 16000, this.config.trebleSensitivity * 1.15);

      // 3. Beat & Kick Detection
      const beatResult = this.beatDetector.update(
        subBass,
        bass,
        this.config.beatSensitivity,
        this.config.beatDecay,
        this.config.beatThreshold
      );

      // 4. Broadcast live audio metrics to OBS / Secondary tabs (throttled ~35fps)
      if (now - this.lastMetricsBroadcastTime >= 28) {
        this.lastMetricsBroadcastTime = now;

        // Downsample spectrum to 64 bins for lightweight zero-lag transport
        const compactSpectrum: number[] = new Array(64);
        const step = Math.max(1, Math.floor(binCount / 64));
        for (let i = 0; i < 64; i++) {
          compactSpectrum[i] = this.frequencyData[Math.min(binCount - 1, i * step)];
        }

        // Downsample waveform to 32 points
        const compactWaveform: number[] = new Array(32);
        const waveStep = Math.max(1, Math.floor(this.timeDomainData.length / 32));
        for (let i = 0; i < 32; i++) {
          compactWaveform[i] = Math.round(this.timeDomainData[Math.min(this.timeDomainData.length - 1, i * waveStep)] * 100) / 100;
        }

        const metricsPayload: SerializedAudioMetrics = {
          volume,
          peak: Math.min(1.0, peak * this.config.sensitivity),
          bass,
          subBass,
          lowMid,
          mids,
          highMid,
          treble,
          beatIntensity: beatResult.beatIntensity,
          isBeat: beatResult.isBeat,
          kickDetected: beatResult.kickDetected,
          energy: beatResult.energy,
          spectrum: compactSpectrum,
          waveform: compactWaveform,
          inputSource: this.inputSource,
        };

        audioSyncBridge.broadcast('AUDIO_METRICS_SYNC', metricsPayload);
      }

      return {
        volume,
        peak: Math.min(1.0, peak * this.config.sensitivity),
        bass,
        subBass,
        lowMid,
        mids,
        highMid,
        treble,
        waveform: this.timeDomainData,
        spectrum: this.frequencyData,
        normalizedSpectrum: this.normalizedSpectrum,
        beatIntensity: beatResult.beatIntensity,
        isBeat: beatResult.isBeat,
        kickDetected: beatResult.kickDetected,
        energy: beatResult.energy,
      };
    }

    // CASE 2: Remote/OBS Synced Mode (receiving live audio stream from master tab)
    if (this.remoteAudioMetrics && now - this.lastRemoteMetricsTime < 2200) {
      const rem = this.remoteAudioMetrics;
      const binCount = this.frequencyData.length;

      // Reconstruct smooth 512-bin frequency array from compact spectrum
      if (rem.spectrum && rem.spectrum.length > 0) {
        const specLen = rem.spectrum.length;
        for (let i = 0; i < binCount; i++) {
          const ratio = (i / binCount) * (specLen - 1);
          const idx = Math.floor(ratio);
          const fract = ratio - idx;
          const v1 = rem.spectrum[idx] || 0;
          const v2 = rem.spectrum[Math.min(specLen - 1, idx + 1)] || 0;
          const val = v1 + (v2 - v1) * fract;
          this.frequencyData[i] = Math.round(val);
          this.normalizedSpectrum[i] = Math.min(1.0, (val / 255) * this.config.sensitivity);
        }
      }

      // Reconstruct waveform
      if (rem.waveform && rem.waveform.length > 0) {
        const waveLen = rem.waveform.length;
        const totalWave = this.timeDomainData.length;
        for (let i = 0; i < totalWave; i++) {
          const ratio = (i / totalWave) * (waveLen - 1);
          const idx = Math.floor(ratio);
          const fract = ratio - idx;
          const w1 = rem.waveform[idx] || 0;
          const w2 = rem.waveform[Math.min(waveLen - 1, idx + 1)] || 0;
          this.timeDomainData[i] = w1 + (w2 - w1) * fract;
        }
      }

      return {
        volume: rem.volume,
        peak: rem.peak,
        bass: rem.bass,
        subBass: rem.subBass,
        lowMid: rem.lowMid,
        mids: rem.mids,
        highMid: rem.highMid,
        treble: rem.treble,
        waveform: this.timeDomainData,
        spectrum: this.frequencyData,
        normalizedSpectrum: this.normalizedSpectrum,
        beatIntensity: rem.beatIntensity,
        isBeat: rem.isBeat,
        kickDetected: rem.kickDetected,
        energy: rem.energy,
      };
    }

    // CASE 3: Idle / No audio input
    // Zero out buffers smoothly
    this.frequencyData.fill(0);
    this.normalizedSpectrum.fill(0);
    this.timeDomainData.fill(0);

    return {
      volume: 0,
      peak: 0,
      bass: 0,
      subBass: 0,
      lowMid: 0,
      mids: 0,
      highMid: 0,
      treble: 0,
      waveform: this.timeDomainData,
      spectrum: this.frequencyData,
      normalizedSpectrum: this.normalizedSpectrum,
      beatIntensity: 0,
      isBeat: false,
      kickDetected: false,
      energy: 0,
    };
  }
}

// Global Singleton for the application
export const audioEngine = new AudioEngine();
