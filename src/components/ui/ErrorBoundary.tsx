import React from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';
import { Button } from './Button';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Studyverse UI ErrorBoundary:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#030506] text-zinc-100">
        <div className="max-w-md w-full hud-panel hud-panel-glow p-6 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-400">
            <AlertOctagon className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold">Interface Recovery Needed</h1>
          <p className="text-sm text-zinc-400">{this.state.errorMessage}</p>
          <p className="text-xs text-zinc-500">
            Your Studyverse data is stored safely in IndexedDB. Reloading restores the interface without data loss.
          </p>
          <Button
            variant="primary"
            onClick={() => window.location.reload()}
            className="w-full"
          >
            <RotateCcw className="h-4 w-4" />
            Reload Studyverse
          </Button>
        </div>
      </div>
    );
  }
}
