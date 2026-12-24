import React from 'react';
import type { Loaded } from '../../utils/useLoaded';
import { ErrorAlert } from './ErrorAlert';
import { LoadingRows } from './PageHeader';

interface LoadedContentProps<T> {
  source: Loaded<T>;
  /** Rows to show while nothing has loaded yet. */
  rows?: number;
  children: (data: T) => React.ReactNode;
}

/** Shows one part of a page once it has loaded; a failure stays inside this part. */
export function LoadedContent<T>({ source, rows = 4, children }: LoadedContentProps<T>) {
  if (source.error) return <ErrorAlert error={source.error} onRetry={() => void source.reload()} />;
  if (source.data === null) return <LoadingRows rows={rows} />;
  return (
    <div aria-busy={source.loading} className={source.loading ? 'penny-reloading' : undefined}>
      {children(source.data)}
    </div>
  );
}
