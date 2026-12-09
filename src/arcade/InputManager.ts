import { clamp } from './Collision';
import type { InputState } from './types';

export type VirtualDirection = 'left' | 'right' | 'up' | 'down' | 'action';

export interface InputManagerOptions {
  target?: Window;
  isGameplayActive?: () => boolean;
  onPauseToggle?: () => void;
}

const DIRECTIONAL_KEY_MAP = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'KeyA',
  'KeyD',
  'KeyW',
  'KeyS',
  'Space',
]);

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable) {
    return true;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function isFocusableControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY';
}

export class InputManager {
  private readonly target: Window;
  private readonly isGameplayActive: () => boolean;
  private readonly onPauseToggle?: () => void;

  private readonly pressedKeys = new Set<string>();
  private readonly virtualDirections = new Set<VirtualDirection>();
  private pointerActive = false;
  private pointerX: number | null = null;
  private pointerY: number | null = null;
  private pointerPressed = false;
  private actionJustPressed = false;
  private pointerJustPressed = false;
  private destroyed = false;

  // Reused snapshot object avoids per-frame heap allocations inside GameLoop.
  private readonly state: InputState = {
    moveX: 0,
    moveY: 0,
    actionPressed: false,
    actionJustPressed: false,
    pointerActive: false,
    pointerX: null,
    pointerY: null,
    pointerPressed: false,
    pointerJustPressed: false,
  };

  constructor(options?: InputManagerOptions) {
    this.target = options?.target ?? window;
    this.isGameplayActive = options?.isGameplayActive ?? (() => false);
    this.onPauseToggle = options?.onPauseToggle;

    this.target.addEventListener('keydown', this.handleKeyDown);
    this.target.addEventListener('keyup', this.handleKeyUp);
    this.target.addEventListener('blur', this.handleBlur);
  }

  getState(): Readonly<InputState> {
    let x = 0;
    let y = 0;

    if (
      this.pressedKeys.has('ArrowLeft') ||
      this.pressedKeys.has('KeyA') ||
      this.virtualDirections.has('left')
    ) {
      x -= 1;
    }
    if (
      this.pressedKeys.has('ArrowRight') ||
      this.pressedKeys.has('KeyD') ||
      this.virtualDirections.has('right')
    ) {
      x += 1;
    }
    if (
      this.pressedKeys.has('ArrowUp') ||
      this.pressedKeys.has('KeyW') ||
      this.virtualDirections.has('up')
    ) {
      y -= 1;
    }
    if (
      this.pressedKeys.has('ArrowDown') ||
      this.pressedKeys.has('KeyS') ||
      this.virtualDirections.has('down')
    ) {
      y += 1;
    }

    // Normalize diagonal movement so diagonal speed matches cardinal speed.
    if (x !== 0 && y !== 0) {
      const invSqrt2 = Math.SQRT1_2;
      x *= invSqrt2;
      y *= invSqrt2;
    }

    this.state.moveX = x;
    this.state.moveY = y;
    this.state.actionPressed =
      this.pressedKeys.has('Space') || this.virtualDirections.has('action');
    this.state.actionJustPressed = this.actionJustPressed;
    this.state.pointerActive = this.pointerActive;
    this.state.pointerX = this.pointerX;
    this.state.pointerY = this.pointerY;
    this.state.pointerPressed = this.pointerPressed;
    this.state.pointerJustPressed = this.pointerJustPressed;

    return this.state;
  }

  clearFrameTriggers(): void {
    this.actionJustPressed = false;
    this.pointerJustPressed = false;
  }

  setVirtualDirection(direction: VirtualDirection, active: boolean): void {
    if (this.destroyed) {
      return;
    }
    if (active) {
      if (direction === 'action' && !this.virtualDirections.has('action')) {
        this.actionJustPressed = true;
      }
      this.virtualDirections.add(direction);
    } else {
      this.virtualDirections.delete(direction);
    }
  }

  setPointerState(
    active: boolean,
    normalizedX: number | null = null,
    normalizedY: number | null = null,
    pressed = false
  ): void {
    if (this.destroyed) {
      return;
    }
    const nextPressed = active ? Boolean(pressed) : false;
    if (nextPressed && !this.pointerPressed) {
      this.pointerJustPressed = true;
    }
    this.pointerActive = active;
    this.pointerX =
      active && normalizedX !== null && Number.isFinite(normalizedX)
        ? clamp(normalizedX, -1, 1)
        : null;
    this.pointerY =
      active && normalizedY !== null && Number.isFinite(normalizedY)
        ? clamp(normalizedY, -1, 1)
        : null;
    this.pointerPressed = nextPressed;
  }

  clearInputs(): void {
    this.pressedKeys.clear();
    this.virtualDirections.clear();
    this.pointerActive = false;
    this.pointerX = null;
    this.pointerY = null;
    this.pointerPressed = false;
    this.actionJustPressed = false;
    this.pointerJustPressed = false;
  }

  destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    this.clearInputs();
    this.target.removeEventListener('keydown', this.handleKeyDown);
    this.target.removeEventListener('keyup', this.handleKeyUp);
    this.target.removeEventListener('blur', this.handleBlur);
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (this.destroyed || isEditableElement(event.target)) {
      return;
    }

    if (event.code === 'Escape' && !event.repeat) {
      if (this.onPauseToggle) {
        event.preventDefault();
        this.onPauseToggle();
      }
      return;
    }

    if (!this.isGameplayActive()) {
      return;
    }

    if (event.code === 'KeyP' && !event.repeat && this.onPauseToggle) {
      event.preventDefault();
      this.onPauseToggle();
      return;
    }

    if (event.code === 'Space' && isFocusableControl(event.target)) {
      return;
    }

    if (DIRECTIONAL_KEY_MAP.has(event.code)) {
      event.preventDefault();
      if (event.code === 'Space' && !event.repeat && !this.pressedKeys.has('Space')) {
        this.actionJustPressed = true;
      }
      this.pressedKeys.add(event.code);
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    if (this.destroyed) {
      return;
    }
    this.pressedKeys.delete(event.code);
  };

  private readonly handleBlur = (): void => {
    this.clearInputs();
  };
}
