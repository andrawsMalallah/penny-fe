import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { currentMonthYM, formatMonthLabel, shiftMonth } from '../../utils/date';
import { Button, IconButton } from './Button';

interface MonthSwitcherProps {
  month: string;
  onChange: (month: string) => void;
  /** In the middle with a line under it on phones and tablets. */
  centeredOnSmallScreens?: boolean;
}

/** The month on screen between arrows; pressing its name opens the browser's month picker. */
export function MonthSwitcher({
  month, onChange, centeredOnSmallScreens = false,
}: MonthSwitcherProps) {
  const { t, language, dir } = useI18n();
  const pickerRef = useRef<HTMLInputElement>(null);
  const thisMonth = currentMonthYM();

  const openPicker = () => {
    try {
      pickerRef.current?.showPicker();
    } catch {
      // Some browsers have no month picker; the arrows still work.
    }
  };

  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 ${
        centeredOnSmallScreens ? 'max-lg:justify-center max-lg:pb-2 max-lg:border-b border-line' : ''
      }`}
    >
      <div className={`flex items-center ${centeredOnSmallScreens ? 'lg:-ms-3' : '-ms-3'}`}>
        <IconButton
          icon={dir === 'rtl' ? ChevronRight : ChevronLeft} label={t.budgets.previousMonth}
          onClick={() => onChange(shiftMonth(month, -1))}
        />
        <div className="relative">
          <button
            type="button"
            className="min-h-[44px] min-w-[9.5rem] px-1 text-center font-bold text-[1.0625rem]"
            aria-label={`${t.budgets.month}: ${formatMonthLabel(month, language)}`}
            onClick={openPicker}
          >
            {formatMonthLabel(month, language)}
          </button>
          <input
            ref={pickerRef} type="month" value={month} tabIndex={-1} aria-hidden="true"
            className="absolute bottom-0 start-1/2 w-px h-px opacity-0 pointer-events-none"
            onChange={(event) => { if (event.target.value) onChange(event.target.value); }}
          />
        </div>
        <IconButton
          icon={dir === 'rtl' ? ChevronLeft : ChevronRight} label={t.budgets.nextMonth}
          onClick={() => onChange(shiftMonth(month, 1))}
        />
      </div>
      {month !== thisMonth && (
        <Button variant="quiet" onClick={() => onChange(thisMonth)}>{t.budgets.thisMonth}</Button>
      )}
    </div>
  );
}
