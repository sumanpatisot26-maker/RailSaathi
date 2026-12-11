import { Component } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

export class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleHardReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const msg = String(this.state.error?.message || '');
    const isChunkError =
      /dynamically imported module|loading chunk|module script failed|failed to fetch/i.test(
        msg
      );

    return (
      <div
        role="alert"
        className="mx-auto my-6 max-w-xl rounded-2xl border border-rose-500/40 bg-rose-950/25 p-6 text-slate-100"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-rose-400" />
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="text-lg font-extrabold text-rose-100">
              {isChunkError
                ? 'App updated or tunnel link refreshed'
                : 'This page encountered a display error'}
            </h2>
            <p className="text-sm text-rose-200/90">
              {isChunkError
                ? 'A newer version of RailSaathi is live (or the previous tunnel link expired). Tap Reload App or open the latest active RailSaathi link.'
                : 'Tap Try again to reload this screen, or return to the Home search screen.'}
            </p>
            {msg && (
              <pre className="overflow-x-auto rounded-xl border border-rose-500/30 bg-[#0B1120] p-3 text-xs text-amber-200">
                {msg}
              </pre>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              {isChunkError ? (
                <button
                  type="button"
                  onClick={this.handleHardReload}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                >
                  <RefreshCw className="h-4 w-4" />
                  Reload App
                </button>
              ) : (
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                >
                  <RefreshCw className="h-4 w-4" />
                  Try again
                </button>
              )}
              <Link
                to="/"
                onClick={this.handleReset}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 text-xs font-bold text-slate-100 hover:border-amber-400"
              >
                <Home className="h-4 w-4" />
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
