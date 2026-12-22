import { AudioEngineConfig, AudioInputSource, BackgroundConfig, FilePlaybackState, LogoConfig, Preset, VisualizerConfig } from '../types';

export type AudioSyncMessageType =
  | 'AUDIO_SYNC_PING'
  | 'AUDIO_SYNC_PONG'
  | 'AUDIO_RESUME_REQUEST'
  | 'AUDIO_STATE_SYNC'
  | 'AUDIO_METRICS_SYNC'
  | 'AUDIO_FILE_PLAYBACK_SYNC'
  | 'AUDIO_TRIGGER_BEAT'
  | 'AUDIO_SET_CONFIG'
  | 'AUDIO_COMMAND'
  | 'SYNC_REQUEST_STATE'
  | 'FULL_PRESET_SYNC'
  | 'PRESET_CHANGE'
  | 'BACKGROUND_CHANGE'
  | 'VISUALIZER_CONFIG_CHANGE'
  | 'LOGO_CONFIG_CHANGE';

export interface AudioSyncMessage {
  type: AudioSyncMessageType;
  timestamp: number;
  senderId: string;
  room?: string;
  payload?: any;
}

export interface SerializedAudioMetrics {
  volume: number;
  peak: number;
  bass: number;
  subBass: number;
  lowMid: number;
  mids: number;
  highMid: number;
  treble: number;
  beatIntensity: number;
  isBeat: boolean;
  kickDetected: boolean;
  energy: number;
  spectrum: number[]; // 0..255 byte array
  waveform?: number[]; // sampled waveform -1..1
  normalizedSpectrum?: number[];
  inputSource?: AudioInputSource;
}

export interface FullPresetSyncPayload {
  activePresetId?: string | null;
  preset?: Preset;
  visualizerConfig?: VisualizerConfig;
  background?: BackgroundConfig;
  logoConfig?: LogoConfig;
}

class AudioSyncBridge {
  private channel: BroadcastChannel | null = null;
  private channelName = 'spectrapulse_audio_sync_bus';
  private instanceId = 'win_' + Math.random().toString(36).substring(2, 9);
  private room = 'default';
  private listeners: Set<(message: AudioSyncMessage) => void> = new Set();
  private eventSource: EventSource | null = null;
  private isConnectedToSse = false;
  private lastServerPublish = 0;
  private pendingPublishPromise: Promise<any> | null = null;
  private isInitialized = false;

  constructor() {
    this.init();
  }

  private init() {
    if (typeof window === 'undefined') return;

    // Detect room from query params if present
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room') || params.get('session');
    if (roomParam) {
      this.room = roomParam;
    }

    // 1. BroadcastChannel (Same-browser fast bus)
    try {
      if ('BroadcastChannel' in window) {
        this.channel = new BroadcastChannel(`${this.channelName}_${this.room}`);
        this.channel.onmessage = (event: MessageEvent<AudioSyncMessage>) => {
          if (event.data && event.data.senderId !== this.instanceId) {
            this.dispatchMessage(event.data);
          }
        };
      }
    } catch (e) {
      console.warn('BroadcastChannel not available:', e);
    }

    // 2. localStorage StorageEvent fallback for cross-tab in same browser
    window.addEventListener('storage', (event) => {
      if (event.key === `__spectrapulse_sync_${this.room}` && event.newValue) {
        try {
          const msg = JSON.parse(event.newValue) as AudioSyncMessage;
          if (msg && msg.senderId !== this.instanceId) {
            this.dispatchMessage(msg);
          }
        } catch {}
      }
    });

    // 3. Window postMessage fallback
    window.addEventListener('message', (event) => {
      if (event.data && event.data.__spectrapulse_sync && event.data.senderId !== this.instanceId) {
        this.dispatchMessage(event.data);
      }
    });

    // 4. Connect to Server-Sent Events (SSE) for OBS Studio & external CEF browser instances
    this.connectSse();

    this.isInitialized = true;

    // Request initial state from host after 300ms
    setTimeout(() => {
      this.broadcast('SYNC_REQUEST_STATE', { clientTime: Date.now() });
    }, 300);
  }

  private connectSse() {
    if (typeof window === 'undefined' || !('EventSource' in window)) return;

    try {
      if (this.eventSource) {
        this.eventSource.close();
      }

      this.eventSource = new EventSource(`/api/sync/events?room=${encodeURIComponent(this.room)}`);

      this.eventSource.onopen = () => {
        this.isConnectedToSse = true;
      };

      this.eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data && data.senderId !== this.instanceId) {
            this.dispatchMessage(data);
          }
        } catch {}
      };

      this.eventSource.onerror = () => {
        this.isConnectedToSse = false;
        // Auto-reconnect managed natively by EventSource
      };
    } catch (err) {
      console.warn('Could not initialize SSE connection:', err);
    }
  }

  private dispatchMessage(message: AudioSyncMessage) {
    this.listeners.forEach((cb) => {
      try {
        cb(message);
      } catch (err) {
        console.error('Error in AudioSync listener:', err);
      }
    });
  }

  public subscribe(callback: (message: AudioSyncMessage) => void) {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  public broadcast(type: AudioSyncMessageType, payload?: any, immediateServerPublish = false) {
    const msg: AudioSyncMessage & { __spectrapulse_sync: boolean } = {
      type,
      timestamp: Date.now(),
      senderId: this.instanceId,
      room: this.room,
      payload,
      __spectrapulse_sync: true,
    };

    // 1. BroadcastChannel
    if (this.channel) {
      try {
        this.channel.postMessage(msg);
      } catch {}
    }

    // 2. localStorage Event for other tabs (skip high-frequency metrics to avoid quota)
    if (type !== 'AUDIO_METRICS_SYNC') {
      try {
        localStorage.setItem(`__spectrapulse_sync_${this.room}`, JSON.stringify(msg));
      } catch {}
    }

    // 3. Post to Opener / Children
    if (typeof window !== 'undefined' && window.opener && !window.opener.closed) {
      try {
        window.opener.postMessage(msg, '*');
      } catch {}
    }

    // 4. Server-Side Publish for OBS Studio / Cross-client relay
    const now = Date.now();
    const isMetrics = type === 'AUDIO_METRICS_SYNC';
    const throttleMs = isMetrics ? 33 : 0; // ~30fps for metrics over network, 0ms for UI state

    if (immediateServerPublish || now - this.lastServerPublish >= throttleMs) {
      this.lastServerPublish = now;
      this.publishToServer(msg);
    }
  }

  private async publishToServer(msg: AudioSyncMessage) {
    if (typeof window === 'undefined') return;
    try {
      await fetch(`/api/sync/publish?room=${encodeURIComponent(this.room)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(msg),
      });
    } catch {
      // Ignore network errors in local-only setups
    }
  }

  public getRoom(): string {
    return this.room;
  }

  public setRoom(roomName: string) {
    this.room = roomName;
    this.init();
  }

  public getInstanceId(): string {
    return this.instanceId;
  }

  public isServerConnected(): boolean {
    return this.isConnectedToSse;
  }
}

export const audioSyncBridge = new AudioSyncBridge();
