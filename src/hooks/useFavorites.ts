import { useContext } from 'react';
import {
  FavoritesContext,
  type FavoritesContextValue,
} from '../context/favorites-utils';

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    throw new Error('useFavorites must be used inside a FavoritesProvider');
  }
  return ctx;
}
