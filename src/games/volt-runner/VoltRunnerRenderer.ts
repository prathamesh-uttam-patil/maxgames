import { clamp } from '../../arcade/Collision';
import type { ArcadeRenderer } from '../../arcade/types';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  GROUND_Y,
  HORIZON_Y,
  LANE_COUNT,
  PLAYER_Z,
} from './constants';
import { projectTrackPoint } from './VoltRunnerSimulation';
import type { EnergyNode, VoltObstacle, VoltRunnerState } from './types';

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

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

const SKYLINE_BUILDINGS_FAR = [
  { x: 18, w: 54, h: 112 },
  { x: 82, w: 46, h: 144 },
  { x: 138, w: 62, h: 98 },
  { x: 212, w: 44, h: 128 },
  { x: 268, w: 58, h: 86 },
  { x: 472, w: 56, h: 94 },
  { x: 540, w: 48, h: 136 },
  { x: 602, w: 64, h: 108 },
  { x: 678, w: 46, h: 148 },
  { x: 734, w: 52, h: 118 },
] as const;

const SKYLINE_BUILDINGS_MID = [
  { x: 30, w: 68, h: 74, accent: '#7955e8' },
  { x: 120, w: 52, h: 92, accent: '#a48aff' },
  { x: 205, w: 44, h: 64, accent: '#7955e8' },
  { x: 548, w: 50, h: 68, accent: '#a48aff' },
  { x: 616, w: 62, h: 96, accent: '#7955e8' },
  { x: 702, w: 72, h: 78, accent: '#ff806f' },
] as const;

type RenderableDepthItem =
  | { kind: 'obstacle'; z: number; entity: VoltObstacle }
  | { kind: 'cell'; z: number; entity: EnergyNode }
  | { kind: 'runner'; z: number };

export class VoltRunnerRenderer {
  private readonly drawQueue: RenderableDepthItem[] = [];

  render(renderer: ArcadeRenderer, state: Readonly<VoltRunnerState>): void {
    const ctx = renderer.getContext();
    const reduced = prefersReducedMotion();
    renderer.clear('#14141b');

    ctx.save();
    if (state.shakeTimer > 0 && !reduced) {
      const magnitude = state.shakeTimer * 12;
      const offsetX = Math.sin(state.elapsedSeconds * 58) * magnitude;
      const offsetY = Math.cos(state.elapsedSeconds * 46) * magnitude;
      ctx.translate(offsetX, offsetY);
    }

    this.drawSkyline(ctx, state, reduced);
    this.drawTrack(ctx, state);
    this.drawDepthEntities(ctx, state, reduced);
    this.drawParticles(ctx, state);

    ctx.restore();
  }

  private drawSkyline(
    ctx: CanvasRenderingContext2D,
    state: Readonly<VoltRunnerState>,
    reduced: boolean
  ): void {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 12);
    skyGrad.addColorStop(0, '#12121a');
    skyGrad.addColorStop(0.55, '#1e173a');
    skyGrad.addColorStop(1, '#31225d');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, ARENA_WIDTH, HORIZON_Y + 12);

    const laneCameraShift = reduced ? 0 : -(state.runner.lanePos - 1) * 18;

    // Far skyline parallax layer
    ctx.save();
    ctx.translate(laneCameraShift * 0.3, 0);
    for (let i = 0; i < SKYLINE_BUILDINGS_FAR.length; i++) {
      const b = SKYLINE_BUILDINGS_FAR[i]!;
      const topY = HORIZON_Y - b.h;
      ctx.fillStyle = '#191530';
      ctx.fillRect(b.x, topY, b.w, b.h + 4);

      // Subtle window strips
      ctx.fillStyle = i % 3 === 0 ? 'rgba(183, 237, 80, 0.24)' : 'rgba(164, 138, 255, 0.28)';
      for (let wy = topY + 12; wy < HORIZON_Y - 18; wy += 16) {
        ctx.fillRect(b.x + 8, wy, b.w - 16, 3);
      }
    }
    ctx.restore();

    // Horizon monorail ribbon (animated lateral pulse)
    const railY = HORIZON_Y - 30;
    ctx.fillStyle = 'rgba(121, 85, 232, 0.25)';
    ctx.fillRect(0, railY, ARENA_WIDTH, 4);
    const shuttleX = reduced
      ? 380
      : ((state.elapsedSeconds * 115) % (ARENA_WIDTH + 140)) - 70;
    ctx.fillStyle = '#b7ed50';
    ctx.fillRect(shuttleX, railY - 2, 34, 4);

    // Mid-ground parallax city silhouettes
    ctx.save();
    ctx.translate(laneCameraShift * 0.65, 0);
    for (const b of SKYLINE_BUILDINGS_MID) {
      const topY = HORIZON_Y - b.h;
      ctx.fillStyle = '#141225';
      ctx.fillRect(b.x, topY, b.w, b.h + 6);
      ctx.fillStyle = b.accent;
      ctx.fillRect(b.x, topY, b.w, 3);
    }
    ctx.restore();

    // Horizon glow line separating sky from cyber deck
    const horizonGlow = ctx.createLinearGradient(0, HORIZON_Y - 10, 0, HORIZON_Y + 18);
    horizonGlow.addColorStop(0, 'rgba(164, 138, 255, 0)');
    horizonGlow.addColorStop(0.5, 'rgba(164, 138, 255, 0.5)');
    horizonGlow.addColorStop(1, 'rgba(20, 20, 27, 0)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, HORIZON_Y - 10, ARENA_WIDTH, 28);
  }

  private drawTrack(
    ctx: CanvasRenderingContext2D,
    state: Readonly<VoltRunnerState>
  ): void {
    // Dark lower deck surrounding track
    ctx.fillStyle = '#14141b';
    ctx.fillRect(0, HORIZON_Y, ARENA_WIDTH, ARENA_HEIGHT - HORIZON_Y);

    const topLeft = projectTrackPoint(-0.55, 0, 1);
    const topRight = projectTrackPoint(2.55, 0, 1);
    const botLeft = projectTrackPoint(-0.55, 0, 0);
    const botRight = projectTrackPoint(2.55, 0, 0);

    // Track floor polygon
    const roadGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, GROUND_Y);
    roadGrad.addColorStop(0, '#1e1936');
    roadGrad.addColorStop(0.55, '#201c38');
    roadGrad.addColorStop(1, '#161524');
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(topLeft.x, HORIZON_Y);
    ctx.lineTo(topRight.x, HORIZON_Y);
    ctx.lineTo(botRight.x, ARENA_HEIGHT);
    ctx.lineTo(botLeft.x, ARENA_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Active target lane soft floor highlight
    const tL0 = projectTrackPoint(state.runner.targetLane - 0.48, 0, 1);
    const tR0 = projectTrackPoint(state.runner.targetLane + 0.48, 0, 1);
    const bL0 = projectTrackPoint(state.runner.targetLane - 0.48, 0, 0);
    const bR0 = projectTrackPoint(state.runner.targetLane + 0.48, 0, 0);
    ctx.fillStyle = 'rgba(164, 138, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(tL0.x, HORIZON_Y);
    ctx.lineTo(tR0.x, HORIZON_Y);
    ctx.lineTo(bR0.x, ARENA_HEIGHT);
    ctx.lineTo(bL0.x, ARENA_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Inner dashed lane divider lines
    ctx.strokeStyle = 'rgba(164, 138, 255, 0.32)';
    ctx.lineWidth = 2;
    for (let lane = 1; lane < LANE_COUNT; lane++) {
      const dividerPos = lane - 0.5;
      for (let seg = 0; seg < 10; seg++) {
        const z0 = clamp(1 - ((seg + state.scrollOffset) / 10), 0, 1);
        const z1 = clamp(z0 - 0.055, 0, 1);
        if (z0 <= z1) {
          continue;
        }
        const p0 = projectTrackPoint(dividerPos, 0, z0);
        const p1 = projectTrackPoint(dividerPos, 0, z1);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.groundY);
        ctx.lineTo(p1.x, p1.groundY);
        ctx.stroke();
      }
    }

    // Outer neon track rails
    ctx.strokeStyle = '#7955e8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(topLeft.x, HORIZON_Y);
    ctx.lineTo(botLeft.x, ARENA_HEIGHT);
    ctx.moveTo(topRight.x, HORIZON_Y);
    ctx.lineTo(botRight.x, ARENA_HEIGHT);
    ctx.stroke();

    // Passing roadside light pylons for speed & depth sensation
    for (let i = 0; i < 6; i++) {
      const z = (i / 6 + (1 - state.scrollOffset / 6)) % 1;
      const pL = projectTrackPoint(-0.72, 0, z);
      const pR = projectTrackPoint(2.72, 0, z);
      const pylonHeight = 36 * pL.scale;
      const pylonWidth = Math.max(2, 6 * pL.scale);

      ctx.fillStyle = 'rgba(121, 85, 232, 0.42)';
      ctx.fillRect(pL.x - pylonWidth / 2, pL.groundY - pylonHeight, pylonWidth, pylonHeight);
      ctx.fillRect(pR.x - pylonWidth / 2, pR.groundY - pylonHeight, pylonWidth, pylonHeight);

      ctx.fillStyle = '#b7ed50';
      ctx.fillRect(pL.x - pylonWidth / 2, pL.groundY - pylonHeight, pylonWidth, 3 * pL.scale + 1);
      ctx.fillRect(pR.x - pylonWidth / 2, pR.groundY - pylonHeight, pylonWidth, 3 * pR.scale + 1);
    }
  }

  private drawDepthEntities(
    ctx: CanvasRenderingContext2D,
    state: Readonly<VoltRunnerState>,
    reduced: boolean
  ): void {
    this.drawQueue.length = 0;

    for (const obs of state.obstacles) {
      if (obs.active && obs.z >= -0.05 && obs.z <= 1.02) {
        this.drawQueue.push({ kind: 'obstacle', z: obs.z, entity: obs });
      }
    }
    for (const cell of state.collectibles) {
      if (cell.active && cell.z >= -0.05 && cell.z <= 1.02) {
        this.drawQueue.push({ kind: 'cell', z: cell.z, entity: cell });
      }
    }
    this.drawQueue.push({ kind: 'runner', z: PLAYER_Z });

    // Painter's sort far-to-near (largest z first)
    this.drawQueue.sort((a, b) => b.z - a.z);

    for (const item of this.drawQueue) {
      if (item.kind === 'obstacle') {
        this.drawObstacle(ctx, item.entity);
      } else if (item.kind === 'cell') {
        this.drawCollectible(ctx, item.entity, reduced);
      } else {
        this.drawRunner(ctx, state, reduced);
      }
    }
  }

  private drawObstacle(ctx: CanvasRenderingContext2D, obs: Readonly<VoltObstacle>): void {
    const leftEdge = projectTrackPoint(obs.lane - 0.42, 0, obs.z);
    const rightEdge = projectTrackPoint(obs.lane + 0.42, 0, obs.z);
    const center = projectTrackPoint(obs.lane, 0, obs.z);
    const width = Math.max(12, rightEdge.x - leftEdge.x);
    const x = center.x - width / 2;
    const scale = center.scale;
    const alpha = clamp((1.05 - obs.z) * 4.5, 0.25, 1);

    ctx.save();
    ctx.globalAlpha = alpha;

    if (obs.kind === 'ground-barrier') {
      const h = (obs.topY - obs.bottomY) * scale;
      const topY = center.groundY - h;

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.fillRect(x + 2, center.groundY - 3 * scale, width - 4, 6 * scale);

      // Coral hurdle chassis
      ctx.fillStyle = '#8b2421';
      ctx.fillRect(x, topY, width, h);
      ctx.strokeStyle = '#ff806f';
      ctx.lineWidth = Math.max(1.5, 2.5 * scale);
      ctx.strokeRect(x, topY, width, h);

      // Luminous top jump-edge bar + upward arrow hints
      ctx.fillStyle = '#ff806f';
      ctx.fillRect(x + 2, topY, width - 4, Math.max(3, 8 * scale));
      ctx.fillStyle = '#ffd5cf';
      ctx.fillRect(x + width * 0.2, topY + h * 0.48, width * 0.6, Math.max(2, 4 * scale));
    } else if (obs.kind === 'overhead-beam') {
      const bottomScreenY = center.groundY - obs.bottomY * scale;
      const topScreenY = center.groundY - obs.topY * scale;
      const beamHeight = Math.max(12, (obs.topY - obs.bottomY) * scale * 0.56);
      const beamY = bottomScreenY - beamHeight;
      const strutWidth = Math.max(3, 8 * scale);

      // Clear ground clearance shadow zone directly underneath gantry
      ctx.fillStyle = 'rgba(10, 10, 16, 0.58)';
      ctx.fillRect(x + strutWidth, center.groundY - 4 * scale, width - strutWidth * 2, 8 * scale);

      // Side vertical stanchions
      ctx.fillStyle = '#473688';
      ctx.fillRect(x, topScreenY, strutWidth, center.groundY - topScreenY);
      ctx.fillRect(x + width - strutWidth, topScreenY, strutWidth, center.groundY - topScreenY);

      // Suspended laser gantry housing
      ctx.fillStyle = '#332463';
      ctx.fillRect(x - 2, beamY, width + 4, beamHeight);
      ctx.strokeStyle = '#ff806f';
      ctx.lineWidth = Math.max(1.5, 2.5 * scale);
      ctx.strokeRect(x - 2, beamY, width + 4, beamHeight);

      // Bottom crimson clearance warning bar
      ctx.fillStyle = '#ff806f';
      ctx.fillRect(x + 2, bottomScreenY - Math.max(3, 7 * scale), width - 4, Math.max(3, 7 * scale));
      ctx.fillStyle = '#b7ed50';
      ctx.fillRect(center.x - width * 0.16, beamY + beamHeight * 0.35, width * 0.32, Math.max(2, 4 * scale));
    } else {
      // Full-height lane pylon (must switch lanes)
      const pylonWidth = width * 0.78;
      const px = center.x - pylonWidth / 2;
      const h = obs.topY * scale;
      const topY = center.groundY - h;

      ctx.fillStyle = '#251c48';
      ctx.fillRect(px, topY, pylonWidth, h);
      ctx.strokeStyle = '#ff806f';
      ctx.lineWidth = Math.max(1.5, 2.6 * scale);
      ctx.strokeRect(px, topY, pylonWidth, h);

      // Vertical neon hazard stripe
      ctx.fillStyle = '#ff806f';
      ctx.fillRect(center.x - Math.max(2, 4 * scale), topY + 6 * scale, Math.max(4, 8 * scale), h - 12 * scale);
    }

    ctx.restore();
  }

  private drawCollectible(
    ctx: CanvasRenderingContext2D,
    cell: Readonly<EnergyNode>,
    reduced: boolean
  ): void {
    const bob = reduced ? 0 : Math.sin(cell.pulsePhase) * 4;
    const p = projectTrackPoint(cell.lane, cell.yHeight + bob, cell.z);
    const ground = projectTrackPoint(cell.lane, 0, cell.z);
    const r = Math.max(5, 16 * p.scale);

    ctx.save();
    ctx.globalAlpha = clamp((1.04 - cell.z) * 4.5, 0.3, 1);

    // Subtle ground beacon dot beneath cell so elevated arcs read clearly
    ctx.fillStyle = 'rgba(183, 237, 80, 0.32)';
    ctx.beginPath();
    ctx.ellipse(ground.x, ground.groundY, r * 0.7, Math.max(2, r * 0.24), 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer halo
    ctx.fillStyle = 'rgba(183, 237, 80, 0.22)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Diamond volt crystal
    ctx.fillStyle = '#b7ed50';
    ctx.strokeStyle = '#f2ffd0';
    ctx.lineWidth = Math.max(1.2, 2 * p.scale);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - r);
    ctx.lineTo(p.x + r * 0.8, p.y);
    ctx.lineTo(p.x, p.y + r);
    ctx.lineTo(p.x - r * 0.8, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#191923';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.28, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawRunner(
    ctx: CanvasRenderingContext2D,
    state: Readonly<VoltRunnerState>,
    reduced: boolean
  ): void {
    const { runner } = state;
    const baseProj = projectTrackPoint(runner.lanePos, 0, PLAYER_Z);
    const bodyProj = projectTrackPoint(runner.lanePos, runner.yHeight, PLAYER_Z);
    const scale = bodyProj.scale;
    const isSliding = runner.slideTimer > 0 && runner.isGrounded;
    const isAirborne = !runner.isGrounded;

    // Ground shadow scales inversely with jump height for crisp landing feedback
    const shadowScale = clamp(1 - runner.yHeight / 170, 0.42, 1);
    ctx.save();
    ctx.fillStyle = 'rgba(6, 6, 12, 0.72)';
    ctx.beginPath();
    ctx.ellipse(
      baseProj.x,
      baseProj.groundY + 3,
      36 * scale * shadowScale,
      10 * scale * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Blink softly during post-collision invulnerability
    if (runner.invulnerableTimer > 0) {
      const pulse = Math.sin(state.elapsedSeconds * 26);
      ctx.globalAlpha = pulse > 0 ? 0.42 : 0.92;
      ctx.strokeStyle = '#a48aff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(
        bodyProj.x,
        bodyProj.y - (isSliding ? 18 : 38) * scale,
        36 * scale,
        (isSliding ? 24 : 46) * scale,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }

    const leanTilt = (runner.targetLane - runner.lanePos) * 0.28;
    ctx.translate(bodyProj.x, bodyProj.y);
    ctx.rotate(leanTilt);

    if (isSliding) {
      // Low aerodynamic crouch slide silhouette
      ctx.fillStyle = 'rgba(183, 237, 80, 0.7)';
      ctx.beginPath();
      ctx.moveTo(-24 * scale, -8 * scale);
      ctx.lineTo(-48 * scale, -18 * scale);
      ctx.lineTo(-20 * scale, -24 * scale);
      ctx.closePath();
      ctx.fill();

      // Forward sliding legs & torso
      ctx.strokeStyle = '#f6f5fa';
      ctx.lineWidth = 8 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12 * scale, -14 * scale);
      ctx.lineTo(24 * scale, -6 * scale);
      ctx.stroke();

      ctx.fillStyle = '#7955e8';
      ctx.strokeStyle = '#c6b5ff';
      ctx.lineWidth = 2;
      traceRoundedRect(ctx, -22 * scale, -29 * scale, 32 * scale, 18 * scale, 7 * scale);
      ctx.fill();
      ctx.stroke();

      // Visor helmet tucked low
      ctx.fillStyle = '#20202a';
      ctx.strokeStyle = '#a48aff';
      ctx.beginPath();
      ctx.arc(6 * scale, -25 * scale, 11 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b7ed50';
      ctx.fillRect(2 * scale, -27 * scale, 12 * scale, 4 * scale);
    } else {
      const stride = reduced || isAirborne ? 0.75 : Math.sin(runner.stridePhase);
      const lift = isAirborne ? 6 * scale : Math.abs(stride) * 3 * scale;

      // Energy cape/scarf trail
      ctx.fillStyle = isAirborne ? '#b7ed50' : 'rgba(164, 138, 255, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-8 * scale, (-52 - lift * 0.4) * scale);
      ctx.lineTo(-34 * scale, (-36 - stride * 5) * scale);
      ctx.lineTo(-14 * scale, -28 * scale);
      ctx.closePath();
      ctx.fill();

      // Legs (running stride vs tucked jump)
      ctx.lineCap = 'round';
      ctx.lineWidth = 7 * scale;
      if (isAirborne) {
        ctx.strokeStyle = '#f6f5fa';
        ctx.beginPath();
        ctx.moveTo(-6 * scale, -26 * scale);
        ctx.lineTo(-18 * scale, -8 * scale);
        ctx.stroke();

        ctx.strokeStyle = '#b7ed50';
        ctx.beginPath();
        ctx.moveTo(8 * scale, -26 * scale);
        ctx.lineTo(18 * scale, -14 * scale);
        ctx.lineTo(10 * scale, -2 * scale);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#f6f5fa';
        ctx.beginPath();
        ctx.moveTo(-6 * scale, -26 * scale);
        ctx.lineTo((-10 - stride * 8) * scale, (-4 - Math.max(0, stride) * 6) * scale);
        ctx.stroke();

        ctx.strokeStyle = '#b7ed50';
        ctx.beginPath();
        ctx.moveTo(6 * scale, -26 * scale);
        ctx.lineTo((10 + stride * 8) * scale, (-4 - Math.max(0, -stride) * 6) * scale);
        ctx.stroke();
      }

      // Armored cyber-runner torso
      ctx.fillStyle = '#7955e8';
      ctx.strokeStyle = '#c6b5ff';
      ctx.lineWidth = 2;
      traceRoundedRect(
        ctx,
        -14 * scale,
        (-56 - lift * 0.4) * scale,
        28 * scale,
        32 * scale,
        7 * scale
      );
      ctx.fill();
      ctx.stroke();

      // Core charge strip
      ctx.fillStyle = '#b7ed50';
      ctx.fillRect(-3 * scale, (-49 - lift * 0.4) * scale, 6 * scale, 18 * scale);

      // Helmet & visor
      ctx.fillStyle = '#20202a';
      ctx.strokeStyle = '#a48aff';
      ctx.beginPath();
      ctx.arc(0, (-66 - lift * 0.5) * scale, 12 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#b7ed50';
      ctx.fillRect(-7 * scale, (-69 - lift * 0.5) * scale, 14 * scale, 4.5 * scale);
    }

    ctx.restore();
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    state: Readonly<VoltRunnerState>
  ): void {
    for (const p of state.particles) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}
