import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { PlayRouteFallback } from './components/PlayRouteFallback';
import { FavoritesProvider } from './context/FavoritesContext';
import { ThemeProvider } from './context/ThemeContext';
import { HomePage } from './pages/HomePage';

const PlayGamePage = lazy(() => import('./pages/PlayGamePage'));
const GameDetailPage = lazy(() =>
  import('./pages/GameDetailPage').then((m) => ({ default: m.GameDetailPage }))
);
const FavoritesPage = lazy(() =>
  import('./pages/FavoritesPage').then((m) => ({ default: m.FavoritesPage }))
);
const InfoPage = lazy(() =>
  import('./pages/InfoPage').then((m) => ({ default: m.InfoPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function PageRouteFallback() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="mx-auto flex min-h-[320px] max-w-3xl items-center justify-center rounded-2xl border border-line bg-surface p-8 text-sm font-semibold text-ink-muted"
    >
      Loading…
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/games/:slug"
          element={
            <Suspense fallback={<PageRouteFallback />}>
              <GameDetailPage />
            </Suspense>
          }
        />
        <Route
          path="/play/:slug"
          element={
            <Suspense fallback={<PlayRouteFallback />}>
              <PlayGamePage />
            </Suspense>
          }
        />
        <Route
          path="/favorites"
          element={
            <Suspense fallback={<PageRouteFallback />}>
              <FavoritesPage />
            </Suspense>
          }
        />
        <Route
          path="/about"
          element={
            <Suspense fallback={<PageRouteFallback />}>
              <InfoPage topic="about" />
            </Suspense>
          }
        />
        <Route
          path="/contact"
          element={
            <Suspense fallback={<PageRouteFallback />}>
              <InfoPage topic="contact" />
            </Suspense>
          }
        />
        <Route
          path="/privacy"
          element={
            <Suspense fallback={<PageRouteFallback />}>
              <InfoPage topic="privacy" />
            </Suspense>
          }
        />
        <Route
          path="/terms"
          element={
            <Suspense fallback={<PageRouteFallback />}>
              <InfoPage topic="terms" />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <Suspense fallback={<PageRouteFallback />}>
              <NotFoundPage />
            </Suspense>
          }
        />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <FavoritesProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </FavoritesProvider>
    </ThemeProvider>
  );
}

export default App;
