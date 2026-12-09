import type { ArcadeRenderer } from '../../arcade/types';
import {
  ARENA_HEIGHT,
  ARENA_TOP,
  PLAYFIELD_LEFT,
  PLAYFIELD_RIGHT,
  PLAYFIELD_WIDTH,
} from './constants';
import type { BrickEntity, PowerUpCapsule, PrismBreakerState } from './types';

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

const LEVEL_ACCENTS = [
  '#7955e8',
  '#38bdf8',
  '#a48aff',
  '#ff806f',
  '#b7ed50',
] as const;

function getBrickPalette(brick: Readonly<BrickEntity>): {
  fill: string;
  stroke: string;
  inner: string;
} {
  switch (brick.kind) {
    case 'standard':
      return {
        fill: '#7955e8',
        stroke: '#a48aff',
        inner: '#c6b5ff',
      };
    case 'reinforced':
      return brick.hp === 2
        ? {
            fill: '#d9483b',
            stroke: '#ff806f',
            inner: '#ffb7ad',
          }
        : {
            fill: '#a6342a',
            stroke: '#ff9b8e',
            inner: '#ffd0ca',
          };
    case 'armored':
      if (brick.hp === 3) {
        return {
          fill: '#1e5b88',
          stroke: '#38bdf8',
          inner: '#bae6fd',
        };
      }
      return brick.hp === 2
        ? {
            fill: '#236f9c',
            stroke: '#7dd3fc',
            inner: '#e0f2fe',
          }
        : {
            fill: '#334155',
            stroke: '#a48aff',
            inner: '#e2e8f0',
          };
    case 'prism-core':
      return {
        fill: '#5b8f19',
        stroke: '#b7ed50',
        inner: '#e9fba7',
      };
  }
}

function getCapsuleVisual(kind: PowerUpCapsule['kind']): {
  label: string;
  bg: string;
  border: string;
  text: string;
} {
  switch (kind) {
    case 'wide-paddle':
      return { label: 'W', bg: '#7955e8', border: '#c6b5ff', text: '#ffffff' };
    case 'multi-ball':
      return { label: 'M', bg: '#b7ed50', border: '#e9fba7', text: '#14141b' };
    case 'slow-motion':
      return { label: 'S', bg: '#0ea5e9', border: '#bae6fd', text: '#0b1324' };
    case 'prism-burst':
      return { label: 'B', bg: '#ff806f', border: '#ffd0ca', text: '#14141b' };
  }
}

export class PrismBreakerRenderer {
  render(renderer: ArcadeRenderer, state: Readonly<PrismBreakerState>): void {
    const ctx = renderer.getContext();
    renderer.clear('#14141b');

    const reducedMotion = prefersReducedMotion();
    ctx.save();

    if (state.shakeTimer > 0 && !reducedMotion) {
      const magnitude = state.shakeTimer * 12;
      const ox = Math.sin(state.elapsedSeconds * 58) * magnitude;
      const oy = Math.cos(state.elapsedSeconds * 51) * magnitude;
      ctx.translate(ox, oy);
    }

    this.drawArenaFrame(ctx, state);
    this.drawStatusStrip(ctx, state);
    this.drawBricks(ctx, state);
    this.drawShockwaves(ctx, state);
    this.drawCapsules(ctx, state);
    this.drawPaddle(ctx, state);
    this.drawBalls(ctx, state, reducedMotion);
    this.drawParticles(ctx, state);

    ctx.restore();
  }

  private drawArenaFrame(
    ctx: CanvasRenderingContext2D,
    state: Readonly<PrismBreakerState>
  ): void {
    const accent =
      LEVEL_ACCENTS[(state.level - 1) % LEVEL_ACCENTS.length] ?? '#7955e8';

    // Subtle deep geometric gradient backdrop
    const bgGrad = ctx.createLinearGradient(0, ARENA_TOP, 0, ARENA_HEIGHT);
    bgGrad.addColorStop(0, '#191826');
    bgGrad.addColorStop(0.55, '#171724');
    bgGrad.addColorStop(1, '#14141b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(PLAYFIELD_LEFT, ARENA_TOP, PLAYFIELD_WIDTH, ARENA_HEIGHT - ARENA_TOP);

    // Faint prism grid inside arena
    ctx.strokeStyle = 'rgba(164, 138, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let x = PLAYFIELD_LEFT + 68; x < PLAYFIELD_RIGHT; x += 68) {
      ctx.beginPath();
      ctx.moveTo(x, ARENA_TOP);
      ctx.lineTo(x, ARENA_HEIGHT);
      ctx.stroke();
    }
    for (let y = ARENA_TOP + 64; y < ARENA_HEIGHT; y += 64) {
      ctx.beginPath();
      ctx.moveTo(PLAYFIELD_LEFT, y);
      ctx.lineTo(PLAYFIELD_RIGHT, y);
      ctx.stroke();
    }

    // Top & side neon rails
    ctx.fillStyle = accent;
    ctx.fillRect(PLAYFIELD_LEFT - 4, ARENA_TOP - 4, 4, ARENA_HEIGHT - ARENA_TOP + 4);
    ctx.fillRect(PLAYFIELD_RIGHT, ARENA_TOP - 4, 4, ARENA_HEIGHT - ARENA_TOP + 4);
    ctx.fillRect(PLAYFIELD_LEFT - 4, ARENA_TOP - 4, PLAYFIELD_WIDTH + 8, 4);

    if (state.powerUps.slowMotionTimer > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(
        PLAYFIELD_LEFT + 2,
        ARENA_TOP + 2,
        PLAYFIELD_WIDTH - 4,
        ARENA_HEIGHT - ARENA_TOP - 4
      );
    }
  }

  private drawStatusStrip(
    ctx: CanvasRenderingContext2D,
    state: Readonly<PrismBreakerState>
  ): void {
    if (typeof ctx.fillText !== 'function') {
      return;
    }

    ctx.save();
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#a5a4b5';
    ctx.textAlign = 'left';
    ctx.fillText(
      `LVL ${state.level} · ${state.levelName.toUpperCase()}`,
      PLAYFIELD_LEFT + 4,
      14
    );

    const pills: Array<{ text: string; color: string }> = [];
    if (state.powerUps.widePaddleTimer > 0) {
      pills.push({
        text: `WIDE ${Math.ceil(state.powerUps.widePaddleTimer)}s`,
        color: '#a48aff',
      });
    }
    if (state.powerUps.slowMotionTimer > 0) {
      pills.push({
        text: `SLOW ${Math.ceil(state.powerUps.slowMotionTimer)}s`,
        color: '#38bdf8',
      });
    }
    if (state.powerUps.prismBurstTimer > 0) {
      pills.push({
        text: `PRISM ${Math.ceil(state.powerUps.prismBurstTimer)}s`,
        color: '#ff806f',
      });
    }
    if (state.balls.length > 1) {
      pills.push({
        text: `${state.balls.length} BALLS`,
        color: '#b7ed50',
      });
    }

    if (pills.length > 0) {
      ctx.textAlign = 'right';
      let cursorX = PLAYFIELD_RIGHT - 4;
      for (let i = pills.length - 1; i >= 0; i--) {
        const pill = pills[i]!;
        ctx.fillStyle = pill.color;
        ctx.fillText(pill.text, cursorX, 14);
        cursorX -= 74;
      }
    }
    ctx.restore();
  }

  private drawBricks(
    ctx: CanvasRenderingContext2D,
    state: Readonly<PrismBreakerState>
  ): void {
    for (const brick of state.bricks) {
      if (!brick.active) {
        continue;
      }
      const palette = getBrickPalette(brick);

      ctx.fillStyle = palette.fill;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(brick.x, brick.y, brick.width, brick.height, 5);
      } else {
        ctx.rect(brick.x, brick.y, brick.width, brick.height);
      }
      ctx.fill();

      ctx.strokeStyle = palette.stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Top highlight bar
      ctx.fillStyle = palette.inner;
      ctx.fillRect(brick.x + 6, brick.y + 3, brick.width - 12, 3);

      // Prism-core center crystal
      if (brick.kind === 'prism-core') {
        const cx = brick.x + brick.width / 2;
        const cy = brick.y + brick.height / 2 + 1;
        ctx.fillStyle = '#e9fba7';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 5);
        ctx.lineTo(cx + 7, cy);
        ctx.lineTo(cx, cy + 5);
        ctx.lineTo(cx - 7, cy);
        ctx.closePath();
        ctx.fill();
      }

      // Visible crack notches for damaged multi-HP bricks
      if (brick.hp < brick.maxHp) {
        ctx.strokeStyle = '#14141b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(brick.x + 14, brick.y + 4);
        ctx.lineTo(brick.x + 24, brick.y + 13);
        ctx.lineTo(brick.x + 34, brick.y + 9);
        if (brick.maxHp >= 3 && brick.hp === 1) {
          ctx.lineTo(brick.x + 48, brick.y + 19);
        }
        ctx.stroke();
      }
    }
  }

  private drawPaddle(
    ctx: CanvasRenderingContext2D,
    state: Readonly<PrismBreakerState>
  ): void {
    const { x, y, width, height } = state.paddle;
    const isWide = state.powerUps.widePaddleTimer > 0;
    const isPrism = state.powerUps.prismBurstTimer > 0;

    if (isWide || isPrism) {
      ctx.fillStyle = isPrism
        ? 'rgba(255, 128, 111, 0.22)'
        : 'rgba(164, 138, 255, 0.22)';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x - 4, y - 4, width + 8, height + 8, 11);
      } else {
        ctx.rect(x - 4, y - 4, width + 8, height + 8);
      }
      ctx.fill();
    }

    const grad = ctx.createLinearGradient(x, y, x + width, y);
    grad.addColorStop(0, '#7955e8');
    grad.addColorStop(0.5, isWide ? '#b7ed50' : '#a48aff');
    grad.addColorStop(1, '#7955e8');

    ctx.fillStyle = grad;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, width, height, 8);
    } else {
      ctx.rect(x, y, width, height);
    }
    ctx.fill();

    // Wing energy end caps
    ctx.fillStyle = isPrism ? '#ff806f' : '#b7ed50';
    ctx.fillRect(x + 6, y + 4, 10, height - 8);
    ctx.fillRect(x + width - 16, y + 4, 10, height - 8);

    // Center magnetic reflector stripe
    ctx.fillStyle = '#f6f5fa';
    ctx.fillRect(x + width * 0.35, y + 3, width * 0.3, 3);
  }

  private drawBalls(
    ctx: CanvasRenderingContext2D,
    state: Readonly<PrismBreakerState>,
    reducedMotion: boolean
  ): void {
    const prismActive = state.powerUps.prismBurstTimer > 0;
    const slowActive = state.powerUps.slowMotionTimer > 0;

    for (const ball of state.balls) {
      if (ball.stuckToPaddle) {
        // Dotted launch trajectory aim guide while ball is docked
        ctx.strokeStyle = 'rgba(183, 237, 80, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y - ball.radius);
        ctx.lineTo(ball.x + 22, ball.y - 82);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (!reducedMotion && ball.trail.length > 0) {
        for (let i = 0; i < ball.trail.length; i++) {
          const pt = ball.trail[i]!;
          const alpha = ((i + 1) / (ball.trail.length + 1)) * 0.28;
          ctx.fillStyle = prismActive
            ? `rgba(255, 128, 111, ${alpha})`
            : slowActive
              ? `rgba(56, 189, 248, ${alpha})`
              : `rgba(183, 237, 80, ${alpha})`;
          ctx.beginPath();
          ctx.arc(
            pt.x,
            pt.y,
            ball.radius * (0.45 + (i / ball.trail.length) * 0.45),
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      // Outer glow halo
      ctx.fillStyle = prismActive
        ? 'rgba(255, 128, 111, 0.32)'
        : slowActive
          ? 'rgba(56, 189, 248, 0.3)'
          : 'rgba(183, 237, 80, 0.26)';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius + 5, 0, Math.PI * 2);
      ctx.fill();

      // Core orb
      ctx.fillStyle = prismActive
        ? '#ff806f'
        : slowActive
          ? '#7dd3fc'
          : '#b7ed50';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();

      // Specular core highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ball.x - 2.5, ball.y - 2.5, ball.radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawCapsules(
    ctx: CanvasRenderingContext2D,
    state: Readonly<PrismBreakerState>
  ): void {
    for (const capsule of state.capsules) {
      if (!capsule.active) {
        continue;
      }
      const vis = getCapsuleVisual(capsule.kind);
      ctx.fillStyle = vis.bg;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(capsule.x, capsule.y, capsule.width, capsule.height, 9);
      } else {
        ctx.rect(capsule.x, capsule.y, capsule.width, capsule.height);
      }
      ctx.fill();

      ctx.strokeStyle = vis.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (typeof ctx.fillText === 'function') {
        ctx.fillStyle = vis.text;
        ctx.font = '800 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          vis.label,
          capsule.x + capsule.width / 2,
          capsule.y + capsule.height / 2 + 0.5
        );
      }
    }
  }

  private drawShockwaves(
    ctx: CanvasRenderingContext2D,
    state: Readonly<PrismBreakerState>
  ): void {
    for (const wave of state.shockwaves) {
      const alpha = Math.max(0, wave.life / wave.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.75;
      ctx.strokeStyle = wave.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    state: Readonly<PrismBreakerState>
  ): void {
    for (const p of state.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      ctx.restore();
    }
  }
}
