import type { AudioController } from '../../arcade/types';
import type { PowerUpKind } from './types';

export class PrismBreakerAudio {
  private readonly audio: AudioController;

  constructor(audio: AudioController) {
    this.audio = audio;
  }

  playStart(): void {
    this.audio.playSequence([
      { frequency: 329.63, durationSeconds: 0.07, type: 'triangle', gain: 0.12, delaySeconds: 0 },
      { frequency: 440, durationSeconds: 0.08, type: 'triangle', gain: 0.13, delaySeconds: 0.05 },
      { frequency: 659.25, durationSeconds: 0.14, type: 'sine', gain: 0.14, delaySeconds: 0.11 },
    ]);
  }

  playLaunch(): void {
    this.audio.playTone({
      frequency: 280,
      endFrequency: 560,
      durationSeconds: 0.09,
      type: 'triangle',
      gain: 0.13,
    });
  }

  playPaddleHit(): void {
    this.audio.playTone({
      frequency: 220,
      endFrequency: 310,
      durationSeconds: 0.07,
      type: 'triangle',
      gain: 0.13,
    });
  }

  playWallHit(): void {
    this.audio.playTone({
      frequency: 420,
      durationSeconds: 0.035,
      type: 'sine',
      gain: 0.055,
    });
  }

  playBrickHit(hpRemaining: number, combo: number): void {
    if (hpRemaining > 0) {
      this.audio.playTone({
        frequency: 250 + Math.min(4, combo) * 20,
        endFrequency: 190,
        durationSeconds: 0.055,
        type: 'square',
        gain: 0.07,
      });
      return;
    }

    const pitchBoost = Math.min(5, Math.max(0, combo - 1)) * 65;
    this.audio.playSequence([
      {
        frequency: 520 + pitchBoost,
        endFrequency: 780 + pitchBoost,
        durationSeconds: 0.07,
        type: 'sine',
        gain: 0.13,
        delaySeconds: 0,
      },
      {
        frequency: 860 + pitchBoost,
        durationSeconds: 0.06,
        type: 'triangle',
        gain: 0.08,
        delaySeconds: 0.03,
      },
    ]);
  }

  playPowerUp(kind: PowerUpKind): void {
    const base =
      kind === 'wide-paddle'
        ? 440
        : kind === 'multi-ball'
          ? 523.25
          : kind === 'slow-motion'
            ? 392
            : 587.33;

    this.audio.playSequence([
      { frequency: base, durationSeconds: 0.07, type: 'triangle', gain: 0.14, delaySeconds: 0 },
      { frequency: base * 1.25, durationSeconds: 0.08, type: 'triangle', gain: 0.14, delaySeconds: 0.055 },
      { frequency: base * 1.5, durationSeconds: 0.12, type: 'sine', gain: 0.15, delaySeconds: 0.11 },
    ]);
  }

  playPrismBurst(): void {
    this.audio.playNoiseBurst(0.14, 0.18);
    this.audio.playSequence([
      { frequency: 740, endFrequency: 1120, durationSeconds: 0.11, type: 'sawtooth', gain: 0.1, delaySeconds: 0 },
      { frequency: 987.77, durationSeconds: 0.14, type: 'triangle', gain: 0.12, delaySeconds: 0.04 },
    ]);
  }

  playLifeLost(): void {
    this.audio.playNoiseBurst(0.14, 0.16);
    this.audio.playSequence([
      { frequency: 310, endFrequency: 210, durationSeconds: 0.12, type: 'sawtooth', gain: 0.14, delaySeconds: 0 },
      { frequency: 190, endFrequency: 110, durationSeconds: 0.18, type: 'triangle', gain: 0.16, delaySeconds: 0.1 },
    ]);
  }

  playLevelComplete(): void {
    this.audio.playSequence([
      { frequency: 440, durationSeconds: 0.08, type: 'triangle', gain: 0.13, delaySeconds: 0 },
      { frequency: 554.37, durationSeconds: 0.08, type: 'triangle', gain: 0.14, delaySeconds: 0.07 },
      { frequency: 659.25, durationSeconds: 0.09, type: 'triangle', gain: 0.15, delaySeconds: 0.14 },
      { frequency: 880, durationSeconds: 0.22, type: 'sine', gain: 0.16, delaySeconds: 0.21 },
    ]);
  }

  playGameOver(): void {
    this.audio.playNoiseBurst(0.22, 0.2);
    this.audio.playSequence([
      { frequency: 349.23, durationSeconds: 0.14, type: 'sawtooth', gain: 0.13, delaySeconds: 0 },
      { frequency: 261.63, durationSeconds: 0.16, type: 'sawtooth', gain: 0.13, delaySeconds: 0.12 },
      { frequency: 174.61, endFrequency: 98, durationSeconds: 0.3, type: 'triangle', gain: 0.16, delaySeconds: 0.24 },
    ]);
  }
}
