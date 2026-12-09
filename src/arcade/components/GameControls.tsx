import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Shield,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { VirtualDirection } from '../InputManager';
import type { TouchControlMode } from '../types';

export interface GameControlsProps {
  touchMode: TouchControlMode;
  leftLabel?: string;
  rightLabel?: string;
  actionLabel?: string;
  upLabel?: string;
  downLabel?: string;
  onDirectionChange: (direction: VirtualDirection, active: boolean) => void;
}

interface PadButtonProps {
  direction: VirtualDirection;
  label: string;
  active: boolean;
  onPress: (direction: VirtualDirection, active: boolean) => void;
  children: React.ReactNode;
}

function PadButton({
  direction,
  label,
  active,
  onPress,
  children,
}: PadButtonProps) {
  const activePointerIdRef = useRef<number | null>(null);

  const handleDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    const pointerId = event.pointerId ?? 0;
    activePointerIdRef.current = pointerId;
    try {
      event.currentTarget.setPointerCapture?.(pointerId);
    } catch {
      // Ignore synthetic events in tests or unsupported environments.
    }
    onPress(direction, true);
  };

  const handleRelease = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (activePointerIdRef.current === null) {
      return;
    }
    const pointerId = event.pointerId ?? 0;
    if (pointerId !== activePointerIdRef.current) {
      return;
    }
    activePointerIdRef.current = null;
    try {
      if (event.currentTarget.hasPointerCapture?.(pointerId)) {
        event.currentTarget.releasePointerCapture(pointerId);
      }
    } catch {
      // Ignore release failures when capture already ended.
    }
    onPress(direction, false);
  };

  const handleLeave = (event: PointerEvent<HTMLButtonElement>) => {
    const pointerId = event.pointerId ?? 0;
    try {
      if (event.currentTarget.hasPointerCapture?.(pointerId)) {
        return;
      }
    } catch {
      // Ignore unsupported hasPointerCapture.
    }
    handleRelease(event);
  };

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onPointerDown={handleDown}
      onPointerUp={handleRelease}
      onPointerCancel={handleRelease}
      onPointerLeave={handleLeave}
      onLostPointerCapture={handleRelease}
      className={`pointer-events-auto inline-flex h-[54px] min-w-[54px] touch-none select-none items-center justify-center rounded-xl border backdrop-blur-[2px] transition-colors ${
        active
          ? 'border-[#b7ed50] bg-[#a48aff]/80 text-[#14141b]'
          : 'border-[#a48aff]/45 bg-[#14141b]/45 text-[#f6f5fa] hover:border-[#a48aff]/80 hover:bg-[#20202a]/65'
      }`}
    >
      {children}
    </button>
  );
}

const ALL_DIRECTIONS: readonly VirtualDirection[] = [
  'left',
  'right',
  'up',
  'down',
  'action',
];

export function GameControls({
  touchMode,
  leftLabel = 'Move left',
  rightLabel = 'Move right',
  actionLabel = 'Trigger action',
  upLabel = 'Move forward',
  downLabel = 'Move back',
  onDirectionChange,
}: GameControlsProps) {
  const [activeDirs, setActiveDirs] = useState<Record<VirtualDirection, boolean>>({
    left: false,
    right: false,
    up: false,
    down: false,
    action: false,
  });

  const onDirectionChangeRef = useRef(onDirectionChange);
  onDirectionChangeRef.current = onDirectionChange;

  useEffect(() => {
    return () => {
      for (const dir of ALL_DIRECTIONS) {
        onDirectionChangeRef.current(dir, false);
      }
    };
  }, []);

  const handlePress = (direction: VirtualDirection, active: boolean) => {
    setActiveDirs((prev) =>
      prev[direction] === active ? prev : { ...prev, [direction]: active }
    );
    onDirectionChange(direction, active);
  };

  const showVertical = touchMode === 'dpad';
  const showDualAction = touchMode === 'dual-action-horizontal';
  const showAction = touchMode === 'action-horizontal' || showDualAction;

  return (
    <div
      aria-label="Touch arcade controls"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 p-2.5 sm:p-4 lg:hidden"
    >
      <div className="flex items-center gap-2.5">
        <PadButton
          direction="left"
          label={leftLabel}
          active={activeDirs.left}
          onPress={handlePress}
        >
          <ArrowLeft className="h-[22px] w-[22px]" aria-hidden="true" />
        </PadButton>
        <PadButton
          direction="right"
          label={rightLabel}
          active={activeDirs.right}
          onPress={handlePress}
        >
          <ArrowRight className="h-[22px] w-[22px]" aria-hidden="true" />
        </PadButton>
      </div>

      <div className="flex items-center gap-2.5">
        {showVertical ? (
          <>
            <PadButton
              direction="up"
              label={upLabel}
              active={activeDirs.up}
              onPress={handlePress}
            >
              <ArrowUp className="h-[22px] w-[22px]" aria-hidden="true" />
            </PadButton>
            <PadButton
              direction="down"
              label={downLabel}
              active={activeDirs.down}
              onPress={handlePress}
            >
              <ArrowDown className="h-[22px] w-[22px]" aria-hidden="true" />
            </PadButton>
          </>
        ) : null}

        {showAction ? (
          <PadButton
            direction="action"
            label={actionLabel}
            active={activeDirs.action}
            onPress={handlePress}
          >
            <Zap className="h-[22px] w-[22px]" aria-hidden="true" />
          </PadButton>
        ) : null}

        {showDualAction ? (
          <PadButton
            direction="down"
            label={downLabel}
            active={activeDirs.down}
            onPress={handlePress}
          >
            <Shield className="h-[22px] w-[22px]" aria-hidden="true" />
          </PadButton>
        ) : null}
      </div>
    </div>
  );
}
