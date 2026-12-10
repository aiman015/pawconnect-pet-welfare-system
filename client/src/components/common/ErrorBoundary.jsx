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

  handleReset = () => {
    this.setState({ hasError: false, error: null });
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
            {import.meta.env.DEV && this.state.error?.message && (
              <pre className="mt-4 overflow-x-auto rounded-xl bg-surface-2 p-3 text-left text-xs text-danger">
                {this.state.error.message}
              </pre>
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

