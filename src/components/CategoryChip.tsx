export interface CategoryChipProps {
  label: string;
  isSelected: boolean;
  onClick: () => void;
}

export function CategoryChip({ label, isSelected, onClick }: CategoryChipProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onClick}
      className={`inline-flex shrink-0 items-center rounded-full border px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
        isSelected
          ? 'border-accent bg-accent text-on-accent'
          : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-subtle'
      }`}
    >
      {label}
    </button>
  );
}
