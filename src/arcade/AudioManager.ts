import { safeReadJson, safeWriteJson } from '../utils/storage';
import { clamp } from './Collision';
import type { AudioController, AudioSettings, SynthToneOptions } from './types';

export const AUDIO_SETTINGS_STORAGE_KEY = 'maxgames:arcade-audio';

const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  volume: 0.65,
};

function isValidAudioSettings(value: unknown): value is AudioSettings {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.muted === 'boolean' &&
    typeof candidate.volume === 'number' &&
    Number.isFinite(candidate.volume)
  );
}

function normalizeAudioSettings(settings: AudioSettings): AudioSettings {
  return {
    muted: Boolean(settings.muted),
    volume: clamp(Math.round(settings.volume * 100) / 100, 0, 1),
  };
}

function getAudioContextConstructor(): (new () => AudioContext) | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as Window & {
    webkitAudioContext?: new () => AudioContext;
  };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

export class AudioManager implements AudioController {
  private settings: AudioSettings;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private readonly activeSources = new Set<AudioScheduledSourceNode>();
  private readonly supported: boolean;
  private destroyed = false;

  constructor(options?: { contextFactory?: () => AudioContext }) {
    const stored = safeReadJson<AudioSettings>(
      AUDIO_SETTINGS_STORAGE_KEY,
      DEFAULT_AUDIO_SETTINGS,
      isValidAudioSettings
    );
    this.settings = normalizeAudioSettings(stored);
    this.supported =
      Boolean(options?.contextFactory) || getAudioContextConstructor() !== null;
    this.contextFactory = options?.contextFactory;
  }

  private readonly contextFactory?: () => AudioContext;

  isSupported(): boolean {
    return this.supported;
  }

  getSettings(): Readonly<AudioSettings> {
    return this.settings;
  }

  isMuted(): boolean {
    return this.settings.muted;
  }

  getVolume(): number {
    return this.settings.volume;
  }

  unlock(): void {
    if (this.destroyed || !this.supported) {
      return;
    }

    if (!this.ctx) {
      try {
        const created = this.contextFactory
          ? this.contextFactory()
          : (() => {
              const Ctor = getAudioContextConstructor();
              return Ctor ? new Ctor() : null;
            })();
        if (!created) {
          return;
        }
        this.ctx = created;
        this.masterGain = created.createGain();
        this.syncMasterGain();
        this.masterGain.connect(created.destination);
      } catch {
        this.ctx = null;
        this.masterGain = null;
        return;
      }
    }

    if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      try {
        const result = this.ctx.resume();
        if (result && typeof result.catch === 'function') {
          result.catch(() => {});
        }
      } catch {
        // Ignore blocked audio autoplay errors cleanly.
      }
    }
  }

  setMuted(muted: boolean): AudioSettings {
    this.settings = normalizeAudioSettings({
      ...this.settings,
      muted,
    });
    this.syncMasterGain();
    if (muted) {
      this.stopActiveSounds();
    }
    safeWriteJson(AUDIO_SETTINGS_STORAGE_KEY, this.settings);
    return this.settings;
  }

  setVolume(volume: number): AudioSettings {
    this.settings = normalizeAudioSettings({
      ...this.settings,
      volume,
    });
    this.syncMasterGain();
    safeWriteJson(AUDIO_SETTINGS_STORAGE_KEY, this.settings);
    return this.settings;
  }

  playTone({
    frequency,
    endFrequency,
    durationSeconds,
    type = 'triangle',
    gain = 0.18,
    delaySeconds = 0,
  }: SynthToneOptions): void {
    if (
      this.destroyed ||
      this.settings.muted ||
      !this.ctx ||
      !this.masterGain ||
      this.ctx.state !== 'running'
    ) {
      return;
    }

    try {
      const startTime = this.ctx.currentTime + Math.max(0, delaySeconds);
      const stopTime = startTime + Math.max(0.02, durationSeconds);

      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, frequency), startTime);
      if (endFrequency !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(40, endFrequency),
          stopTime
        );
      }

      const peakGain = clamp(gain, 0.001, 1);
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, stopTime);

      osc.connect(env);
      env.connect(this.masterGain);

      this.activeSources.add(osc);
      osc.onended = () => {
        this.activeSources.delete(osc);
        osc.disconnect();
        env.disconnect();
      };

      osc.start(startTime);
      osc.stop(stopTime);
    } catch {
      // Never let Web Audio glitches crash gameplay.
    }
  }

  playSequence(notes: readonly SynthToneOptions[]): void {
    for (const note of notes) {
      this.playTone(note);
    }
  }

  playNoiseBurst(durationSeconds: number, gain = 0.2): void {
    if (
      this.destroyed ||
      this.settings.muted ||
      !this.ctx ||
      !this.masterGain ||
      this.ctx.state !== 'running'
    ) {
      return;
    }

    try {
      if (!this.noiseBuffer) {
        const length = Math.max(1, Math.floor(this.ctx.sampleRate * 0.25));
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const channel = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          // Deterministic deterministic pseudo-noise wave avoids Math.random variability
          const phase = ((i * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
          channel[i] = phase * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }

      const source = this.ctx.createBufferSource();
      source.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 380;

      const env = this.ctx.createGain();
      const startTime = this.ctx.currentTime;
      const stopTime = startTime + Math.max(0.03, durationSeconds);
      env.gain.setValueAtTime(clamp(gain, 0.001, 1), startTime);
      env.gain.exponentialRampToValueAtTime(0.0001, stopTime);

      source.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);

      this.activeSources.add(source);
      source.onended = () => {
        this.activeSources.delete(source);
        source.disconnect();
        filter.disconnect();
        env.disconnect();
      };

      source.start(startTime);
      source.stop(stopTime);
    } catch {
      // Ignore Web Audio errors cleanly.
    }
  }

  stopActiveSounds(): void {
    for (const node of this.activeSources) {
      try {
        node.stop();
      } catch {
        // Node may already have stopped.
      }
      node.disconnect();
    }
    this.activeSources.clear();
  }

  destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    this.stopActiveSounds();
    this.masterGain?.disconnect();
    this.masterGain = null;
    this.noiseBuffer = null;

    if (this.ctx) {
      const ctx = this.ctx;
      this.ctx = null;
      if (typeof ctx.close === 'function' && ctx.state !== 'closed') {
        try {
          const result = ctx.close();
          if (result && typeof result.catch === 'function') {
            result.catch(() => {});
          }
        } catch {
          // Ignore close errors.
        }
      }
    }
  }

  private syncMasterGain(): void {
    if (!this.masterGain || !this.ctx) {
      return;
    }
    const targetGain = this.settings.muted ? 0 : this.settings.volume;
    try {
      this.masterGain.gain.setValueAtTime(targetGain, this.ctx.currentTime);
    } catch {
      this.masterGain.gain.value = targetGain;
    }
  }
}
