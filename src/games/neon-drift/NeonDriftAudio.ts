import type { AudioController } from '../../arcade/types';

const BASS_PATTERN_HZ = [110, 110, 146.83, 130.81, 110, 110, 164.81, 146.83] as const;

export class NeonDriftAudio {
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
      { frequency: 261.63, durationSeconds: 0.08, type: 'triangle', gain: 0.14, delaySeconds: 0 },
      { frequency: 329.63, durationSeconds: 0.08, type: 'triangle', gain: 0.15, delaySeconds: 0.06 },
      { frequency: 523.25, durationSeconds: 0.16, type: 'sawtooth', gain: 0.12, delaySeconds: 0.12 },
    ]);
  }

  playPickup(combo: number): void {
    const pitchBoost = Math.min(4, Math.max(0, combo - 1)) * 65;
    this.audio.playSequence([
      {
        frequency: 520 + pitchBoost,
        endFrequency: 760 + pitchBoost,
        durationSeconds: 0.09,
        type: 'sine',
        gain: 0.16,
        delaySeconds: 0,
      },
      {
        frequency: 780 + pitchBoost,
        durationSeconds: 0.08,
        type: 'triangle',
        gain: 0.11,
        delaySeconds: 0.05,
      },
    ]);
  }

  playCollision(): void {
    this.audio.playNoiseBurst(0.16, 0.22);
    this.audio.playTone({
      frequency: 170,
      endFrequency: 58,
      durationSeconds: 0.19,
      type: 'sawtooth',
      gain: 0.2,
    });
  }

  playLevelUp(): void {
    this.audio.playSequence([
      { frequency: 440, durationSeconds: 0.08, type: 'triangle', gain: 0.12, delaySeconds: 0 },
      { frequency: 659.25, durationSeconds: 0.14, type: 'triangle', gain: 0.14, delaySeconds: 0.07 },
    ]);
  }

  playGameOver(): void {
    this.audio.playNoiseBurst(0.22, 0.22);
    this.audio.playSequence([
      { frequency: 329.63, durationSeconds: 0.15, type: 'sawtooth', gain: 0.14, delaySeconds: 0 },
      { frequency: 246.94, durationSeconds: 0.18, type: 'sawtooth', gain: 0.14, delaySeconds: 0.12 },
      { frequency: 164.81, endFrequency: 98, durationSeconds: 0.34, type: 'triangle', gain: 0.18, delaySeconds: 0.24 },
    ]);
  }

  tickMusic(dtSeconds: number, level: number): void {
    if (this.audio.isMuted() || !this.audio.isSupported()) {
      return;
    }

    const stepInterval = Math.max(0.16, 0.28 - (level - 1) * 0.015);
    this.beatTimer += dtSeconds;
    if (this.beatTimer < stepInterval) {
      return;
    }

    this.beatTimer -= stepInterval;
    const noteHz = BASS_PATTERN_HZ[this.beatStep % BASS_PATTERN_HZ.length] ?? 110;
    this.beatStep += 1;

    this.audio.playTone({
      frequency: noteHz,
      durationSeconds: stepInterval * 0.65,
      type: 'triangle',
      gain: 0.055,
    });
  }
}
