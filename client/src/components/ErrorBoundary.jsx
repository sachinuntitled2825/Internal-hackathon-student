import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("App crashed:", error, info);
    this.props.onError?.(error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6">
        <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-left">
          <h1 className="text-lg font-bold text-rose-300">Something went wrong</h1>
          <p className="mt-2 break-words font-mono text-xs text-rose-200">{this.state.error.message}</p>
          <pre className="mt-3 max-h-40 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-rose-300/70">
            {this.state.error.stack}
          </pre>
          <button
            onClick={() => {
              this.setState({ error: null });
              window.location.reload();
            }}
            className="mt-4 w-full rounded-xl bg-rose-500 px-4 py-2 text-sm font-semibold text-white"
          >
            Reload
          </button>
        </div>
      </div>
    );
  }
}
