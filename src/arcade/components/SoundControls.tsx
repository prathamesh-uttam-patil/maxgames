import { Volume2, VolumeX } from 'lucide-react';
import type { AudioSettings } from '../types';

export interface SoundControlsProps {
  audio: AudioSettings;
  onMuteToggle: () => void;
  onVolumeChange: (volume: number) => void;
}

export function SoundControls({
  audio,
  onMuteToggle,
  onVolumeChange,
}: SoundControlsProps) {
  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-[#343440] bg-[#282834] px-2 py-1 sm:gap-2 sm:px-3 sm:py-1.5">
      <button
        type="button"
        onClick={onMuteToggle}
        aria-pressed={audio.muted}
        aria-label={audio.muted ? 'Unmute audio' : 'Mute audio'}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#f6f5fa] hover:bg-[#343440]"
      >
        {audio.muted ? (
          <VolumeX className="h-4 w-4 text-coral" aria-hidden="true" />
        ) : (
          <Volume2 className="h-4 w-4 text-[#a48aff]" aria-hidden="true" />
        )}
      </button>
      <label className="flex items-center gap-2 text-xs text-[#a5a4b5]">
        <span className="sr-only">Master volume</span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={audio.muted ? 0 : Math.round(audio.volume * 100)}
          onChange={(event) => onVolumeChange(Number(event.target.value) / 100)}
          aria-label="Master volume"
          className="w-16 accent-[#a48aff] sm:w-20"
        />
      </label>
    </div>
  );
}
