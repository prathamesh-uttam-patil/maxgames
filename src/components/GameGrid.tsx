import type { Game } from '../types/game';
import { GameCard } from './GameCard';

export interface GameGridProps {
  games: readonly Game[];
  favoriteIds: ReadonlySet<string>;
  onToggleFavorite: (id: string) => void;
  columns?: 2 | 3 | 4;
  showAddedDate?: boolean;
}

const GRID_COLUMNS: Record<NonNullable<GameGridProps['columns']>, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

export function GameGrid({
  games,
  favoriteIds,
  onToggleFavorite,
  columns = 4,
  showAddedDate = false,
}: GameGridProps) {
  return (
    <div className={`grid gap-5 ${GRID_COLUMNS[columns]}`}>
      {games.map((game) => (
        <GameCard
          key={game.id}
          game={game}
          isFavorite={favoriteIds.has(game.id)}
          onToggleFavorite={onToggleFavorite}
          showAddedDate={showAddedDate}
        />
      ))}
    </div>
  );
}
