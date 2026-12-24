import React, { useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { Button } from './Button';
import { Modal } from './Modal';

/** Opens the filters and shows how many are on. */
export function FilterButton({ activeCount, onOpen }: { activeCount: number; onOpen: () => void }) {
  const { t, format } = useI18n();
  return (
    <Button
      variant="outline"
      onClick={onOpen}
      aria-label={activeCount ? format(t.common.filtersOn, { count: activeCount }) : t.common.filters}
      className="penny-filter-button shrink-0"
    >
      <span className="flex items-center gap-2">
        <SlidersHorizontal className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
        {/* Only the icon and the number on phones, where the row is short. */}
        <span className="hidden sm:inline">{t.common.filters}</span>
        {activeCount > 0 && <span className="tabular-nums">{activeCount}</span>}
      </span>
    </Button>
  );
}

interface FilterSheetProps<Filters> {
  open: boolean;
  onClose: () => void;
  filters: Filters;
  /** The values when nothing is filtered. */
  noFilters: Filters;
  onApply: (filters: Filters) => void;
  children: (draft: Filters, change: (changes: Partial<Filters>) => void) => React.ReactNode;
}

/** Filters are chosen together and applied once, so the list loads one time. */
export function FilterSheet<Filters>({
  open, onClose, filters, noFilters, onApply, children,
}: FilterSheetProps<Filters>) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(filters);

  useEffect(() => {
    if (open) setDraft(filters);
    // Only opening the sheet refills it, so a page reload behind it keeps the choices.
  }, [open]);

  const apply = (chosen: Filters) => {
    onClose();
    onApply(chosen);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.common.filters}
      size="sm"
      footer={
        <>
          <Button onClick={() => apply(draft)}>{t.common.showResults}</Button>
          <Button variant="outline" onClick={() => apply(noFilters)}>{t.common.resetFilters}</Button>
        </>
      }
    >
      {children(draft, (changes) => setDraft((current) => ({ ...current, ...changes })))}
    </Modal>
  );
}
