import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Gamepad2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Game } from '../types/game';

export interface HeroProps {
  spotlightGame: Game;
}

export function Hero({ spotlightGame }: HeroProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section aria-labelledby="hero-heading" className="pt-2 pb-4 sm:pt-4 sm:pb-6">
      <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="space-y-6 lg:col-span-6"
        >
          <div className="space-y-4">
            <h1
              id="hero-heading"
              className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-[3.35rem]"
            >
              Less scrolling.
              <span className="block text-accent">More playing.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
              Discover your next favourite game. Jump into something fun, anytime.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="#discover-catalogue"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-on-accent no-underline transition-colors hover:bg-accent-hover"
            >
              Explore Games
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>

            <Link
              to={`/games/${spotlightGame.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 py-3 text-sm font-semibold text-ink no-underline transition-colors hover:bg-surface-subtle"
            >
              View Spotlight Preview
              <ArrowUpRight className="h-4 w-4 text-accent" aria-hidden="true" />
            </Link>
          </div>

          <ul className="flex flex-wrap items-center gap-2 pt-1 text-xs font-semibold">
            <li className="rounded-full bg-lime px-3 py-1 text-on-lime">8 game genres</li>
            <li className="rounded-full border border-line bg-surface px-3 py-1 text-ink">
              Honest catalogue previews
            </li>
            <li className="rounded-full bg-coral px-3 py-1 text-on-coral">Zero ad clutter</li>
          </ul>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, delay: 0.05, ease: 'easeOut' }}
          className="lg:col-span-6"
        >
          <article className="group overflow-hidden rounded-2xl border border-line bg-surface transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-accent">
            <Link to={`/games/${spotlightGame.slug}`} className="block no-underline">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-subtle">
                {imgFailed ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-subtle text-ink-muted">
                    <Gamepad2 className="h-10 w-10 text-accent" aria-hidden="true" />
                    <span className="text-sm font-semibold text-ink">
                      {spotlightGame.title}
                    </span>
                  </div>
                ) : (
                  <img
                    src={spotlightGame.thumbnail}
                    alt={`${spotlightGame.title} cover artwork`}
                    width={800}
                    height={450}
                    fetchPriority="high"
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                )}
                <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-lime px-3 py-1 text-xs font-bold text-on-lime">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Featured Spotlight
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-extrabold text-ink group-hover:text-accent sm:text-2xl">
                    {spotlightGame.title}
                  </h2>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink">
                      {spotlightGame.category}
                    </span>
                    <span className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold text-ink-muted">
                      Catalogue Preview
                    </span>
                  </div>
                </div>

                <p className="line-clamp-2 text-sm text-ink-muted">
                  {spotlightGame.description}
                </p>
              </div>
            </Link>
          </article>
        </motion.div>
      </div>
    </section>
  );
}
