import type { DayTotals, Transaction, TransactionPage } from '../../api/types';

export interface LoadedEntries {
  /** How many entries match, also those not loaded yet. */
  count: number;
  hasMore: boolean;
  entries: Transaction[];
  dayTotals: DayTotals[];
}

/** Puts the pages loaded so far together as one list. */
export function joinEntryPages(pages: TransactionPage[]): LoadedEntries {
  // An entry added elsewhere meanwhile pushes others onto the next page, which repeats them.
  const entries = new Map<number, Transaction>();
  for (const entry of pages.flatMap((page) => page.results)) {
    if (!entries.has(entry.id)) entries.set(entry.id, entry);
  }
  return {
    count: pages[0].count,
    hasMore: Boolean(pages.at(-1)?.next),
    entries: [...entries.values()],
    dayTotals: pages.flatMap((page) => page.day_totals),
  };
}
