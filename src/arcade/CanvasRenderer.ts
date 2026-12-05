import { clamp } from './Collision';
import type { ArcadeRenderer } from './types';

export class CanvasRenderer implements ArcadeRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly logicalWidth: number;
  private readonly logicalHeight: number;
  private cssWidth: number;
  private cssHeight: number;
  private dpr = 1;

  constructor(
    canvas: HTMLCanvasElement,
    logicalWidth: number,
    logicalHeight: number
  ) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('HTML5 Canvas 2D context is unavailable in this browser.');
    }

    this.canvas = canvas;
    this.ctx = context;
    this.logicalWidth = logicalWidth;
    this.logicalHeight = logicalHeight;
    this.cssWidth = logicalWidth;
    this.cssHeight = logicalHeight;
    this.resize(canvas.clientWidth || logicalWidth, canvas.clientHeight || logicalHeight);
  }

  resize(width: number, height: number): void {
    const safeWidth = Math.max(1, Math.floor(width));
    const safeHeight = Math.max(1, Math.floor(height));
    const deviceRatio =
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const clampedDpr = clamp(deviceRatio, 1, 2);

    this.cssWidth = safeWidth;
    this.cssHeight = safeHeight;
    this.dpr = clampedDpr;

    const backingWidth = Math.max(1, Math.round(safeWidth * clampedDpr));
    const backingHeight = Math.max(1, Math.round(safeHeight * clampedDpr));

    if (this.canvas.width !== backingWidth) {
      this.canvas.width = backingWidth;
    }
    if (this.canvas.height !== backingHeight) {
      this.canvas.height = backingHeight;
    }

    this.applyLogicalTransform();
  }

  getWidth(): number {
    return this.cssWidth;
  }

  getHeight(): number {
    return this.cssHeight;
  }

  getLogicalWidth(): number {
    return this.logicalWidth;
  }

  getLogicalHeight(): number {
    return this.logicalHeight;
  }

  getContext(): CanvasRenderingContext2D {
    return this.ctx;
  }

  clear(fillColor?: string): void {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (fillColor) {
      this.ctx.fillStyle = fillColor;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    } else {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.applyLogicalTransform();
  }

  private applyLogicalTransform(): void {
    const scaleX = this.cssWidth / this.logicalWidth;
    const scaleY = this.cssHeight / this.logicalHeight;
    const uniformScale = Math.min(scaleX, scaleY);

    const drawWidth = this.logicalWidth * uniformScale;
    const drawHeight = this.logicalHeight * uniformScale;
    const offsetX = (this.cssWidth - drawWidth) / 2;
    const offsetY = (this.cssHeight - drawHeight) / 2;

    this.ctx.setTransform(
      uniformScale * this.dpr,
      0,
      0,
      uniformScale * this.dpr,
      offsetX * this.dpr,
      offsetY * this.dpr
    );
  }
}
