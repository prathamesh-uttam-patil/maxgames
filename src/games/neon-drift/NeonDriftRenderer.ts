import type { ArcadeRenderer } from '../../arcade/types';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  LANE_COUNT,
  LANE_WIDTH,
  TRACK_LEFT,
  TRACK_RIGHT,
  TRACK_WIDTH,
} from './constants';
import type { NeonDriftState } from './types';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export class NeonDriftRenderer {
  render(renderer: ArcadeRenderer, state: Readonly<NeonDriftState>): void {
    const ctx = renderer.getContext();
    renderer.clear('#14141b');

    ctx.save();

    if (state.shakeTimer > 0 && !prefersReducedMotion()) {
      const magnitude = state.shakeTimer * 14;
      const offsetX = Math.sin(state.elapsedSeconds * 55) * magnitude;
      const offsetY = Math.cos(state.elapsedSeconds * 48) * magnitude;
      ctx.translate(offsetX, offsetY);
    }

    this.drawTrack(ctx, state);
    this.drawCollectibles(ctx, state);
    this.drawObstacles(ctx, state);
    this.drawPlayer(ctx, state);
    this.drawParticles(ctx, state);

    ctx.restore();
  }

  private drawTrack(
    ctx: CanvasRenderingContext2D,
    state: Readonly<NeonDriftState>
  ): void {
    // Outer track shoulder ambient chevron stripes
    ctx.fillStyle = '#191926';
    ctx.fillRect(0, 0, TRACK_LEFT, ARENA_HEIGHT);
    ctx.fillRect(TRACK_RIGHT, 0, ARENA_WIDTH - TRACK_RIGHT, ARENA_HEIGHT);

    // Asphalt highway corridor
    const roadGrad = ctx.createLinearGradient(TRACK_LEFT, 0, TRACK_RIGHT, 0);
    roadGrad.addColorStop(0, '#1a182b');
    roadGrad.addColorStop(0.5, '#201e33');
    roadGrad.addColorStop(1, '#1a182b');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(TRACK_LEFT, 0, TRACK_WIDTH, ARENA_HEIGHT);

    // Subtle parallax side markers along outer shoulders
    ctx.fillStyle = '#34344c';
    for (let y = state.scrollOffset - 120; y < ARENA_HEIGHT; y += 60) {
      ctx.fillRect(TRACK_LEFT - 26, y, 12, 26);
      ctx.fillRect(TRACK_RIGHT + 14, y, 12, 26);
    }

    // Dashed lane dividers
    ctx.strokeStyle = 'rgba(164, 138, 255, 0.2)';
    ctx.lineWidth = 2;
    ctx.setLineDash([26, 34]);
    ctx.lineDashOffset = -state.scrollOffset;
    for (let lane = 1; lane < LANE_COUNT; lane++) {
      const x = TRACK_LEFT + lane * LANE_WIDTH;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ARENA_HEIGHT);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Primary neon track edge rails
    ctx.fillStyle = '#7955e8';
    ctx.fillRect(TRACK_LEFT - 5, 0, 5, ARENA_HEIGHT);
    ctx.fillRect(TRACK_RIGHT, 0, 5, ARENA_HEIGHT);

    ctx.fillStyle = '#a48aff';
    ctx.fillRect(TRACK_LEFT - 2, 0, 2, ARENA_HEIGHT);
    ctx.fillRect(TRACK_RIGHT, 0, 2, ARENA_HEIGHT);
  }

  private drawCollectibles(
    ctx: CanvasRenderingContext2D,
    state: Readonly<NeonDriftState>
  ): void {
    for (const cell of state.collectibles) {
      const pulse = 1 + Math.sin(cell.pulsePhase) * 0.14;
      const r = cell.radius * pulse;

      ctx.save();
      ctx.translate(cell.x, cell.y);

      ctx.fillStyle = 'rgba(183, 237, 80, 0.2)';
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#b7ed50';
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.85, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.85, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#14141b';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  private drawObstacles(
    ctx: CanvasRenderingContext2D,
    state: Readonly<NeonDriftState>
  ): void {
    for (const obstacle of state.obstacles) {
      const cx = obstacle.x + obstacle.width / 2;
      const cy = obstacle.y + obstacle.height / 2;

      ctx.save();
      ctx.translate(cx, cy);

      if (obstacle.kind === 'barrier') {
        const hw = obstacle.width / 2;
        const hh = obstacle.height / 2;
        ctx.fillStyle = '#ff806f';
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, obstacle.width, obstacle.height, 8);
        ctx.fill();

        ctx.fillStyle = '#191923';
        ctx.fillRect(-hw + 12, -hh + 6, obstacle.width - 24, obstacle.height - 12);

        ctx.fillStyle = '#f6f5fa';
        ctx.fillRect(-10, -3, 20, 6);
      } else if (obstacle.kind === 'drone') {
        const hw = obstacle.width / 2;
        const hh = obstacle.height / 2;
        ctx.fillStyle = '#ff806f';
        ctx.beginPath();
        ctx.moveTo(0, hh);
        ctx.lineTo(hw, -hh + 6);
        ctx.lineTo(0, -hh);
        ctx.lineTo(-hw, -hh + 6);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#191923';
        ctx.beginPath();
        ctx.arc(0, -2, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const half = obstacle.width / 2;
        ctx.rotate(obstacle.swayPhase * 0.6);
        ctx.fillStyle = '#ff806f';
        ctx.fillRect(-half, -half, obstacle.width, obstacle.height);
        ctx.fillStyle = '#191923';
        ctx.fillRect(-half + 6, -half + 6, obstacle.width - 12, obstacle.height - 12);
        ctx.fillStyle = '#b7ed50';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    state: Readonly<NeonDriftState>
  ): void {
    // Subtle invulnerability blink after collision
    if (
      state.player.invulnerableTimer > 0 &&
      Math.floor(state.player.invulnerableTimer * 12) % 2 === 1
    ) {
      return;
    }

    ctx.save();
    ctx.translate(state.player.x, state.player.y);
    ctx.rotate(state.player.tilt);

    // Dual thruster flames
    const jetLength = 18 + Math.sin(state.elapsedSeconds * 36) * 4;
    ctx.fillStyle = 'rgba(183, 237, 80, 0.78)';
    ctx.beginPath();
    ctx.moveTo(-11, 20);
    ctx.lineTo(-4, 20);
    ctx.lineTo(-7.5, 20 + jetLength);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(4, 20);
    ctx.lineTo(11, 20);
    ctx.lineTo(7.5, 20 + jetLength);
    ctx.closePath();
    ctx.fill();

    // Shield halo ring when full shield
    if (state.energy > 50) {
      ctx.strokeStyle = 'rgba(183, 237, 80, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 2, 32, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Craft silhouette
    ctx.fillStyle = '#20202a';
    ctx.strokeStyle = '#a48aff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.lineTo(22, 16);
    ctx.lineTo(9, 10);
    ctx.lineTo(0, 24);
    ctx.lineTo(-9, 10);
    ctx.lineTo(-22, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit canopy
    ctx.fillStyle = '#b7ed50';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(7, 6);
    ctx.lineTo(0, 2);
    ctx.lineTo(-7, 6);
    ctx.closePath();
    ctx.fill();

    // Wingtip accents
    ctx.fillStyle = '#ff806f';
    ctx.fillRect(-17, 10, 4, 4);
    ctx.fillRect(13, 10, 4, 4);

    ctx.restore();
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    state: Readonly<NeonDriftState>
  ): void {
    for (const p of state.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}
