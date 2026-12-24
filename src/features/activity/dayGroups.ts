import type { DayTotals, Transaction } from '../../api/types';

export interface DayGroup {
  date: string;
  entries: Transaction[];
  /** Totals of the whole day, even when some of its entries are on another page. */
  totals: DayTotals | null;
}

/** Splits entries, already sorted by date, into days with their totals. */
export function groupByDay(entries: Transaction[], dayTotals: DayTotals[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const entry of entries) {
    const current = groups.at(-1);
    if (current?.date === entry.date) current.entries.push(entry);
    else {
      groups.push({
        date: entry.date,
        entries: [entry],
        totals: dayTotals.find((day) => day.date === entry.date) ?? null,
      });
    }
  }
  return groups;
}
