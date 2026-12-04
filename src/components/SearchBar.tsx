import { Search, X } from 'lucide-react';

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  inputId?: string;
  placeholder?: string;
}

export function SearchBar({
  value,
  onChange,
  onClear,
  inputId = 'discovery-search',
  placeholder = 'Search games by title…',
}: SearchBarProps) {
  return (
    <div role="search" className="relative w-full">
      <label htmlFor={inputId} className="sr-only">
        Search games by title
      </label>
      <Search
        className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink-muted"
        aria-hidden="true"
      />
      <input
        id={inputId}
        name="game-search"
        type="search"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-line-strong bg-surface py-3 pr-11 pl-11 text-sm font-medium text-ink placeholder:text-ink-muted transition-colors hover:border-accent focus:border-accent"
      />
      {value.length > 0 ? (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="absolute top-1/2 right-2.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
