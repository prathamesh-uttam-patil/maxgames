import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

export interface ArcadeErrorBoundaryProps {
  children: ReactNode;
  backTo?: string;
  backLabel?: string;
  onReset?: () => void;
}

interface ArcadeErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ArcadeErrorBoundary extends Component<
  ArcadeErrorBoundaryProps,
  ArcadeErrorBoundaryState
> {
  state: ArcadeErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ArcadeErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Unexpected arcade runtime failure.',
    };
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <section
        role="alert"
        className="mx-auto max-w-xl rounded-2xl border border-line bg-surface p-6 text-center sm:p-8"
      >
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-coral text-on-coral">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-xl font-extrabold text-ink">
          Arcade Stage Unavailable
        </h2>
        <p className="mt-2 text-sm text-ink-muted">
          The game runtime encountered an error and was stopped safely so the rest of
          MaxGames stays unaffected. ({this.state.message})
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-on-accent transition-colors hover:bg-accent-hover"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reload Game
          </button>
          <Link
            to={this.props.backTo ?? '/'}
            className="inline-flex items-center rounded-xl border border-line-strong bg-surface-subtle px-4 py-2.5 text-sm font-semibold text-ink no-underline transition-colors hover:border-accent"
          >
            {this.props.backLabel ?? 'Return to MaxGames'}
          </Link>
        </div>
      </section>
    );
  }
}
