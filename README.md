# MaxGames (Phase 1)

**MaxGames** is a browser-game discovery platform built for fast browsing, clean typography, and honest preview presentation across desktop, tablet, and mobile viewports.

---

## Product Overview

Many browser-game portals suffer from cluttered layouts, misleading play buttons, and inconsistent cards. Phase 1 establishes the editorial discovery frontend for MaxGames:

- Curated discovery shelves (**Featured Spotlight**, **Featured Games**, **Trending Games**, **Popular Games**, **Recently Added**, and **All Games**) backed by a centralized, deterministic 14-title catalogue.
- Real-time URL-synced title search and category filtering (`AND` logic across query + category).
- Dedicated game preview pages (`/games/:slug`) with artwork provenance, game overview notes, and related games.
- Client-side favourites saved in browser `localStorage` and synchronized across views and open tabs.
- Light, Dark, and System theme modes with pre-hydration theme resolution and WCAG 2.2 AA checked palette tokens.

## Features

- **Centralized Catalogue (`14` entries):** Typed entries in `src/data/games.ts` across 8 genres (`Action`, `Adventure`, `Arcade`, `Casual`, `Puzzle`, `Racing`, `Sports`, `Strategy`), each paired with local SVG cover artwork.
- **Deterministic Filtering & Shelves:** Case-insensitive title search combined with category chips (`All Categories` + 8 genres), `Reset filters`, and accessible empty-state recovery.
- **Persistent Favourites:** `FavoritesContext` keeps `HomePage`, `GameDetailPage`, `FavoritesPage`, `Navbar`, and `MobileNavigation` in sync, sanitizes malformed or outdated `localStorage` data, handles restricted/unavailable storage gracefully, and syncs across browser tabs via `StorageEvent`.
- **Theme Engine:** Supports `System`, `Light`, and `Dark` modes via `ThemeContext` and CSS custom properties (`src/styles/tokens.css`), responding to live OS color-scheme changes and cross-tab theme updates.
- **Accessibility & Reduced Motion:** Skip-to-content link, keyboard-accessible mobile dialog with focus management and `Escape` restoration, visible `:focus-visible` indicators, `aria-pressed` states, `aria-live="polite"` counts, semantic landmarks/headings, and `@media (prefers-reduced-motion: reduce)` support.
- **Per-Route Metadata & 404 Handling:** Dynamic `document.title`, meta descriptions, invalid-slug recovery on `/games/:slug`, and a dedicated fallback route (`*`).

## Tech Stack

- **Framework:** React 19 + TypeScript (`strict: true`)
- **Build Tool:** Vite 7
- **Routing:** React Router DOM 7
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) + token CSS variables
- **Icons & Motion:** Lucide React + Framer Motion (`<MotionConfig reducedMotion="user">`)
- **Testing & Linting:** Vitest, Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), ESLint 9, TypeScript compiler (`tsc`)

## Installation

Prerequisites: **Node.js 20+** and **npm**.

```bash
npm install
```

## Development Commands

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server with HMR |
| `npm run typecheck` | Run TypeScript strict type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the repository (`eslint .`) |
| `npm test` | Run automated Vitest test suite (`vitest run`) |
| `npm run build` | Build production assets into `dist/` (`vite build`) |
| `npm run preview` | Serve the built `dist/` bundle locally via Vite Preview |

On Windows PowerShell where execution policy restricts `.ps1` wrappers, use `npm.cmd run <script>` and `npx tsc --noEmit`.

## Production Build

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```

Preview the production bundle locally:

```bash
npm run preview -- --port 4173 --host 127.0.0.1
```

## Project Structure

```text
maxgames/
├── index.html                   # Document metadata + pre-hydration theme script
├── public/
│   ├── _redirects               # Netlify / Cloudflare Pages SPA rewrite rule
│   └── favicon.svg              # Vector favicon
├── vercel.json                  # Vercel SPA rewrite configuration
├── src/
│   ├── __tests__/               # Automated route, filter, theme, storage & favourites tests
│   ├── assets/games/            # 14 local vector cover artworks (.svg)
│   ├── components/              # Navbar, MobileNavigation, Hero, CategorySection, GameCard, Footer, etc.
│   ├── context/                 # ThemeContext, FavoritesContext & storage/sanitization helpers
│   ├── data/                    # categories.ts & games.ts (14 Phase 1 entries)
│   ├── hooks/                   # useTheme, useFavorites, usePageMeta
│   ├── pages/                   # HomePage, GameDetailPage, FavoritesPage, InfoPage, NotFoundPage
│   ├── styles/                  # tokens.css (Light & Dark CSS design tokens)
│   ├── test/                    # Vitest setup (jsdom + storage fallback)
│   ├── types/                   # TypeScript domain interfaces
│   ├── utils/                   # Deterministic catalogue selectors & safe localStorage wrappers
│   ├── App.tsx                  # Providers + BrowserRouter / AppRoutes
│   ├── index.css                # Tailwind v4 entry, @theme inline, focus & reduced-motion styles
│   └── main.tsx                 # Client entry point
├── eslint.config.js
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

## Current Phase 1 Limitations

- **Catalogue-Only Entries:** All 14 games carry `sourceStatus: "catalogue-only"`. Phase 1 intentionally includes **no interactive mini-games, playable canvases, or external `iframe` embeds**.
- **Client-Side Persistence Only:** There is no backend, database, user account system, or analytics pipeline. Saved favourites (`maxgames:favorites`) and theme settings (`maxgames:theme-mode`) persist per browser profile via `localStorage`.
- **Informational & Legal Drafts:** `/contact`, `/privacy`, and `/terms` intentionally display `[Draft — pending verification]` / `[Draft — pending legal review]` placeholders where real company identity, contact channels, or legal review are not yet published.

## Deployment Instructions

MaxGames builds to static assets in `dist/` and uses client-side history routing (`BrowserRouter`). Any static host serving `dist/` must rewrite unmatched paths to `/index.html` (`200 OK`) so direct loads and browser refreshes on routes such as `/favorites` or `/games/nebula-drift` resolve correctly inside React Router (including unknown URLs rendering `NotFoundPage`):

- **Netlify / Cloudflare Pages:** Upload `dist/` — [`public/_redirects`](public/_redirects) is copied automatically into `dist/_redirects` with `/* /index.html 200`.
- **Vercel:** [`vercel.json`](vercel.json) rewrites `/(.*)` to `/index.html`.
- **Nginx:** Configure `try_files $uri $uri/ /index.html;` in the `location /` server block.
- **Node / Vite Preview:** `npm run preview` serves `dist/` with SPA fallback enabled out of the box.
