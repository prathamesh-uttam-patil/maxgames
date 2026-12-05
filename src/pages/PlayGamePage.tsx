import { ArrowLeft, Gamepad2 } from 'lucide-react';
import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { GameHost } from '../arcade/components/GameHost';
import {
  getRegisteredManifest,
  loadRegisteredGame,
} from '../arcade/GameRegistry';
import { EmptyState } from '../components/EmptyState';
import { GAMES_CATALOGUE } from '../data/games';
import { usePageMeta } from '../hooks/usePageMeta';
import { getGameBySlug, isGamePlayable } from '../utils/catalogue';

export function PlayGamePage() {
  const { slug } = useParams<{ slug: string }>();
  const game = getGameBySlug(GAMES_CATALOGUE, slug);
  const playable = Boolean(game && isGamePlayable(game));
  const entryPath = game?.playableIntegration?.entryPath;
  const manifest =
    playable && entryPath ? getRegisteredManifest(entryPath) : undefined;

  usePageMeta(
    playable && manifest
      ? `Play ${manifest.title} | MaxGames`
      : 'Game Not Playable | MaxGames',
    playable && manifest
      ? `${manifest.title} — ${manifest.tagline}`
      : 'This title is not currently hosted as a playable runtime on MaxGames.'
  );

  const loadDefinition = useCallback(async () => {
    const loaded = await loadRegisteredGame(entryPath);
    if (!loaded) {
      throw new Error(`No runtime module registered for “${slug ?? ''}”.`);
    }
    return loaded;
  }, [entryPath, slug]);

  if (!game) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-accent no-underline hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Discover
        </Link>

        <EmptyState
          title="Playable game not found"
          description={
            slug
              ? `No game with slug “${slug}” was found in the MaxGames catalogue.`
              : 'No game identifier was provided in the launch URL.'
          }
          actionLabel="Browse Games"
          actionTo="/"
          icon={<Gamepad2 className="h-6 w-6" aria-hidden="true" />}
          headingLevel="h1"
        />
      </div>
    );
  }

  if (!playable || !manifest) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          to={`/games/${game.slug}`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-accent no-underline hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to {game.title}
        </Link>

        <EmptyState
          title={`${game.title} is a Catalogue Preview`}
          description="Only verified MaxGames Originals with a registered runtime module can be launched directly. View details for artwork provenance and controls."
          actionLabel="View Game Details"
          actionTo={`/games/${game.slug}`}
          icon={<Gamepad2 className="h-6 w-6" aria-hidden="true" />}
          headingLevel="h1"
        />
      </div>
    );
  }

  return (
    <GameHost
      manifest={manifest}
      loadDefinition={loadDefinition}
      backTo={`/games/${game.slug}`}
    />
  );
}

export default PlayGamePage;
