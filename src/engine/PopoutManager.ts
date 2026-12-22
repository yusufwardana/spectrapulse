import { visualizerEngine } from './VisualizerEngine';
import { audioEngine } from '../audio/AudioEngine';
import { audioSyncBridge } from '../audio/AudioSyncBridge';

export interface PopoutState {
  isPopoutOpen: boolean;
  isPiPActive: boolean;
  aspectRatio: 'fill' | '16:9' | '4:3' | '1:1' | '21:9' | '9:16';
}

class PopoutManager {
  private popoutWindow: Window | null = null;
  private popoutCanvas: HTMLCanvasElement | null = null;
  private popoutAnimFrameId: number | null = null;
  private hiddenVideo: HTMLVideoElement | null = null;
  private state: PopoutState = {
    isPopoutOpen: false,
    isPiPActive: false,
    aspectRatio: 'fill',
  };
  private listeners: Set<(state: PopoutState) => void> = new Set();
  private onPresetChangeCallback?: (presetIndex: number) => void;
  private onTriggerBeatCallback?: () => void;

  constructor() {
    // Listen for picture in picture changes
    if (typeof document !== 'undefined') {
      document.addEventListener('leavepictureinpicture', () => {
        this.state.isPiPActive = false;
        this.notify();
      });
    }

    // Listen for sync bridge events
    audioSyncBridge.subscribe((msg) => {
      if (msg.type === 'AUDIO_TRIGGER_BEAT') {
        visualizerEngine.triggerBeat();
      }
    });
  }

  public setCallbacks(opts: {
    onPresetChange?: (presetIndex: number) => void;
    onTriggerBeat?: () => void;
  }) {
    if (opts.onPresetChange) this.onPresetChangeCallback = opts.onPresetChange;
    if (opts.onTriggerBeat) this.onTriggerBeatCallback = opts.onTriggerBeat;
  }

  public subscribe(cb: (state: PopoutState) => void) {
    this.listeners.add(cb);
    cb(this.getState());
    return () => {
      this.listeners.delete(cb);
    };
  }

  public getState(): PopoutState {
    return { ...this.state };
  }

  private notify() {
    const currentState = this.getState();
    this.listeners.forEach((cb) => {
      try {
        cb(currentState);
      } catch (e) {
        console.error('Error notifying popout listener:', e);
      }
    });
  }

  /**
   * Opens or focuses a dedicated Popout Window for secondary monitor / projector / OBS capture.
   */
  public openPopoutWindow(): Window | null {
    if (this.popoutWindow && !this.popoutWindow.closed) {
      this.popoutWindow.focus();
      return this.popoutWindow;
    }

    // Try to open a popup window
    const width = 1280;
    const height = 720;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;

    try {
      this.popoutWindow = window.open(
        '',
        'SpectraPulseProjector',
        `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,location=no,status=no,resizable=yes`
      );
    } catch (e) {
      console.warn('Failed to open window popup:', e);
      this.popoutWindow = null;
    }

    if (!this.popoutWindow) {
      alert(
        'Pop-up window diblokir oleh browser. Izinkan pop-up (Allow pop-ups) untuk membuka layar proyektor / monitor kedua.'
      );
      return null;
    }

    // Setup the popout HTML structure
    const doc = this.popoutWindow.document;
    doc.title = 'SpectraPulse VJ - Popout Display (Stage Output)';

    doc.head.innerHTML = `
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>SpectraPulse VJ - Popout Display</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body, html {
          width: 100%;
          height: 100%;
          background-color: #000000;
          overflow: hidden;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          user-select: none;
        }
        #container {
          position: relative;
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #000000;
        }
        canvas {
          display: block;
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
          background: #000000;
          box-shadow: 0 0 40px rgba(0,0,0,0.8);
        }
        .canvas-fill {
          width: 100vw !important;
          height: 100vh !important;
          object-fit: fill !important;
        }
        /* Floating Auto-Hide HUD */
        #hud {
          position: absolute;
          bottom: 20px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(15, 15, 20, 0.85);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 9999px;
          padding: 6px 16px;
          display: flex;
          align-items: center;
          gap: 12px;
          color: #ffffff;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
          opacity: 1;
          transition: opacity 0.4s ease;
          z-index: 100;
        }
        #hud.idle {
          opacity: 0;
          pointer-events: none;
        }
        .hud-btn {
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.15);
          color: #e2e8f0;
          padding: 6px 12px;
          border-radius: 9999px;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: all 0.2s ease;
        }
        .hud-btn:hover {
          background: rgba(6, 182, 212, 0.25);
          border-color: #06b6d4;
          color: #ffffff;
        }
        .badge {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          font-weight: 700;
          color: #06b6d4;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #06b6d4;
          box-shadow: 0 0 10px #06b6d4;
          animation: pulse 1.5s infinite;
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.3); opacity: 0.6; }
        }
      </style>
    `;

    doc.body.innerHTML = `
      <div id="container">
        <canvas id="spectrapulse-popout-canvas"></canvas>
        <div id="hud">
          <div class="badge">
            <span class="dot"></span>
            <span>STAGE OUT</span>
          </div>
          <button id="btn-fullscreen" class="hud-btn">
            <span>⛶ Fullscreen [F]</span>
          </button>
          <button id="btn-aspect" class="hud-btn">
            <span id="aspect-label">Aspect: Fill</span>
          </button>
          <button id="btn-close" class="hud-btn" style="color: #f87171;">
            <span>✕ Close</span>
          </button>
        </div>
      </div>
    `;

    const canvas = doc.getElementById('spectrapulse-popout-canvas') as HTMLCanvasElement;
    const hud = doc.getElementById('hud');
    const btnFullscreen = doc.getElementById('btn-fullscreen');
    const btnAspect = doc.getElementById('btn-aspect');
    const aspectLabel = doc.getElementById('aspect-label');
    const btnClose = doc.getElementById('btn-close');

    this.popoutCanvas = canvas;

    // Resize handler for popout window
    const updateCanvasSize = () => {
      if (!canvas || !this.popoutWindow) return;
      const w = this.popoutWindow.innerWidth || 1280;
      const h = this.popoutWindow.innerHeight || 720;
      canvas.width = w * (window.devicePixelRatio || 1);
      canvas.height = h * (window.devicePixelRatio || 1);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    updateCanvasSize();
    this.popoutWindow.addEventListener('resize', updateCanvasSize);

    // Share instances across windows
    const sharedCtx = audioEngine.getAudioContext();
    if (sharedCtx) {
      (this.popoutWindow as unknown as { __SPECTRAN_SHARED_AUDIO_CTX__?: AudioContext }).__SPECTRAN_SHARED_AUDIO_CTX__ =
        sharedCtx;
    }
    (this.popoutWindow as unknown as { __SPECTRAN_AUDIO_ENGINE__?: typeof audioEngine }).__SPECTRAN_AUDIO_ENGINE__ =
      audioEngine;
    (this.popoutWindow as unknown as { __SPECTRAN_VISUALIZER_ENGINE__?: typeof visualizerEngine }).__SPECTRAN_VISUALIZER_ENGINE__ =
      visualizerEngine;

    // Attach user gesture listeners so any interaction in popout resumes audio context
    audioEngine.attachUserGestureAutoResume(this.popoutWindow);

    // Auto-hide HUD logic
    let hudTimeout: number | null = null;
    const showHUD = () => {
      if (!hud) return;
      hud.classList.remove('idle');
      if (hudTimeout) clearTimeout(hudTimeout);
      hudTimeout = window.setTimeout(() => {
        hud.classList.add('idle');
      }, 2500);
    };

    this.popoutWindow.addEventListener('mousemove', showHUD);
    this.popoutWindow.addEventListener('pointerdown', () => {
      audioEngine.resumeAudioContext();
      audioSyncBridge.broadcast('AUDIO_RESUME_REQUEST');
    });
    showHUD();

    // Start dedicated popout window render loop
    const popoutCtx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    let lastPopoutTime = performance.now();

    const renderPopoutLoop = (now: number) => {
      if (!this.popoutWindow || this.popoutWindow.closed) return;
      const dt = Math.min((now - lastPopoutTime) / 1000, 0.1);
      lastPopoutTime = now;

      if (popoutCtx) {
        visualizerEngine.renderFrameToTarget(popoutCtx, canvas.width, canvas.height, dt);
      }

      this.popoutAnimFrameId = this.popoutWindow.requestAnimationFrame(renderPopoutLoop);
    };

    this.popoutAnimFrameId = this.popoutWindow.requestAnimationFrame(renderPopoutLoop);

    // Fullscreen toggle handler
    const toggleFullscreen = () => {
      if (!doc.fullscreenElement) {
        doc.documentElement.requestFullscreen().catch(() => {});
      } else {
        doc.exitFullscreen().catch(() => {});
      }
    };

    if (btnFullscreen) {
      btnFullscreen.addEventListener('click', toggleFullscreen);
    }

    // Aspect Ratio toggle in popout
    const aspectRatios = ['fill', '16:9', '21:9', '4:3', '1:1', '9:16'] as const;
    let currentAspectIndex = 0;

    if (btnAspect && aspectLabel) {
      btnAspect.addEventListener('click', () => {
        currentAspectIndex = (currentAspectIndex + 1) % aspectRatios.length;
        const newAspect = aspectRatios[currentAspectIndex];
        this.state.aspectRatio = newAspect;
        aspectLabel.textContent = `Aspect: ${newAspect.toUpperCase()}`;
        if (newAspect === 'fill') {
          canvas.className = 'canvas-fill';
        } else {
          canvas.className = '';
        }
        this.notify();
      });
    }

    if (btnClose) {
      btnClose.addEventListener('click', () => {
        this.popoutWindow?.close();
      });
    }

    // Keyboard handlers inside popout window
    this.popoutWindow.addEventListener('keydown', (e: KeyboardEvent) => {
      showHUD();
      audioEngine.resumeAudioContext();
      audioSyncBridge.broadcast('AUDIO_RESUME_REQUEST');

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        visualizerEngine.triggerBeat();
        audioSyncBridge.broadcast('AUDIO_TRIGGER_BEAT');
        if (this.onTriggerBeatCallback) this.onTriggerBeatCallback();
      } else if (e.key >= '1' && e.key <= '8') {
        const index = parseInt(e.key, 10) - 1;
        if (this.onPresetChangeCallback) this.onPresetChangeCallback(index);
      }
    });

    // Cleanup on window close
    const handleUnload = () => {
      if (this.popoutAnimFrameId && this.popoutWindow) {
        try {
          this.popoutWindow.cancelAnimationFrame(this.popoutAnimFrameId);
        } catch {}
        this.popoutAnimFrameId = null;
      }
      if (this.popoutCanvas) {
        visualizerEngine.removeSecondaryCanvas(this.popoutCanvas);
        this.popoutCanvas = null;
      }
      this.popoutWindow = null;
      this.state.isPopoutOpen = false;
      this.notify();
    };

    this.popoutWindow.addEventListener('beforeunload', handleUnload);
    this.popoutWindow.addEventListener('unload', handleUnload);

    this.state.isPopoutOpen = true;
    this.notify();

    return this.popoutWindow;
  }

  public closePopoutWindow() {
    if (this.popoutAnimFrameId && this.popoutWindow) {
      try {
        this.popoutWindow.cancelAnimationFrame(this.popoutAnimFrameId);
      } catch {}
      this.popoutAnimFrameId = null;
    }
    if (this.popoutWindow && !this.popoutWindow.closed) {
      this.popoutWindow.close();
    }
    if (this.popoutCanvas) {
      visualizerEngine.removeSecondaryCanvas(this.popoutCanvas);
      this.popoutCanvas = null;
    }
    this.popoutWindow = null;
    this.state.isPopoutOpen = false;
    this.notify();
  }

  /**
   * Toggles Picture-in-Picture (PiP) always-on-top mini floating window
   */
  public async togglePictureInPicture(): Promise<boolean> {
    const masterCanvas = visualizerEngine.getMasterCanvas();
    if (!masterCanvas) {
      console.warn('Master canvas not initialized for PiP');
      return false;
    }

    try {
      // If PiP is currently active, exit it
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        this.state.isPiPActive = false;
        this.notify();
        return false;
      }

      // Check if Document Picture-in-Picture is supported (Chromium 116+)
      // @ts-expect-error - documentPictureInPicture is standard in modern browsers
      if (typeof window.documentPictureInPicture !== 'undefined') {
        try {
          // @ts-expect-error - experimental API
          const pipWindow = await window.documentPictureInPicture.requestWindow({
            width: 640,
            height: 360,
          });

          pipWindow.document.body.style.margin = '0';
          pipWindow.document.body.style.backgroundColor = '#000000';
          pipWindow.document.body.style.overflow = 'hidden';

          const pipCanvas = pipWindow.document.createElement('canvas');
          pipCanvas.style.width = '100%';
          pipCanvas.style.height = '100%';
          pipCanvas.style.display = 'block';
          pipCanvas.width = 640;
          pipCanvas.height = 360;
          pipWindow.document.body.appendChild(pipCanvas);

          visualizerEngine.addSecondaryCanvas(pipCanvas);

          pipWindow.addEventListener('pagehide', () => {
            visualizerEngine.removeSecondaryCanvas(pipCanvas);
            this.state.isPiPActive = false;
            this.notify();
          });

          this.state.isPiPActive = true;
          this.notify();
          return true;
        } catch (e) {
          console.log('Document PiP failed, falling back to Video Stream PiP:', e);
        }
      }

      // Standard Video Element PiP fallback via canvas.captureStream()
      if (!this.hiddenVideo) {
        this.hiddenVideo = document.createElement('video');
        this.hiddenVideo.muted = true;
        this.hiddenVideo.autoplay = true;
        this.hiddenVideo.playsInline = true;
        this.hiddenVideo.style.position = 'fixed';
        this.hiddenVideo.style.width = '1px';
        this.hiddenVideo.style.height = '1px';
        this.hiddenVideo.style.opacity = '0.01';
        this.hiddenVideo.style.pointerEvents = 'none';
        this.hiddenVideo.style.zIndex = '-999';
        document.body.appendChild(this.hiddenVideo);
      }

      // Capture stream from canvas at 60 FPS
      const stream = (masterCanvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream }).captureStream
        ? (masterCanvas as HTMLCanvasElement & { captureStream: (fps?: number) => MediaStream }).captureStream(60)
        : null;

      if (!stream) {
        alert('Browser Anda tidak mendukung Picture-in-Picture untuk canvas stream.');
        return false;
      }

      this.hiddenVideo.srcObject = stream;
      await this.hiddenVideo.play();
      await this.hiddenVideo.requestPictureInPicture();

      this.state.isPiPActive = true;
      this.notify();
      return true;
    } catch (err) {
      console.error('Failed to enter Picture-in-Picture:', err);
      alert('Gagal mengaktifkan Picture-in-Picture: ' + (err instanceof Error ? err.message : String(err)));
      this.state.isPiPActive = false;
      this.notify();
      return false;
    }
  }
}

export const popoutManager = new PopoutManager();
