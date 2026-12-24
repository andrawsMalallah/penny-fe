import { useEffect, useMemo, useRef, useState } from 'react';
import { transactionsApi, type TransactionFilterQuery } from '../../api/endpoints';
import type { TransactionPage } from '../../api/types';
import { loadPages } from '../../utils/loadPages';
import { useLoaded } from '../../utils/useLoaded';
import { useSaving } from '../../utils/useSaving';
import { joinEntryPages } from './entryPages';

/** The newest matching entries, with older ones added below when `loadMore` is called. */
export function useEntriesOnScroll(query: TransactionFilterQuery, refreshTrigger: number) {
  const queryKey = JSON.stringify(query);
  const loadPage = (page: number) => transactionsApi.list({ ...query, page });

  // After a change, as many pages load again as were shown, so the place on the page is kept.
  const shown = useRef({ queryKey, pages: 1 });
  if (shown.current.queryKey !== queryKey) shown.current = { queryKey, pages: 1 };
  const loaded = useLoaded(
    () => loadPages(loadPage, shown.current.pages), `${queryKey}/${refreshTrigger}`
  );

  // Pages added by scrolling belong to one loaded list and are dropped together with it.
  const [added, setAdded] = useState<{ to: TransactionPage[]; pages: TransactionPage[] } | null>(null);
  const loadingMore = useSaving();
  const first = loaded.data;
  const { setError } = loadingMore;
  // A failure belongs to the list it happened under.
  useEffect(() => setError(null), [first, setError]);
  const pages = useMemo(
    () => first && [...first, ...(added?.to === first ? added.pages : [])], [first, added]
  );

  const loadMore = () => {
    if (!first || !pages || loaded.loading || loadingMore.busy) return;
    void loadingMore.save(async () => {
      const page = await loadPage(pages.length + 1);
      setAdded({ to: first, pages: [...pages.slice(first.length), page] });
      if (shown.current.queryKey === queryKey) shown.current.pages = pages.length + 1;
    });
  };

  return {
    source: { ...loaded, data: useMemo(() => pages && joinEntryPages(pages), [pages]) },
    loadMore,
    loadingMore,
  };
}
