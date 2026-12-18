import { Component } from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('PawConnect ErrorBoundary caught an error:', error, errorInfo);
  }

  componentDidUpdate(prevProps) {
    // Moving to another page clears the error screen.
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleReset = () => {
    // A fresh load fixes most one-off problems (a dropped connection, a new deployment).
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-paw-pattern flex min-h-screen items-center justify-center px-4 py-12">
          <div className="w-full max-w-lg rounded-3xl border border-warmth-100/60 bg-ivory p-8 text-center shadow-soft-lg">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-danger-50 text-danger">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h1 className="font-display text-2xl font-bold text-ink-900">
              Oops! Something tripped our paws
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-700">
              An unexpected error occurred while rendering this view. Don&apos;t
              worry—your data is safe. Try refreshing or heading back home.
            </p>
            {this.state.error?.message && (
              <details className="mt-4 text-left">
                <summary className="cursor-pointer text-center text-xs font-semibold text-ink-500">
                  Technical details
                </summary>
                <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-xl bg-surface-2 p-3 text-xs text-danger">
                  {this.state.error.message}
                </pre>
              </details>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-2 rounded-xl text-brand-500 px-5 py-2.5 text-sm font-bold bg-ivory shadow-soft-sm transition hover:bg-brand-700"
              >
                <RotateCcw className="h-4 w-4" />
                Try Again
              </button>
              <a
                href="/"
                className="inline-flex items-center gap-2 rounded-xl border border-ink-700/25 bg-surface-2 px-5 py-2.5 text-sm font-bold text-ink-900 transition hover:bg-warmth-100/40"
              >
                <Home className="h-4 w-4" />
                Back to Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

