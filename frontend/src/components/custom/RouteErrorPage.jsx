import React from 'react';
import { useRouteError, isRouteErrorResponse } from 'react-router-dom';
import { AlertTriangle, Home, RotateCcw, ArrowLeft } from 'lucide-react';
import { Button } from '../ui/index.js';

export const RouteErrorPage = () => {
  const error = useRouteError();
  const isHttpError = isRouteErrorResponse(error);
  const statusCode = isHttpError ? error.status : null;

  const title =
    statusCode === 404
      ? 'We couldn’t find that page'
      : 'Something unexpected happened';

  const subtitle =
    statusCode === 404
      ? 'The page you’re looking for may have been moved or is no longer available.'
      : 'We ran into a temporary hiccup while loading this view. Please try refreshing the page or head back home.';

  const devMessage =
    import.meta.env.DEV && error
      ? isHttpError
        ? `${error.status} ${error.statusText || ''}`.trim()
        : error?.message || String(error)
      : null;

  return (
    <div className="min-h-screen bg-brand-canvas flex items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-brand-sand shadow-sm p-8 sm:p-10 text-center space-y-6">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-gold-tint border border-brand-gold/30 flex items-center justify-center text-brand-gold-dark">
          <AlertTriangle className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          {statusCode && (
            <span className="inline-block text-[11px] font-mono font-bold tracking-widest uppercase text-brand-emerald bg-brand-emerald-tint px-3 py-1 rounded-full">
              Error {statusCode}
            </span>
          )}
          <h1 className="font-serif-brand text-2xl sm:text-3xl font-bold text-brand-text-display">
            {title}
          </h1>
          <p className="text-sm text-brand-text-muted leading-relaxed">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Button
            variant="primary"
            size="md"
            onClick={() => window.location.reload()}
            leftIcon={<RotateCcw className="w-4 h-4" />}
          >
            Refresh Page
          </Button>
          <Button
            variant="outline"
            size="md"
            onClick={() => {
              window.location.href = '/';
            }}
            leftIcon={<Home className="w-4 h-4" />}
          >
            Back to Home
          </Button>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-text-muted hover:text-brand-emerald px-3 py-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Go Back
          </button>
        </div>

        {devMessage && (
          <details className="text-left bg-brand-canvas rounded-xl border border-brand-sand p-3 text-xs text-brand-text-muted">
            <summary className="font-semibold cursor-pointer text-brand-text-display">
              Developer details
            </summary>
            <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[11px] text-red-700">
              {devMessage}
            </pre>
          </details>
        )}
      </div>
    </div>
  );
};

export default RouteErrorPage;
