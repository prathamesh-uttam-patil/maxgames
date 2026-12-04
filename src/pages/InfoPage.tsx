import { Link } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta';

export type InfoTopic = 'about' | 'contact' | 'privacy' | 'terms';

interface InfoEntry {
  eyebrow: string;
  title: string;
  summary: string;
  isDraft: boolean;
  sections: readonly { heading: string; body: string }[];
}

const INFO_CONTENT: Record<InfoTopic, InfoEntry> = {
  about: {
    eyebrow: 'About MaxGames',
    title: 'A cleaner way to discover browser games.',
    summary:
      'MaxGames is a Phase 1 browser-game discovery platform focused on clear typography, honest playability status, and fast browsing across desktop and mobile.',
    isDraft: false,
    sections: [
      {
        heading: 'Phase 1 scope',
        body: 'In this initial phase, MaxGames presents a curated discovery catalogue using local demo entries labeled as catalogue-only previews rather than simulated embeds.',
      },
      {
        heading: 'What comes later',
        body: 'Verified playable integrations and extended catalogue curation are planned for future phases once licensing and sandboxing requirements are finalized.',
      },
    ],
  },
  contact: {
    eyebrow: 'Contact',
    title: 'Get in touch with the MaxGames team.',
    summary:
      'Official contact channels for support, game submissions, and legal inquiries are not published yet in Phase 1.',
    isDraft: true,
    sections: [
      {
        heading: 'Draft contact placeholder',
        body: '[Draft — pending verification: Official support email, physical mailing details, and publisher submission contact channels will be added prior to public launch.]',
      },
      {
        heading: 'No backend submission form',
        body: 'Phase 1 runs completely client-side with no server endpoints or message collection forms.',
      },
    ],
  },
  privacy: {
    eyebrow: 'Privacy Policy',
    title: 'How MaxGames Phase 1 handles browser data.',
    summary:
      'Phase 1 operates purely in your browser without user accounts, analytics trackers, ad networks, or backend servers.',
    isDraft: true,
    sections: [
      {
        heading: 'Local browser storage',
        body: 'MaxGames stores only local UI preferences (your theme selection and saved favourite game IDs) inside your browser localStorage.',
      },
      {
        heading: 'Draft legal notice',
        body: '[Draft — pending legal review: Formal controller identity, jurisdiction disclosures, and third-party embed policies will be completed before any Phase 2 analytics or external game embeds are introduced.]',
      },
    ],
  },
  terms: {
    eyebrow: 'Terms of Use',
    title: 'MaxGames Phase 1 terms overview.',
    summary:
      'These terms outline the preview nature of the Phase 1 MaxGames web application prior to commercial release.',
    isDraft: true,
    sections: [
      {
        heading: 'Catalogue-only previews',
        body: 'Phase 1 entries are informational catalogue previews. MaxGames makes no representation that external third-party games are hosted or playable in this phase.',
      },
      {
        heading: 'Draft legal notice',
        body: '[Draft — pending legal review: Governing law, operator legal entity details, and intellectual property reporting procedures must be finalized before public deployment.]',
      },
    ],
  },
};

export function InfoPage({ topic }: { topic: InfoTopic }) {
  const entry = INFO_CONTENT[topic];
  usePageMeta(`${entry.eyebrow} | MaxGames`, entry.summary);

  return (
    <article className="mx-auto max-w-3xl rounded-2xl border border-line bg-surface p-6 sm:p-10">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-xs font-bold tracking-wider text-accent uppercase">
          {entry.eyebrow}
        </span>
        {entry.isDraft ? (
          <span className="inline-flex items-center rounded-full bg-coral px-2.5 py-0.5 text-xs font-bold text-on-coral">
            Draft · Pending verification
          </span>
        ) : null}
      </div>

      <h1 className="mt-3 text-2xl font-extrabold text-ink sm:text-3xl">{entry.title}</h1>
      <p className="mt-3 text-base text-ink-muted">{entry.summary}</p>

      <div className="mt-8 space-y-6 border-t border-line pt-6">
        {entry.sections.map((section) => (
          <section key={section.heading} className="space-y-1.5">
            <h2 className="text-lg font-bold text-ink">{section.heading}</h2>
            <p className="text-sm leading-relaxed text-ink-muted">{section.body}</p>
          </section>
        ))}
      </div>

      <div className="mt-8 border-t border-line pt-6">
        <Link
          to="/"
          className="inline-flex items-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent no-underline transition-colors hover:bg-accent-hover"
        >
          Return to Discover
        </Link>
      </div>
    </article>
  );
}
