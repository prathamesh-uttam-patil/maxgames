import type { AudioController } from '../../arcade/types';

const PULSE_NOTES_HZ = [130.81, 130.81, 164.81, 146.83, 130.81, 196, 164.81, 146.83] as const;

export class VoltRunnerAudio {
  private readonly audio: AudioController;
  private beatTimer = 0;
  private beatStep = 0;

  constructor(audio: AudioController) {
    this.audio = audio;
  }

  resetMusicClock(): void {
    this.beatTimer = 0;
    this.beatStep = 0;
  }

  playStart(): void {
    this.resetMusicClock();
    this.audio.playSequence([
      { frequency: 293.66, durationSeconds: 0.07, type: 'triangle', gain: 0.13, delaySeconds: 0 },
      { frequency: 369.99, durationSeconds: 0.07, type: 'triangle', gain: 0.14, delaySeconds: 0.055 },
      { frequency: 587.33, durationSeconds: 0.15, type: 'sine', gain: 0.14, delaySeconds: 0.11 },
    ]);
  }

  playLaneSwitch(): void {
    this.audio.playTone({
      frequency: 320,
      endFrequency: 410,
      durationSeconds: 0.045,
      type: 'triangle',
      gain: 0.065,
    });
  }

  playJump(): void {
    this.audio.playTone({
      frequency: 240,
      endFrequency: 560,
      durationSeconds: 0.13,
      type: 'triangle',
      gain: 0.14,
    });
  }

  playSlide(): void {
    this.audio.playNoiseBurst(0.08, 0.1);
    this.audio.playTone({
      frequency: 260,
      endFrequency: 130,
      durationSeconds: 0.1,
      type: 'sine',
      gain: 0.1,
    });
  }

  playPickup(combo: number): void {
    const boost = Math.min(4, Math.max(0, combo - 1)) * 70;
    this.audio.playSequence([
      {
        frequency: 540 + boost,
        endFrequency: 820 + boost,
        durationSeconds: 0.08,
        type: 'sine',
        gain: 0.15,
        delaySeconds: 0,
      },
      {
        frequency: 840 + boost,
        durationSeconds: 0.07,
        type: 'triangle',
        gain: 0.1,
        delaySeconds: 0.045,
      },
    ]);
  }

  playCollision(): void {
    this.audio.playNoiseBurst(0.16, 0.22);
    this.audio.playTone({
      frequency: 180,
      endFrequency: 62,
      durationSeconds: 0.18,
      type: 'sawtooth',
      gain: 0.19,
    });
  }

  playTierUp(): void {
    this.audio.playSequence([
      { frequency: 440, durationSeconds: 0.07, type: 'triangle', gain: 0.12, delaySeconds: 0 },
      { frequency: 659.25, durationSeconds: 0.13, type: 'sine', gain: 0.13, delaySeconds: 0.06 },
    ]);
  }

  playGameOver(): void {
    this.audio.playNoiseBurst(0.2, 0.22);
    this.audio.playSequence([
      { frequency: 329.63, durationSeconds: 0.14, type: 'sawtooth', gain: 0.13, delaySeconds: 0 },
      { frequency: 246.94, durationSeconds: 0.16, type: 'sawtooth', gain: 0.13, delaySeconds: 0.11 },
      { frequency: 146.83, endFrequency: 92, durationSeconds: 0.3, type: 'triangle', gain: 0.16, delaySeconds: 0.22 },
    ]);
  }

  tickMusic(dtSeconds: number, tier: number): void {
    if (this.audio.isMuted() || !this.audio.isSupported()) {
      return;
    }

    const stepInterval = Math.max(0.15, 0.26 - (tier - 1) * 0.015);
    this.beatTimer += dtSeconds;
    if (this.beatTimer < stepInterval) {
      return;
    }

    this.beatTimer -= stepInterval;
    const freq = PULSE_NOTES_HZ[this.beatStep % PULSE_NOTES_HZ.length] ?? 130.81;
    this.beatStep += 1;

    this.audio.playTone({
      frequency: freq,
      durationSeconds: stepInterval * 0.62,
      type: 'triangle',
      gain: 0.045,
    });
  }
}
