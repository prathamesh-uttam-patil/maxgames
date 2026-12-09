import { useEffect, useRef, type PointerEvent } from 'react';
import { clamp } from '../Collision';
import type { GameLifecycleState } from '../types';

export interface GameCanvasProps {
  title: string;
  lifecycle: GameLifecycleState;
  logicalWidth: number;
  logicalHeight: number;
  onCanvasElement: (canvas: HTMLCanvasElement | null) => void;
  onResize: (width: number, height: number) => void;
  onPointerStateChange?: (
    active: boolean,
    normalizedX: number | null,
    normalizedY: number | null,
    pressed?: boolean
  ) => void;
}

export function GameCanvas({
  title,
  lifecycle,
  logicalWidth,
  logicalHeight,
  onCanvasElement,
  onResize,
  onPointerStateChange,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const pointerPressedRef = useRef(false);
  const onPointerChangeRef = useRef(onPointerStateChange);
  onPointerChangeRef.current = onPointerStateChange;

  const isPlaying = lifecycle === 'playing';

  useEffect(() => {
    if (lifecycle === 'playing') {
      canvasRef.current?.focus({ preventScroll: true });
    }
  }, [lifecycle]);

  useEffect(() => {
    if (!isPlaying) {
      activePointerIdRef.current = null;
      pointerPressedRef.current = false;
      onPointerChangeRef.current?.(false, null, null, false);
    }
    return () => {
      activePointerIdRef.current = null;
      pointerPressedRef.current = false;
      onPointerChangeRef.current?.(false, null, null, false);
    };
  }, [isPlaying]);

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

  const normalizePointer = (
    event: PointerEvent<HTMLCanvasElement>
  ): { x: number; y: number } | null => {
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) {
      return null;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return null;
    }
    return {
      x: clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1),
      y: clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1),
    };
  };

  const releaseCapturedPointer = (
    target: HTMLCanvasElement,
    pointerId: number
  ) => {
    try {
      if (target.hasPointerCapture?.(pointerId)) {
        target.releasePointerCapture(pointerId);
      }
    } catch {
      // Ignore release failures when capture already ended.
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!isPlaying || !onPointerStateChange || event.isPrimary === false) {
      return;
    }
    const coords = normalizePointer(event);
    if (!coords) {
      return;
    }
    const pointerId = event.pointerId ?? 0;
    activePointerIdRef.current = pointerId;
    pointerPressedRef.current = true;
    try {
      event.currentTarget.setPointerCapture?.(pointerId);
    } catch {
      // Ignore synthetic events in tests or unsupported environments.
    }
    onPointerStateChange(true, coords.x, coords.y, true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!isPlaying || !onPointerStateChange || event.isPrimary === false) {
      return;
    }
    const pointerId = event.pointerId ?? 0;
    if (
      activePointerIdRef.current !== null &&
      activePointerIdRef.current !== pointerId
    ) {
      return;
    }
    const coords = normalizePointer(event);
    if (!coords) {
      return;
    }
    onPointerStateChange(true, coords.x, coords.y, pointerPressedRef.current);
  };

  const handlePointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!isPlaying || !onPointerStateChange) {
      return;
    }
    const pointerId = event.pointerId ?? 0;
    if (
      activePointerIdRef.current !== null &&
      activePointerIdRef.current !== pointerId
    ) {
      return;
    }
    activePointerIdRef.current = null;
    pointerPressedRef.current = false;
    releaseCapturedPointer(event.currentTarget, pointerId);

    if (event.pointerType === 'mouse') {
      const coords = normalizePointer(event);
      if (coords) {
        onPointerStateChange(true, coords.x, coords.y, false);
        return;
      }
    }
    onPointerStateChange(false, null, null, false);
  };

  const handlePointerClear = (event: PointerEvent<HTMLCanvasElement>) => {
    const pointerId = event.pointerId ?? 0;
    if (
      activePointerIdRef.current !== null &&
      activePointerIdRef.current !== pointerId
    ) {
      return;
    }
    activePointerIdRef.current = null;
    pointerPressedRef.current = false;
    releaseCapturedPointer(event.currentTarget, pointerId);
    onPointerStateChange?.(false, null, null, false);
  };

  const handlePointerLeave = (event: PointerEvent<HTMLCanvasElement>) => {
    const pointerId = event.pointerId ?? 0;
    try {
      if (
        activePointerIdRef.current === pointerId &&
        event.currentTarget.hasPointerCapture?.(pointerId)
      ) {
        return;
      }
    } catch {
      // Ignore unsupported hasPointerCapture.
    }
    if (activePointerIdRef.current === null || event.pointerType === 'mouse') {
      activePointerIdRef.current = null;
      pointerPressedRef.current = false;
      onPointerStateChange?.(false, null, null, false);
    }
  };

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
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerClear}
        onLostPointerCapture={handlePointerClear}
        onPointerLeave={handlePointerLeave}
        className={`block h-full w-full ${isPlaying ? 'touch-none' : ''}`}
      />
    </div>
  );
}
