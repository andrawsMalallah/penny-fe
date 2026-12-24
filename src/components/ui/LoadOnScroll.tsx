import { useEffect, useRef } from 'react';
import { ErrorAlert } from './ErrorAlert';
import { LoadingRows } from './PageHeader';

interface LoadOnScrollProps {
  /** How many rows are shown, so a list still too short to scroll asks again. */
  rowCount: number;
  onLoadMore: () => void;
  busy: boolean;
  /** Stops asking until the user presses Retry. */
  error: unknown;
}

/** Goes under a list that has more rows, and asks for them when the end comes into view. */
export function LoadOnScroll({ rowCount, onLoadMore, busy, error }: LoadOnScrollProps) {
  const endRef = useRef<HTMLDivElement>(null);
  const onLoadMoreRef = useRef(onLoadMore);
  onLoadMoreRef.current = onLoadMore;
  const isWaiting = !busy && !error;

  useEffect(() => {
    if (!isWaiting || !endRef.current) return;
    const observer = new IntersectionObserver((changes) => {
      if (changes.some((change) => change.isIntersecting)) onLoadMoreRef.current();
    });
    observer.observe(endRef.current);
    return () => observer.disconnect();
  }, [isWaiting, rowCount]);

  return (
    <div ref={endRef}>
      {error ? <ErrorAlert error={error} onRetry={onLoadMore} /> : <LoadingRows rows={2} />}
    </div>
  );
}
