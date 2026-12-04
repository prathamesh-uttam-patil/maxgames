import { useEffect } from 'react';

const DEFAULT_DESCRIPTION =
  'MaxGames — Discover great browser games. Clean editorial discovery with curated collections and honest previews.';

/**
 * Synchronizes `document.title` and `<meta name="description">` for the active route.
 */
export function usePageMeta(title: string, description: string = DEFAULT_DESCRIPTION): void {
  useEffect(() => {
    document.title = title;

    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute('content', description);
    }
  }, [title, description]);
}
