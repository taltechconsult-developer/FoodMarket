import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Something unexpected happened while loading this view.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) readable = parsed.error;
    } catch {
      if (error.message && error.message.length < 220) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('FoodMarkets UI boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center px-6 py-16 bg-[#F8F9F7]">
          <div className="max-w-md w-full bg-white border border-[#E4E7E2] rounded-xl p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-[#FEF4D6] text-[#B45309] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-semibold text-[#142018] mb-2">
              Unable to load this section
            </h2>
            <p className="text-sm text-[#526056] mb-6 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              Reload FoodMarkets
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
