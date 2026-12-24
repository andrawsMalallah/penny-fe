import { X } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';

export interface FilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

/** The filters that are on, by name, each with a press to remove it. */
export function FilterChips({ chips }: { chips: FilterChip[] }) {
  const { t, format } = useI18n();
  if (chips.length === 0) return null;
  return (
    <ul className="penny-pills" aria-label={t.common.filters}>
      {chips.map(({ key, label, onRemove }) => (
        <li key={key} className="max-w-full">
          <button
            type="button"
            className="penny-pill"
            aria-label={format(t.common.removeFilter, { name: label })}
            onClick={onRemove}
          >
            {label}
            <X className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}
