import { clamp } from '../../arcade/Collision';
import type { ArcadeRenderer } from '../../arcade/types';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  CENTER_X,
  CENTER_Y,
  CORE_CRITICAL_THRESHOLD,
  CORE_MAX_HEALTH,
  CORE_RADIUS,
  ORBIT_RADIUS,
  PULSE_COST,
  PULSE_RADIUS,
  SPAWN_RADIUS,
} from './constants';
import type { EnemyEntity, OrbitDefenderState } from './types';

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

export class OrbitDefenderRenderer {
  render(renderer: ArcadeRenderer, state: Readonly<OrbitDefenderState>): void {
    const ctx = renderer.getContext();
    const reduced = prefersReducedMotion();
    renderer.clear('#111118');

    ctx.save();
    if (state.shakeTimer > 0 && !reduced) {
      const mag = state.shakeTimer * 11;
      ctx.translate(
        Math.sin(state.elapsedSeconds * 54) * mag,
        Math.cos(state.elapsedSeconds * 44) * mag
      );
    }

    this.drawBackdropAndRings(ctx, state, reduced);
    this.drawShockwaves(ctx, state);
    this.drawCentralCore(ctx, state, reduced);
    this.drawEnemies(ctx, state);
    this.drawProjectiles(ctx, state);
    this.drawCraft(ctx, state, reduced);
    this.drawParticles(ctx, state);
    this.drawStatusBadges(ctx, state);

    ctx.restore();
  }

  private drawBackdropAndRings(
    ctx: CanvasRenderingContext2D,
    state: Readonly<OrbitDefenderState>,
    reduced: boolean
  ): void {
    // Deep radial space nebula
    const bg = ctx.createRadialGradient(
      CENTER_X,
      CENTER_Y,
      36,
      CENTER_X,
      CENTER_Y,
      390
    );
    bg.addColorStop(0, '#251a46');
    bg.addColorStop(0.55, '#161525');
    bg.addColorStop(1, '#111118');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    // Bounded starfield
    for (const star of state.stars) {
      const twinkle = reduced ? 1 : 0.72 + Math.sin(star.twinklePhase) * 0.28;
      ctx.fillStyle = `rgba(246, 245, 250, ${(star.alpha * twinkle).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer threat perimeter boundary ring (all spawns occur visibly on this ring)
    ctx.strokeStyle = 'rgba(121, 85, 232, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, SPAWN_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    // Pulse effective radius subtle marker ring when Pulse is charged
    if (state.pulseCharge >= PULSE_COST) {
      ctx.strokeStyle = 'rgba(183, 237, 80, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 9]);
      ctx.beginPath();
      ctx.arc(CENTER_X, CENTER_Y, PULSE_RADIUS, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active orbital flight ring
    ctx.strokeStyle = 'rgba(164, 138, 255, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([16, 10]);
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, ORBIT_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  private drawCentralCore(
    ctx: CanvasRenderingContext2D,
    state: Readonly<OrbitDefenderState>,
    reduced: boolean
  ): void {
    const healthRatio = clamp(state.coreHealth / CORE_MAX_HEALTH, 0, 1);
    const isCritical = state.coreHealth <= CORE_CRITICAL_THRESHOLD;
    const pulse = reduced ? 1 : 1 + Math.sin(state.elapsedSeconds * (isCritical ? 10 : 4)) * 0.06;

    // Outer aura
    const auraColor =
      state.coreFlashTimer > 0 || isCritical
        ? 'rgba(255, 128, 111, 0.25)'
        : healthRatio > 0.65
          ? 'rgba(183, 237, 80, 0.18)'
          : 'rgba(164, 138, 255, 0.22)';
    ctx.fillStyle = auraColor;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, CORE_RADIUS * 1.65 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Energy Pulse charge ring hugging Core perimeter
    const chargeRatio = clamp(state.pulseCharge / PULSE_COST, 0, 1);
    ctx.strokeStyle = 'rgba(164, 138, 255, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, CORE_RADIUS + 8, 0, Math.PI * 2);
    ctx.stroke();

    if (chargeRatio > 0) {
      ctx.strokeStyle = chargeRatio >= 1 ? '#b7ed50' : '#a48aff';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(
        CENTER_X,
        CENTER_Y,
        CORE_RADIUS + 8,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * chargeRatio
      );
      ctx.stroke();
    }

    // Core sphere gradient reflecting current integrity
    const coreGrad = ctx.createRadialGradient(
      CENTER_X - 6,
      CENTER_Y - 6,
      4,
      CENTER_X,
      CENTER_Y,
      CORE_RADIUS
    );
    if (state.coreFlashTimer > 0) {
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.5, '#ff806f');
      coreGrad.addColorStop(1, '#a62621');
    } else if (isCritical) {
      coreGrad.addColorStop(0, '#ffd4cd');
      coreGrad.addColorStop(0.55, '#ff806f');
      coreGrad.addColorStop(1, '#7a2021');
    } else if (healthRatio > 0.65) {
      coreGrad.addColorStop(0, '#f2ffd0');
      coreGrad.addColorStop(0.55, '#b7ed50');
      coreGrad.addColorStop(1, '#583bb8');
    } else {
      coreGrad.addColorStop(0, '#e3d8ff');
      coreGrad.addColorStop(0.55, '#a48aff');
      coreGrad.addColorStop(1, '#7955e8');
    }

    ctx.fillStyle = coreGrad;
    ctx.strokeStyle = isCritical ? '#ff806f' : '#f2ffd0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, CORE_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner core fracture lines when damaged below 70%
    if (healthRatio < 0.7) {
      ctx.strokeStyle = '#191923';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(CENTER_X - 10, CENTER_Y - 8);
      ctx.lineTo(CENTER_X + 2, CENTER_Y + 4);
      ctx.lineTo(CENTER_X + 14, CENTER_Y - 5);
      if (healthRatio < 0.4) {
        ctx.moveTo(CENTER_X - 6, CENTER_Y + 12);
        ctx.lineTo(CENTER_X + 2, CENTER_Y + 4);
      }
      ctx.stroke();
    }

    // Core numeric readout inside center
    ctx.fillStyle = '#14141b';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.ceil(state.coreHealth)}`, CENTER_X, CENTER_Y + 1);
  }

  private drawEnemies(
    ctx: CanvasRenderingContext2D,
    state: Readonly<OrbitDefenderState>
  ): void {
    for (const enemy of state.enemies) {
      if (!enemy.active) {
        continue;
      }
      this.drawSingleEnemy(ctx, enemy);
    }
  }

  private drawSingleEnemy(
    ctx: CanvasRenderingContext2D,
    enemy: Readonly<EnemyEntity>
  ): void {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    // Point radially inward toward the central Core
    ctx.rotate(enemy.angle + Math.PI);

    const flash = enemy.hitFlashTimer > 0;
    const r = enemy.radius;

    if (enemy.kind === 'scout') {
      ctx.fillStyle = flash ? '#ffffff' : '#d9483b';
      ctx.strokeStyle = '#ff806f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(-r * 0.65, -r * 0.78);
      ctx.lineTo(-r * 0.3, 0);
      ctx.lineTo(-r * 0.65, r * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (enemy.kind === 'interceptor') {
      ctx.fillStyle = flash ? '#ffffff' : '#ff806f';
      ctx.strokeStyle = '#ffd5cf';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r * 1.15, 0);
      ctx.lineTo(-r * 0.9, -r * 0.9);
      ctx.lineTo(-r * 0.45, 0);
      ctx.lineTo(-r * 0.9, r * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#b7ed50';
      ctx.beginPath();
      ctx.arc(-r * 0.35, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.kind === 'armored') {
      // Heavy hexagonal dreadnought with visible HP armor state
      ctx.fillStyle = flash ? '#ffffff' : '#31225e';
      ctx.strokeStyle = enemy.hp >= 3 ? '#ff806f' : enemy.hp === 2 ? '#a48aff' : '#ffd2cb';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Armor HP pips inside hull
      for (let pip = 0; pip < enemy.maxHp; pip++) {
        const px = (pip - 1) * 7;
        ctx.fillStyle = pip < enemy.hp ? '#ff806f' : '#1b1929';
        ctx.fillRect(px - 2.5, -3, 5, 6);
      }
    } else if (enemy.kind === 'splitter') {
      ctx.fillStyle = flash ? '#ffffff' : '#588c1a';
      ctx.strokeStyle = '#b7ed50';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Twin internal split cores
      ctx.fillStyle = '#ff806f';
      ctx.beginPath();
      ctx.arc(0, -r * 0.34, 4, 0, Math.PI * 2);
      ctx.arc(0, r * 0.34, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // mini-spark
      ctx.fillStyle = flash ? '#ffffff' : '#b7ed50';
      ctx.strokeStyle = '#ff806f';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(-r * 0.8, -r * 0.7);
      ctx.lineTo(-r * 0.8, r * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawProjectiles(
    ctx: CanvasRenderingContext2D,
    state: Readonly<OrbitDefenderState>
  ): void {
    for (const bolt of state.projectiles) {
      if (!bolt.active) {
        continue;
      }

      // Luminous radial streak trail
      ctx.strokeStyle = 'rgba(183, 237, 80, 0.45)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bolt.prevX, bolt.prevY);
      ctx.lineTo(bolt.x, bolt.y);
      ctx.stroke();

      ctx.fillStyle = '#b7ed50';
      ctx.beginPath();
      ctx.arc(bolt.x, bolt.y, bolt.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bolt.x, bolt.y, bolt.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawCraft(
    ctx: CanvasRenderingContext2D,
    state: Readonly<OrbitDefenderState>,
    reduced: boolean
  ): void {
    const { craft } = state;
    const cos = Math.cos(craft.orbitAngle);
    const sin = Math.sin(craft.orbitAngle);

    // Subtle radial targeting guide line outward from defender nose
    ctx.strokeStyle = 'rgba(183, 237, 80, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(craft.x + cos * 16, craft.y + sin * 16);
    ctx.lineTo(
      CENTER_X + cos * (SPAWN_RADIUS - 14),
      CENTER_Y + sin * (SPAWN_RADIUS - 14)
    );
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(craft.x, craft.y);
    ctx.rotate(craft.orbitAngle + Math.PI / 2);

    if (craft.invulnerableTimer > 0) {
      const pulse = Math.sin(state.elapsedSeconds * 28);
      ctx.globalAlpha = pulse > 0 ? 0.45 : 0.95;
      ctx.strokeStyle = '#a48aff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle thruster glow when orbiting
    if (!reduced && Math.abs(craft.angularVelocity) > 0.2) {
      ctx.fillStyle = 'rgba(183, 237, 80, 0.72)';
      ctx.beginPath();
      ctx.arc(0, 15, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Defender spacecraft delta hull pointing outward
    ctx.fillStyle = '#242038';
    ctx.strokeStyle = '#a48aff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(15, 12);
    ctx.lineTo(0, 6);
    ctx.lineTo(-15, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Nose emitter & cockpit core
    ctx.fillStyle = '#b7ed50';
    ctx.beginPath();
    ctx.arc(0, -4, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawShockwaves(
    ctx: CanvasRenderingContext2D,
    state: Readonly<OrbitDefenderState>
  ): void {
    for (const sw of state.shockwaves) {
      const alpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4 * alpha + 1.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    state: Readonly<OrbitDefenderState>
  ): void {
    for (const p of state.particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawStatusBadges(
    ctx: CanvasRenderingContext2D,
    state: Readonly<OrbitDefenderState>
  ): void {
    // Compact in-arena Nova Charge pill (top-left) so Energy Pulse readiness is always readable
    const charge = Math.floor(state.pulseCharge);
    const ready = charge >= PULSE_COST;

    ctx.save();
    ctx.fillStyle = ready ? 'rgba(183, 237, 80, 0.18)' : 'rgba(20, 20, 27, 0.72)';
    ctx.strokeStyle = ready ? '#b7ed50' : '#433e63';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(16, 16, 152, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ready ? '#b7ed50' : '#c6b5ff';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      ready ? 'PULSE READY [S]' : `NOVA CHARGE ${charge}%`,
      26,
      30
    );

    if (state.waveBreatherTimer > 0) {
      ctx.fillStyle = 'rgba(20, 20, 27, 0.78)';
      ctx.strokeStyle = '#a48aff';
      ctx.lineWidth = 1.5;
      ctx.fillRect(CENTER_X - 88, 22, 176, 30);
      ctx.strokeRect(CENTER_X - 88, 22, 176, 30);

      ctx.fillStyle = '#f6f5fa';
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`WAVE ${state.wave} INBOUND`, CENTER_X, 37);
    }

    ctx.restore();
  }
}
