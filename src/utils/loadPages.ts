import type { PaginatedResponse } from '../api/types';

type LoadPage<Page> = (page: number) => Promise<Page>;

/** The first pages of a list, at most as many as asked for and as there are. */
export async function loadPages<Page extends PaginatedResponse<unknown>>(
  loadPage: LoadPage<Page>, most: number
): Promise<Page[]> {
  const first = await loadPage(1);
  const pageCount = first.next ? Math.ceil(first.count / first.results.length) : 1;
  // The first page says how many there are, so the others need not wait for each other.
  const later = Array.from({ length: Math.min(pageCount, most) - 1 }, (_, index) => loadPage(index + 2));
  return [first, ...await Promise.all(later)];
}

/** Every row of a list. The server always sends lists in pages. */
export async function loadAllPages<Row>(loadPage: LoadPage<PaginatedResponse<Row>>): Promise<Row[]> {
  const pages = await loadPages(loadPage, Infinity);
  return pages.flatMap((page) => page.results);
}
