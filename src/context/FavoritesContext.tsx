import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  FAVORITES_STORAGE_KEY,
  FavoritesContext,
  isValidCatalogueGameId,
  loadStoredFavoriteIds,
  persistFavoriteIds,
  resolveFavoriteGames,
  sanitizeFavoriteIds,
} from './favorites-utils';

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favoriteIdList, setFavoriteIdList] = useState<string[]>(() =>
    loadStoredFavoriteIds()
  );
  const idListRef = useRef<string[]>(favoriteIdList);

  useEffect(() => {
    idListRef.current = favoriteIdList;
  }, [favoriteIdList]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea && event.storageArea !== window.localStorage) {
        return;
      }
      if (event.key === null) {
        idListRef.current = [];
        setFavoriteIdList([]);
        return;
      }
      if (event.key !== FAVORITES_STORAGE_KEY) {
        return;
      }
      if (event.newValue === null) {
        idListRef.current = [];
        setFavoriteIdList([]);
        return;
      }
      try {
        const parsed: unknown = JSON.parse(event.newValue);
        const sanitized = sanitizeFavoriteIds(parsed);
        idListRef.current = sanitized;
        setFavoriteIdList(sanitized);
      } catch {
        idListRef.current = [];
        setFavoriteIdList([]);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    if (!isValidCatalogueGameId(id)) {
      return;
    }
    const current = idListRef.current;
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id];
    idListRef.current = next;
    setFavoriteIdList(next);
    persistFavoriteIds(next);
  }, []);

  const removeFavorite = useCallback((id: string) => {
    const current = idListRef.current;
    if (!current.includes(id)) {
      return;
    }
    const next = current.filter((item) => item !== id);
    idListRef.current = next;
    setFavoriteIdList(next);
    persistFavoriteIds(next);
  }, []);

  const clearFavorites = useCallback(() => {
    if (idListRef.current.length === 0) {
      return;
    }
    idListRef.current = [];
    setFavoriteIdList([]);
    persistFavoriteIds([]);
  }, []);

  const favoriteIds = useMemo(
    () => new Set<string>(favoriteIdList),
    [favoriteIdList]
  );

  const favoriteGames = useMemo(
    () => resolveFavoriteGames(favoriteIdList),
    [favoriteIdList]
  );

  const isFavorite = useCallback(
    (id: string) => favoriteIds.has(id),
    [favoriteIds]
  );

  const value = useMemo(
    () => ({
      favoriteIds,
      favoriteGames,
      favoritesCount: favoriteGames.length,
      isFavorite,
      toggleFavorite,
      removeFavorite,
      clearFavorites,
    }),
    [
      favoriteIds,
      favoriteGames,
      isFavorite,
      toggleFavorite,
      removeFavorite,
      clearFavorites,
    ]
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}
