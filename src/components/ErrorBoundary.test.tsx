import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

function Thrower({ message }: { message: string }): never {
  throw new Error(message);
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders children normally when no error occurs', () => {
    render(
      <ErrorBoundary>
        <div>Healthy content</div>
      </ErrorBoundary>
    );
    expect(screen.getByText('Healthy content')).toBeInTheDocument();
  });

  it('renders fallback UI with raw message when a plain error is thrown', () => {
    render(
      <ErrorBoundary>
        <Thrower message="Unexpected crash" />
      </ErrorBoundary>
    );

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByText('Unexpected crash')).toBeInTheDocument();
  });

  it('extracts structured error message from JSON-encoded Firestore errors', () => {
    const jsonError = JSON.stringify({
      error: 'Missing or insufficient permissions.',
      operationType: 'list',
      path: 'tasks',
    });

    render(
      <ErrorBoundary>
        <Thrower message={jsonError} />
      </ErrorBoundary>
    );

    expect(screen.getByText('Missing or insufficient permissions.')).toBeInTheDocument();
  });

  it('reloads the page when clicking Reload Nocturne', () => {
    const reloadSpy = vi.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, reload: reloadSpy },
    });

    try {
      render(
        <ErrorBoundary>
          <Thrower message="Boom" />
        </ErrorBoundary>
      );

      fireEvent.click(screen.getByRole('button', { name: 'Reload Nocturne' }));
      expect(reloadSpy).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });
});
