import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../context/theme-utils';
import { useTheme } from '../hooks/useTheme';

const THEME_OPTIONS: readonly {
  mode: ThemeMode;
  label: string;
  Icon: typeof Monitor;
}[] = [
  { mode: 'system', label: 'System', Icon: Monitor },
  { mode: 'light', label: 'Light', Icon: Sun },
  { mode: 'dark', label: 'Dark', Icon: Moon },
];

export function ThemeToggle() {
  const { mode, resolvedTheme, setMode } = useTheme();

  return (
    <div
      role="group"
      aria-label={`Color theme (current: ${mode}, resolved: ${resolvedTheme})`}
      className="inline-flex shrink-0 items-center rounded-full border border-line bg-surface-subtle p-0.5 sm:p-1"
    >
      {THEME_OPTIONS.map(({ mode: optionMode, label, Icon }) => {
        const isActive = mode === optionMode;
        return (
          <button
            key={optionMode}
            type="button"
            onClick={() => setMode(optionMode)}
            aria-pressed={isActive}
            aria-label={`Use ${label} theme`}
            title={`${label} theme`}
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-semibold transition-colors sm:px-2.5 ${
              isActive
                ? 'bg-accent text-on-accent'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
