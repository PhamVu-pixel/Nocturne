import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application error boundary caught:', error, info);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      let displayMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed && typeof parsed.error === 'string') {
          displayMessage = parsed.error;
        }
      } catch {
        // Use raw message if not structured JSON
      }

      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center px-gutter-md">
          <div className="max-w-md w-full bg-surface-container-low border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <h1 className="font-display text-headline-md text-primary">Something went wrong</h1>
            <p className="font-body text-body-md text-on-surface-variant break-words">
              {displayMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="self-start inline-flex items-center justify-center bg-primary text-on-primary px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:bg-primary-container transition-colors duration-state-change ease-state-change"
            >
              Reload Nocturne
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
