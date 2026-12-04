import { CATEGORY_FILTER_OPTIONS, type CategoryFilterValue } from '../data/categories';
import { CategoryChip } from './CategoryChip';
import { SearchBar } from './SearchBar';

export interface CategorySectionProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchClear: () => void;
  selectedCategory: CategoryFilterValue;
  onSelectCategory: (category: CategoryFilterValue) => void;
}

export function CategorySection({
  searchQuery,
  onSearchChange,
  onSearchClear,
  selectedCategory,
  onSelectCategory,
}: CategorySectionProps) {
  return (
    <section
      id="discover-catalogue"
      aria-labelledby="discover-heading"
      className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--elevation-card)] sm:p-6"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <h2 id="discover-heading" className="text-xl font-extrabold text-ink sm:text-2xl">
            Browse by genre or search
          </h2>
          <p className="text-sm text-ink-muted">
            Pick a category or jump straight to a title across the MaxGames collection.
          </p>
        </div>

        <div className="w-full md:max-w-xs lg:max-w-sm">
          <SearchBar
            value={searchQuery}
            onChange={onSearchChange}
            onClear={onSearchClear}
          />
        </div>
      </div>

      <div
        role="group"
        aria-label="Game categories"
        className="mt-5 flex flex-wrap items-center gap-2"
      >
        {CATEGORY_FILTER_OPTIONS.map((option) => (
          <CategoryChip
            key={option.value}
            label={option.label}
            isSelected={selectedCategory === option.value}
            onClick={() => onSelectCategory(option.value)}
          />
        ))}
      </div>
    </section>
  );
}
