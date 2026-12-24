import React from 'react';
import type { PaginatedResponse } from '../../api/types';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { EmptyState } from '../../components/ui/PageHeader';
import { Section } from '../../components/ui/Section';
import { loadAllPages } from '../../utils/loadPages';
import { useLoaded } from '../../utils/useLoaded';

interface BreakdownListProps<Row> {
  title: string;
  emptyTitle: string;
  /** Came with the summary, so only later pages are asked for. */
  firstPage: PaginatedResponse<Row>;
  loadPage: (page: number) => Promise<PaginatedResponse<Row>>;
  children: (row: Row) => React.ReactNode;
}

/** One whole list of the report. */
export function BreakdownList<Row>({
  title, emptyTitle, firstPage, loadPage, children,
}: BreakdownListProps<Row>) {
  const rows = useLoaded(
    () => loadAllPages(async (page) => (page === 1 ? firstPage : loadPage(page))),
    JSON.stringify(firstPage)
  );
  return (
    <Section className="penny-divided-section" title={title}>
      <LoadedContent source={rows}>
        {(loaded) => loaded.length === 0 ? (
          <EmptyState title={emptyTitle} />
        ) : (
          <ul className="penny-rows">{loaded.map(children)}</ul>
        )}
      </LoadedContent>
    </Section>
  );
}
