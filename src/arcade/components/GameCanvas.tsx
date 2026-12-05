import { useEffect, useRef } from 'react';
import type { GameLifecycleState } from '../types';

export interface GameCanvasProps {
  title: string;
  lifecycle: GameLifecycleState;
  logicalWidth: number;
  logicalHeight: number;
  onCanvasElement: (canvas: HTMLCanvasElement | null) => void;
  onResize: (width: number, height: number) => void;
}

export function GameCanvas({
  title,
  lifecycle,
  logicalWidth,
  logicalHeight,
  onCanvasElement,
  onResize,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (lifecycle === 'playing') {
      canvasRef.current?.focus({ preventScroll: true });
    }
  }, [lifecycle]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const notifySize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        onResize(rect.width, rect.height);
      }
    };

    notifySize();

    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) {
          return;
        }
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          onResize(width, height);
        }
      });
      observer.observe(container);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', notifySize);
    return () => window.removeEventListener('resize', notifySize);
  }, [onResize]);

  const isPlaying = lifecycle === 'playing';

  return (
    <div
      ref={containerRef}
      style={{
        aspectRatio: `${logicalWidth} / ${logicalHeight}`,
        maxWidth: `min(100%, calc(68vh * ${logicalWidth} / ${logicalHeight}))`,
      }}
      className={`relative mx-auto w-full overflow-hidden rounded-xl bg-[#14141b] ${
        isPlaying ? 'touch-none' : ''
      }`}
    >
      <canvas
        ref={(element) => {
          canvasRef.current = element;
          onCanvasElement(element);
        }}
        tabIndex={-1}
        aria-label={`${title} arcade canvas`}
        className={`block h-full w-full ${isPlaying ? 'touch-none' : ''}`}
      />
    </div>
  );
}
