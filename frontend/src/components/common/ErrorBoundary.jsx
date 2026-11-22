import React from 'react';

/**
 * Application-level Error Boundary component.
 * Catches rendering exceptions and displays an academic SaaS styled fallback.
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // In production, log to safe telemetry service
    console.error('Unhandled UI Error caught by ErrorBoundary:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-surface-bg p-6">
          <div className="max-w-lg w-full bg-white rounded-xl shadow-sm border border-surface-border p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 font-bold text-2xl">
              !
            </div>
            <h1 className="text-xl font-bold text-navy-950 mb-2">Something went wrong</h1>
            <p className="text-sm text-content-secondary mb-6">
              An unexpected error occurred in the application interface.
            </p>
            {this.state.error?.message && (
              <div className="mb-6 p-3 bg-surface-bg rounded text-left text-xs text-navy-800 font-mono overflow-auto max-h-32">
                {this.state.error.message}
              </div>
            )}
            <div className="flex justify-center gap-3">
              <button
                onClick={this.handleReset}
                className="px-4 py-2 text-sm font-medium text-navy-900 bg-surface-bg hover:bg-navy-100 rounded-lg transition"
              >
                Try Again
              </button>
              <button
                onClick={this.handleReload}
                className="px-4 py-2 text-sm font-medium text-white bg-purple-600 hover:bg-purple-900 rounded-lg transition"
              >
                Reload Application
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

