# MaxGames (Phase 1 + Phase 2 Originals Foundation)

**MaxGames** is a browser-game discovery platform built for fast browsing, clean typography, honest preview presentation, and original first-party HTML5 Canvas arcade games (**MaxGames Originals**) across desktop, tablet, and mobile viewports.

---

## Product Overview

MaxGames combines an editorial browser-game discovery storefront with an isolated first-party 2D arcade runtime:

- **MaxGames Originals:** Playable first-party HTML5 Canvas games featuring **Neon Drift** (`/play/neon-drift`) and **Prism Breaker** (`/play/prism-breaker`), with keyboard/pointer + responsive touch controls, synthesized Web Audio SFX, pause/level-complete/restart lifecycle, and local personal-best persistence.
- **Discovery Catalogue:** All 14 curated catalogue-only discovery entries (`Nebula Drift` through `Breezy Court`) preserved alongside **Neon Drift** and **Prism Breaker** (`16` total titles) across **Featured Spotlight**, **MaxGames Originals**, **Featured Games**, **Trending Games**, **Popular Games**, **Recently Added**, and **All Games**.
- Real-time URL-synced title search and category filtering (`AND` logic across query + category).
- Dedicated game pages (`/games/:slug`) with honest status badges (`Verified Playable` with a **Play Now** action vs `Catalogue Preview Only`).
- Client-side favourites saved in browser `localStorage` and synchronized across views and open tabs.
- Light, Dark, and System theme modes with pre-hydration theme resolution and WCAG 2.2 AA checked palette tokens.

## Features

- **Shared Arcade Runtime (`src/arcade/`):**
  - `GameEngine`: Explicit state machine (`loading | ready | playing | paused | game-over | error`), visibility auto-pause, throttled React HUD updates, error containment, and clean resource teardown.
  - `GameLoop`: `requestAnimationFrame` driver with delta-time clamping (`<= 0.05s`) and duplicate-loop protection.
  - `InputManager`: Scoped keyboard (`WASD`, Arrow keys, `Escape` / `P` pause) + virtual touch direction pad state with blur/visibility cleanup.
  - `AudioManager`: Gesture-unlocked Web Audio synthesizer with master volume, mute persistence (`maxgames:arcade-audio`), procedural tones/noise bursts, and safe no-op fallback when AudioContext is unavailable.
  - `ScoreManager` & `Collision`: Per-game persistent personal best (`maxgames:highscore:<gameId>`) via `storage.ts`, plus reusable 2D intersection math (`Rect`, `Circle`).
  - `CanvasRenderer` & `GameRegistry`: HiDPI (`devicePixelRatio <= 2`) aspect-safe canvas scaling and verified `local-module` lookup (`isGamePlayable` ensures only genuinely registered games show **Play Now**).
  - Shared React host UI (`src/arcade/components/`): Error boundary, HUD bar, title/pause/error/game-over overlays, and non-overlapping touch controls (`GameControls`).
- **Centralized Catalogue (`16` entries):** Typed entries in `src/data/games.ts` (`14` Phase 1 `catalogue-only` entries + `2` playable **MaxGames Originals**: `Neon Drift` and `Prism Breaker`).
- **Deterministic Filtering & Shelves:** Case-insensitive title search combined with category chips (`All Categories` + 8 genres), `Reset filters`, and accessible empty-state recovery.
- **Persistent Favourites & Themes:** `FavoritesContext` and `ThemeContext` sync across views and open tabs via `StorageEvent`, handle corrupted/restricted storage safely, and keep per-route titles/metadata updated.

## Tech Stack

- **Framework:** React 19 + TypeScript (`strict: true`)
- **Build Tool:** Vite 7
- **Routing:** React Router DOM 7
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) + token CSS variables
- **Icons & Motion:** Lucide React + CSS animations & transitions (`prefers-reduced-motion` aware)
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
│   ├── favicon.svg              # Vector favicon
│   └── robots.txt               # Search crawler directives
├── vercel.json                  # Vercel SPA rewrite configuration
├── src/
│   ├── __tests__/               # Automated route, filter, arcade core, Neon Drift, storage & theme tests
│   ├── arcade/                  # Shared HTML5 Canvas engine, loop, input, audio, collision, registry & React host UI
│   │   └── components/          # GameHost, PlayStageLayout, GameCanvas, GameHUD, GameMenu, GameOverlay, GameOverScreen, GameControls
│   ├── assets/games/            # 16 local vector cover artworks (.svg)
│   ├── components/              # Navbar, MobileNavigation, Hero, CategorySection, GameCard, PlayRouteFallback, Footer, etc.
│   ├── context/                 # ThemeContext, FavoritesContext & storage/sanitization helpers
│   ├── data/                    # categories.ts & games.ts (14 catalogue previews + Neon Drift + Prism Breaker)
│   ├── games/                   # First-party MaxGames Originals (`neon-drift/`, `prism-breaker/`, `registerAllGames.ts`)
│   ├── hooks/                   # useTheme, useFavorites, usePageMeta
│   ├── pages/                   # HomePage, GameDetailPage, PlayGamePage, FavoritesPage, InfoPage, NotFoundPage
│   ├── styles/                  # tokens.css (Light & Dark CSS design tokens)
│   ├── test/                    # Vitest setup (jsdom + storage fallback)
│   ├── types/                   # TypeScript domain interfaces
│   ├── utils/                   # Deterministic catalogue selectors, playability gate & safe localStorage wrappers
│   ├── App.tsx                  # Providers + BrowserRouter / AppRoutes (route-level lazy splitting)
│   ├── index.css                # Tailwind v4 entry, @theme inline, focus & reduced-motion styles
│   └── main.tsx                 # Client entry point
├── eslint.config.js
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

## Current Scope & Limitations

- **First-Party Playable Scope (Milestone G):** **Neon Drift** (`/play/neon-drift`) and **Prism Breaker** (`/play/prism-breaker`) are live and playable; the remaining 14 catalogue entries carry `sourceStatus: "catalogue-only"` with no external `iframe` embeds or simulated gameplay.
- **Client-Side Persistence Only:** There is no backend, user account system, or global leaderboard. Saved favourites (`maxgames:favorites`), audio preferences (`maxgames:arcade-audio`), theme settings (`maxgames:theme-mode`), and personal best scores (`maxgames:highscore:<gameId>`) persist locally per browser profile.
- **Informational & Legal Drafts:** `/contact`, `/privacy`, and `/terms` intentionally display `[Draft — pending verification]` / `[Draft — pending legal review]` placeholders where real company identity, contact channels, or legal review are not yet published.

## Deployment Instructions

MaxGames builds to static assets in `dist/` and uses client-side history routing (`BrowserRouter`). Any static host serving `dist/` must rewrite unmatched paths to `/index.html` (`200 OK`) so direct loads and browser refreshes on routes such as `/favorites` or `/games/nebula-drift` resolve correctly inside React Router (including unknown URLs rendering `NotFoundPage`):

- **Netlify / Cloudflare Pages:** Upload `dist/` — [`public/_redirects`](public/_redirects) is copied automatically into `dist/_redirects` with `/* /index.html 200`.
- **Vercel:** [`vercel.json`](vercel.json) rewrites `/(.*)` to `/index.html`.
- **Nginx:** Configure `try_files $uri $uri/ /index.html;` in the `location /` server block.
- **Node / Vite Preview:** `npm run preview` serves `dist/` with SPA fallback enabled out of the box.
