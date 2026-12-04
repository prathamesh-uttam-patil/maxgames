import type { GameCategory } from '../types/game';

export type CategoryFilterValue = 'All' | GameCategory;

export const GAME_CATEGORIES: readonly GameCategory[] = [
  'Action',
  'Adventure',
  'Puzzle',
  'Racing',
  'Sports',
  'Arcade',
  'Strategy',
  'Casual',
] as const;

export const CATEGORY_FILTER_OPTIONS: readonly {
  value: CategoryFilterValue;
  label: string;
}[] = [
  { value: 'All', label: 'All Categories' },
  ...GAME_CATEGORIES.map((category) => ({ value: category, label: category })),
];
