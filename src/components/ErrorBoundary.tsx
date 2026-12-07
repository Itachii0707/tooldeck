import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  resetKey?: string;
  title?: string;
  subtitle?: string;
  retryLabel?: string;
  homeLabel?: string;
  onBackHome?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/** Isolates unexpected runtime or corrupt-file errors inside a workspace with instant recovery. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected runtime error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('ToolDeck ErrorBoundary caught:', error, info.componentStack);
    }
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '' });
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const {
      title = 'Workspace recovery',
      subtitle = 'This tool hit an unexpected error (often caused by a malformed or unsupported file). Your other tools and browser data remain unaffected.',
      retryLabel = 'Reset Tool',
      homeLabel = 'Back to Home',
      onBackHome,
    } = this.props;

    return (
      <div className="td-card mx-auto my-6 max-w-2xl space-y-4 p-6">
        <div className="flex items-start gap-3">
          <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[var(--edge)] bg-[var(--danger-soft)] text-[var(--danger)]">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1">
            <h2 className="text-base font-bold text-[var(--ink)]">{title}</h2>
            <p className="text-xs leading-relaxed text-[var(--muted)]">{subtitle}</p>
          </div>
        </div>

        {this.state.message && (
          <pre className="overflow-x-auto rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] p-3 font-mono text-[11px] text-[var(--ink)]">
            {this.state.message}
          </pre>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button type="button" onClick={this.handleReset} className="td-btn td-btn-primary">
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>{retryLabel}</span>
          </button>
          {onBackHome && (
            <button type="button" onClick={onBackHome} className="td-btn">
              <Home className="size-3.5" aria-hidden="true" />
              <span>{homeLabel}</span>
            </button>
          )}
        </div>
      </div>
    );
  }
}
