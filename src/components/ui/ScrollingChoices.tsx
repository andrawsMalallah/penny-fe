import { useEffect, useRef, type ReactNode } from 'react';
import { useI18n } from '../../i18n/useI18n';
import { Button } from './Button';
import { LoadingChoices } from './LoadingChoices';
import type { ChoiceList } from './useAllChoices';

interface ScrollingChoicesProps<T> {
  id: string;
  label: string;
  /** Whether the choices are still loading or could not be loaded. */
  list: ChoiceList<T>;
  choices: T[];
  value: string;
  onChange: (value: string) => void;
  getLabel: (choice: T) => string;
  /** An icon above the name. Without it the choices are pills that show only their name. */
  getMark?: (choice: T) => ReactNode;
  /** A first choice that stands for no record, such as "All" in a filter. */
  emptyChoice?: { label: string; mark?: ReactNode };
  /** Shown when there is nothing to choose. */
  whenNone: ReactNode;
  error?: string;
}

/** Records to press, in one row that scrolls sideways. */
export function ScrollingChoices<T extends { id: number }>({
  id, label, list, choices, value, onChange, getLabel, getMark, emptyChoice, whenNone, error,
}: ScrollingChoicesProps<T>) {
  const { t } = useI18n();
  const rowRef = useRef<HTMLDivElement>(null);

  // The chosen one can be further along the row, so bring it into view.
  // Only the row moves: scrollIntoView could also move the form up or down.
  useEffect(() => {
    const row = rowRef.current;
    const chosen = row?.querySelector('[aria-pressed="true"]');
    if (!row || !chosen) return;
    const rowBox = row.getBoundingClientRect();
    const chosenBox = chosen.getBoundingClientRect();
    row.scrollLeft += chosenBox.left + chosenBox.width / 2 - (rowBox.left + rowBox.width / 2);
  }, [choices.length]);

  const choiceButton = (choiceValue: string, name: string, mark?: ReactNode) => (
    <button
      key={choiceValue}
      type="button"
      aria-pressed={choiceValue === value}
      onClick={() => onChange(choiceValue)}
      className={getMark ? 'penny-choice-tile' : 'penny-pill'}
    >
      {mark}
      <span>{name}</span>
    </button>
  );

  return (
    <fieldset
      id={id}
      tabIndex={-1}
      aria-describedby={error ? `${id}-message` : undefined}
      className="min-w-0 rounded-xl"
    >
      <legend className="penny-label">{label}</legend>
      {list.loading && choices.length === 0 ? (
        <LoadingChoices shape={getMark ? 'tiles' : 'pills'} />
      ) : list.failed ? (
        <div className="flex flex-wrap items-center gap-2 text-sm text-danger" role="alert">
          {t.common.selectLoadFailed}
          <Button variant="outline" onClick={list.retry}>{t.common.retry}</Button>
        </div>
      ) : choices.length === 0 ? (
        <p className="text-sm">{whenNone}</p>
      ) : (
        <div ref={rowRef} className={`penny-choice-row ${getMark ? '' : 'penny-choice-row-pills'}`}>
          {emptyChoice && choiceButton('', emptyChoice.label, emptyChoice.mark)}
          {choices.map((choice) => choiceButton(String(choice.id), getLabel(choice), getMark?.(choice)))}
        </div>
      )}
      {error && (
        <p id={`${id}-message`} className="penny-field-message" data-error="true">{error}</p>
      )}
    </fieldset>
  );
}
