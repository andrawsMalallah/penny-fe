import { useLayoutEffect } from 'react';

/**
 * Shows each newly opened page from its top. Pages share one scrolling document, so without
 * this the next page would open wherever the previous one was left.
 */
export function usePageStartsAtTop(pageKey: string): void {
  useLayoutEffect(() => {
    // Otherwise the browser puts back the old position after Back or a refresh.
    window.history.scrollRestoration = 'manual';
  }, []);

  useLayoutEffect(() => {
    // "instant" because the page's own smooth scrolling would visibly slide up.
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pageKey]);
}
