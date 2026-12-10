import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ApiError, errorMessage } from '../api/client';

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}…</span>
    </div>
  );
}

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  title?: string;
  /** Where to go when the record no longer exists. */
  backTo?: { to: string; label: string };
}

export function ErrorState({
  error,
  onRetry,
  title = 'This page could not be loaded',
  backTo,
}: ErrorStateProps) {
  const missing = error instanceof ApiError && error.status === 404;
  return (
    <div className="state state-error" role="alert">
      <strong>{missing ? 'This record no longer exists' : title}</strong>
      <p>{missing ? 'It may have been deleted.' : errorMessage(error)}</p>
      <div className="state-actions">
        {!missing && onRetry && (
          <button type="button" className="button secondary" onClick={onRetry}>
            Try again
          </button>
        )}
        {backTo && (
          <Link className="button secondary" to={backTo.to}>
            {backTo.label}
          </Link>
        )}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  message?: string;
  action?: ReactNode;
}

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <div className="state state-empty">
      <strong>{title}</strong>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}
