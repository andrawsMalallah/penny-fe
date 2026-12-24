import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import {
  useAllChoices, useSelectedChoice, type ChoiceList, type LoadChoicePage,
} from './useAllChoices';

interface ChoiceProps<T> {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  getById?: (id: number) => Promise<T>;
  getLabel: (option: T) => string;
  emptyLabel?: string;
  required?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

interface SearchableSelectProps<T> extends ChoiceProps<T> {
  loadPage: LoadChoicePage<T>;
}

export function filterChoices<T>(choices: T[], getLabel: (choice: T) => string, search: string): T[] {
  const term = search.trim().toLocaleLowerCase();
  return term ? choices.filter((choice) => getLabel(choice).toLocaleLowerCase().includes(term)) : choices;
}

const OPTION_CLASSES =
  'flex items-center justify-between gap-2 w-full min-h-[44px] px-3 py-2 rounded-lg text-start hover:bg-track focus:bg-track break-words';

/** One record out of many, loaded when the field appears and searched on the device. */
export function SearchableSelect<T extends { id: number }>({
  loadPage, ...choiceProps
}: SearchableSelectProps<T>) {
  return <ChoiceMenu {...choiceProps} list={useAllChoices(loadPage)} />;
}

/** The same field for choices that the form around it has already loaded. */
export function ChoiceMenu<T extends { id: number }>({
  id, label, value, onChange, list, getById, getLabel,
  emptyLabel, required, invalid, describedBy,
}: ChoiceProps<T> & { list: ChoiceList<T> }) {
  const { t } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { loading, failed, retry } = list;
  const { choices, selected } = useSelectedChoice(list, value, getById);
  const [open, setOpen] = useState(false);
  const [openAbove, setOpenAbove] = useState(false);
  const [listHeight, setListHeight] = useState(176);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  const visibleChoices = filterChoices(choices, getLabel, search);
  const closeAndFocus = () => { setOpen(false); triggerRef.current?.focus(); };
  const focusFirstOption = () => {
    document.getElementById(`${id}-options`)?.querySelector<HTMLButtonElement>('[role="option"]')?.focus();
  };
  // Opening leaves the search box alone, so a phone does not raise its keyboard over the list.
  const openMenu = () => {
    const trigger = triggerRef.current?.getBoundingClientRect();
    const boundary = rootRef.current?.closest('.penny-dialog-body')?.getBoundingClientRect();
    if (trigger) {
      const below = (boundary?.bottom ?? window.innerHeight) - trigger.bottom;
      const above = trigger.top - (boundary?.top ?? 0);
      const flip = below < 250 && above > below;
      setOpenAbove(flip);
      setListHeight(Math.max(96, Math.min(224, (flip ? above : below) - 76)));
    }
    setOpen(true);
    setSearch('');
  };

  return (
    <div ref={rootRef} className="relative" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button ref={triggerRef} id={id} type="button" aria-haspopup="listbox"
        aria-expanded={open} aria-controls={`${id}-options`} aria-required={required || undefined}
        aria-invalid={invalid || undefined} aria-describedby={describedBy}
        onClick={() => { if (open) closeAndFocus(); else openMenu(); }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && open) { event.stopPropagation(); closeAndFocus(); }
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (open) focusFirstOption(); else openMenu();
          }
        }}
        className="penny-field inline-flex items-center justify-between gap-2">
        <span className="truncate">{selected ? getLabel(selected) : emptyLabel ?? `${t.common.select} ${label}`}</span>
        <ChevronDown aria-hidden="true" className="w-4 h-4 shrink-0 text-muted" />
      </button>
      {open && <div className={`absolute z-30 w-full rounded-xl border border-field-line bg-surface shadow-lg p-2 ${openAbove ? 'bottom-full mb-1' : 'top-full mt-1'}`}>
        <div className="relative mb-1">
          <input ref={searchRef} type="text" autoComplete="off" maxLength={100}
            aria-label={`${t.common.search} ${label}`} value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeAndFocus(); }
              if (event.key === 'Enter') event.preventDefault();
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                focusFirstOption();
              }
            }}
            placeholder={t.common.search}
            className="penny-field pe-11" />
          {search && <button type="button" aria-label={`${t.common.clear} ${t.common.search}`}
            onClick={() => { setSearch(''); searchRef.current?.focus(); }}
            className="penny-icon-button absolute end-0.5 top-1/2 -translate-y-1/2">
            <X aria-hidden="true" className="w-4 h-4" />
          </button>}
        </div>
        <div id={`${id}-options`} role="listbox" aria-label={label} style={{ maxHeight: listHeight }} className="overflow-y-auto"
          onKeyDown={(event) => {
            if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeAndFocus(); return; }
            if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
            const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'));
            const current = options.indexOf(event.target as HTMLButtonElement);
            const target = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 :
              event.key === 'ArrowDown' ? Math.min(current + 1, options.length - 1) : Math.max(current - 1, 0);
            if (options[target]) { event.preventDefault(); options[target].focus(); }
          }}>
          {!required && <button type="button" role="option" aria-selected={!value}
            onClick={() => { onChange(''); closeAndFocus(); }} className={OPTION_CLASSES}>
            {emptyLabel ?? t.common.all}
          </button>}
          {loading && <p className="px-3 py-2 text-sm text-muted">{t.common.loading}</p>}
          {failed && <p role="alert" className="px-3 py-2 text-sm text-danger">
            {t.common.selectLoadFailed}{' '}
            <button type="button" onClick={retry} className="underline min-h-[44px]">{t.common.retry}</button>
          </p>}
          {!loading && !failed && visibleChoices.map((option) => {
            const isSelected = String(option.id) === value;
            return (
              <button key={option.id} type="button" role="option" aria-selected={isSelected}
                onClick={() => { onChange(String(option.id)); closeAndFocus(); }} className={OPTION_CLASSES}>
                <span className="min-w-0">{getLabel(option)}</span>
                {isSelected && <Check className="w-4 h-4 shrink-0 text-accent" aria-hidden="true" />}
              </button>
            );
          })}
          {!loading && !failed && visibleChoices.length === 0 && <p className="px-3 py-2 text-sm text-muted">{t.common.noData}</p>}
        </div>
      </div>}
    </div>
  );
}
