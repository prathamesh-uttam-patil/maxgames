import type { AudioController } from '../../arcade/types';
import type { EnemyArchetype } from './types';

export class OrbitDefenderAudio {
  private readonly audio: AudioController;

  constructor(audio: AudioController) {
    this.audio = audio;
  }

  playStart(): void {
    this.audio.playSequence([
      { frequency: 261.63, durationSeconds: 0.07, type: 'triangle', gain: 0.12, delaySeconds: 0 },
      { frequency: 392.0, durationSeconds: 0.08, type: 'triangle', gain: 0.13, delaySeconds: 0.06 },
      { frequency: 523.25, durationSeconds: 0.15, type: 'sine', gain: 0.14, delaySeconds: 0.12 },
    ]);
  }

  playFire(): void {
    this.audio.playTone({
      frequency: 560,
      endFrequency: 310,
      durationSeconds: 0.065,
      type: 'triangle',
      gain: 0.085,
    });
  }

  playEnemySpawn(): void {
    this.audio.playTone({
      frequency: 170,
      endFrequency: 240,
      durationSeconds: 0.07,
      type: 'sine',
      gain: 0.045,
    });
  }

  playArmorDamage(): void {
    this.audio.playTone({
      frequency: 240,
      endFrequency: 140,
      durationSeconds: 0.07,
      type: 'square',
      gain: 0.08,
    });
  }

  playEnemyDestroy(kind: EnemyArchetype | 'combo', combo = 1): void {
    const pitchBoost = Math.min(4, Math.max(0, combo - 1)) * 55;
    const base = kind === 'armored' ? 320 : 480;
    this.audio.playSequence([
      {
        frequency: base + pitchBoost,
        endFrequency: base + 240 + pitchBoost,
        durationSeconds: 0.075,
        type: 'triangle',
        gain: 0.12,
        delaySeconds: 0,
      },
      {
        frequency: base + 290 + pitchBoost,
        durationSeconds: 0.065,
        type: 'sine',
        gain: 0.08,
        delaySeconds: 0.035,
      },
    ]);
  }

  playCoreDamage(): void {
    this.audio.playNoiseBurst(0.18, 0.24);
    this.audio.playTone({
      frequency: 155,
      endFrequency: 56,
      durationSeconds: 0.22,
      type: 'sawtooth',
      gain: 0.2,
    });
  }

  playCoreCritical(): void {
    this.audio.playSequence([
      { frequency: 220, durationSeconds: 0.09, type: 'sawtooth', gain: 0.11, delaySeconds: 0 },
      { frequency: 196, durationSeconds: 0.12, type: 'sawtooth', gain: 0.11, delaySeconds: 0.11 },
    ]);
  }

  playPulse(): void {
    this.audio.playNoiseBurst(0.16, 0.16);
    this.audio.playSequence([
      { frequency: 220, endFrequency: 660, durationSeconds: 0.16, type: 'triangle', gain: 0.16, delaySeconds: 0 },
      { frequency: 660, endFrequency: 330, durationSeconds: 0.2, type: 'sine', gain: 0.14, delaySeconds: 0.09 },
    ]);
  }

  playWaveComplete(): void {
    this.audio.playSequence([
      { frequency: 392.0, durationSeconds: 0.08, type: 'triangle', gain: 0.12, delaySeconds: 0 },
      { frequency: 493.88, durationSeconds: 0.08, type: 'triangle', gain: 0.13, delaySeconds: 0.07 },
      { frequency: 587.33, durationSeconds: 0.09, type: 'triangle', gain: 0.14, delaySeconds: 0.14 },
      { frequency: 783.99, durationSeconds: 0.2, type: 'sine', gain: 0.15, delaySeconds: 0.21 },
    ]);
  }

  playGameOver(): void {
    this.audio.playNoiseBurst(0.24, 0.22);
    this.audio.playSequence([
      { frequency: 329.63, durationSeconds: 0.15, type: 'sawtooth', gain: 0.14, delaySeconds: 0 },
      { frequency: 246.94, durationSeconds: 0.18, type: 'sawtooth', gain: 0.14, delaySeconds: 0.12 },
      { frequency: 138.59, endFrequency: 82, durationSeconds: 0.34, type: 'triangle', gain: 0.18, delaySeconds: 0.24 },
    ]);
  }
}
