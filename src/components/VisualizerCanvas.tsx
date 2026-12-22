import React, { useEffect, useRef, useState } from 'react';
import { Expand, ExternalLink, FileAudio, MonitorUp, Tv, Upload, Zap } from 'lucide-react';
import { AspectRatio, LogoConfig } from '../types';
import { visualizerEngine } from '../engine/VisualizerEngine';
import { audioEngine } from '../audio/AudioEngine';
import { popoutManager } from '../engine/PopoutManager';

interface VisualizerCanvasProps {
  aspectRatio: AspectRatio;
  logoConfig: LogoConfig;
  onLogoPositionChange: (x: number, y: number) => void;
  onTriggerBeat: () => void;
  isPerformanceMode: boolean;
}

export const VisualizerCanvas: React.FC<VisualizerCanvasProps> = ({
  aspectRatio,
  logoConfig,
  onLogoPositionChange,
  onTriggerBeat,
  isPerformanceMode,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDraggingLogo, setIsDraggingLogo] = useState(false);
  const [isDraggingFileOver, setIsDraggingFileOver] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Initialize engine canvas and ResizeObserver
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    visualizerEngine.setCanvas(canvas);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          visualizerEngine.resize(width, height);
        }
      }
    });

    resizeObserver.observe(container);

    // Initial sizing
    const rect = container.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      visualizerEngine.resize(rect.width, rect.height);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Compute CSS aspect ratio classes
  const getAspectRatioStyle = () => {
    switch (aspectRatio) {
      case '16:9':
        return { aspectRatio: '16 / 9' };
      case '9:16':
        return { aspectRatio: '9 / 16' };
      case '1:1':
        return { aspectRatio: '1 / 1' };
      case '4:3':
        return { aspectRatio: '4 / 3' };
      case '21:9':
        return { aspectRatio: '21 / 9' };
      default:
        return { width: '100%', height: '100%' };
    }
  };

  // Interactive on-canvas logo dragging
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!logoConfig.enabled || !logoConfig.url) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const mouseX = ((e.clientX - rect.left) / rect.width) * 100;
    const mouseY = ((e.clientY - rect.top) / rect.height) * 100;

    // Check if mouse is near current logo position (+/- 15%)
    const dist = Math.hypot(mouseX - logoConfig.x, mouseY - logoConfig.y);
    if (dist < 18) {
      setIsDraggingLogo(true);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDraggingLogo) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(0, Math.min(100, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    onLogoPositionChange(x, y);
  };

  const handleMouseUp = () => {
    setIsDraggingLogo(false);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFileOver(true);
  };

  const handleDragLeave = () => {
    setIsDraggingFileOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFileOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('audio/') || file.name.match(/\.(mp3|wav|ogg|flac|aac|m4a)$/i)) {
        audioEngine.loadAudioFile(file);
      }
    }
  };

  return (
    <div
      ref={containerRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        handleMouseUp();
        setIsHovered(false);
      }}
      className="relative w-full h-full flex items-center justify-center bg-black overflow-hidden select-none group"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      <div
        className="relative max-w-full max-h-full flex items-center justify-center transition-all duration-300"
        style={getAspectRatioStyle()}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onDoubleClick={onTriggerBeat}
          className={`w-full h-full block bg-black shadow-2xl transition-all ${
            isDraggingLogo ? 'cursor-grabbing' : 'cursor-crosshair'
          }`}
        />

        {/* Floating Quick Action Overlay on Hover (when not in full performance mode) */}
        {!isPerformanceMode && (
          <div
            className={`absolute top-3 right-3 flex items-center gap-1.5 p-1 rounded-xl bg-neutral-950/80 backdrop-blur-md border border-neutral-800/80 shadow-2xl transition-all duration-300 z-30 ${
              isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'
            }`}
          >
            <button
              onClick={() => popoutManager.openPopoutWindow()}
              title="Popout Screen Window [O]"
              className="p-1.5 rounded-lg bg-neutral-900/90 hover:bg-neutral-800 text-neutral-300 hover:text-cyan-400 border border-neutral-800 transition-colors flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
            >
              <MonitorUp className="w-3.5 h-3.5 text-cyan-400" />
              <span>Popout Window</span>
            </button>

            <button
              onClick={() => popoutManager.togglePictureInPicture()}
              title="Floating Picture-in-Picture"
              className="p-1.5 rounded-lg bg-neutral-900/90 hover:bg-neutral-800 text-neutral-300 hover:text-indigo-400 border border-neutral-800 transition-colors flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
            >
              <Tv className="w-3.5 h-3.5 text-indigo-400" />
              <span>PiP</span>
            </button>

            <button
              onClick={onTriggerBeat}
              title="Tap Beat Pulse (Space)"
              className="p-1.5 rounded-lg bg-neutral-900/90 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-amber-400" />
            </button>
          </div>
        )}
      </div>

      {/* Drag & Drop Audio File Overlay */}
      {isDraggingFileOver && (
        <div className="absolute inset-0 bg-indigo-950/80 backdrop-blur-sm border-2 border-dashed border-indigo-400 z-50 flex flex-col items-center justify-center pointer-events-none animate-fade-in">
          <div className="p-4 rounded-2xl bg-indigo-600/30 border border-indigo-400/40 text-center space-y-2">
            <FileAudio className="w-12 h-12 text-indigo-300 mx-auto animate-bounce" />
            <div className="text-base font-bold text-white">Lepaskan File Audio di Sini</div>
            <div className="text-xs text-indigo-200">MP3, WAV, FLAC, OGG, AAC, M4A</div>
          </div>
        </div>
      )}
    </div>
  );
};
