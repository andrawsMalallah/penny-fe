import { PageHeader } from '../../components/ui/PageHeader';
import { Segments } from '../../components/ui/Segments';
import { useI18n } from '../../i18n/useI18n';
import { currentMonthYM } from '../../utils/date';
import type { ActivityFilters } from '../../utils/router';
import { MonthlyReview } from './MonthlyReview';
import { PeriodReport } from './PeriodReport';

export type AnalyticsView = 'period' | 'monthly';

interface AnalyticsPageProps {
  view: AnalyticsView;
  /** The reviewed month; the current one when the address names none. */
  month?: string;
  onChangeView: (view: AnalyticsView, month?: string) => void;
  /** Opens Activity with only the entries behind a number. */
  onOpenEntries: (filters: Partial<ActivityFilters>) => void;
  /** Changes when an entry is saved from the New Entry button, so the page loads again. */
  refreshTrigger: number;
}

export function AnalyticsPage({
  view, month, onChangeView, onOpenEntries, refreshTrigger,
}: AnalyticsPageProps) {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t.analytics.title} />
      <Segments
        forPage
        label={t.analytics.title}
        options={[
          { value: 'period', label: t.analytics.tabPeriod },
          { value: 'monthly', label: t.analytics.tabMonthly },
        ]}
        value={view}
        onChange={(next) => onChangeView(next)}
      />
      {view === 'period' ? (
        <PeriodReport onOpenEntries={onOpenEntries} refreshTrigger={refreshTrigger} />
      ) : (
        <MonthlyReview
          month={month || currentMonthYM()}
          onChangeMonth={(next) => onChangeView('monthly', next)}
          refreshTrigger={refreshTrigger}
        />
      )}
    </>
  );
}
