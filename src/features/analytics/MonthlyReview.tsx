import { analyticsApi } from '../../api/endpoints';
import { ListRow } from '../../components/ui/ListRow';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { MonthSwitcher } from '../../components/ui/MonthSwitcher';
import { EmptyState } from '../../components/ui/PageHeader';
import { Section } from '../../components/ui/Section';
import { useI18n } from '../../i18n/useI18n';
import { getDeviceTimezone } from '../../utils/date';
import { loadAllPages } from '../../utils/loadPages';
import { useLoaded } from '../../utils/useLoaded';
import { BudgetUsage } from '../budgets/BudgetUsage';
import { CategoryMark } from '../categories/CategoryMark';
import { FlowFigures } from './FlowFigures';
import { SpendingBar } from './SpendingBar';

interface MonthlyReviewProps {
  month: string;
  onChangeMonth: (month: string) => void;
  refreshTrigger: number;
}

/** One month beside the month before it. */
export function MonthlyReview({ month, onChangeMonth, refreshTrigger }: MonthlyReviewProps) {
  const { t, categoryLabel } = useI18n();
  const review = useLoaded(async () => {
    const loadPage = (page: number) =>
      analyticsApi.getMonthlyReview({ month, timezone: getDeviceTimezone(), page });
    const firstPage = await loadPage(1);
    const budgets = await loadAllPages(async (page) =>
      (page === 1 ? firstPage : await loadPage(page)).budgets);
    return { ...firstPage, budgets };
  }, `${month}/${refreshTrigger}`);

  return (
    <div className="space-y-6">
      <MonthSwitcher month={month} onChange={onChangeMonth} />
      <LoadedContent source={review} rows={6}>
        {({ flow, top_categories: topCategories, budgets, ...dates }) => {
          const currencies = (['IQD', 'USD'] as const).filter((currency) => topCategories[currency].length > 0);
          return (
            <div className="penny-divided">
              <FlowFigures flow={flow} previousStart={dates.previous_start} previousEnd={dates.previous_end} />
              <div className="penny-divided-columns">
                <Section className="penny-divided-section" title={t.analytics.topCategories}>
                  {currencies.length === 0 ? (
                    <EmptyState title={t.analytics.noSpending} />
                  ) : (
                    <div className="space-y-5">
                      {currencies.map((currency) => (
                        <div key={currency}>
                          {currencies.length > 1 && <h3 className="text-sm text-muted">{currency}</h3>}
                          <ul className="penny-rows">
                            {topCategories[currency].map((category) => {
                              const name = categoryLabel(category);
                              return (
                                <ListRow
                                  key={category.category_id}
                                  mark={<CategoryMark icon={category.icon} name={name} />}
                                  title={name}
                                >
                                  <SpendingBar
                                    name={name} spent={category.spent}
                                    total={flow[currency].expense} currency={currency}
                                  />
                                </ListRow>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </Section>
                <Section className="penny-divided-section" title={t.analytics.budgetProgress}>
                  {budgets.length === 0 ? (
                    <EmptyState title={t.budgets.noBudgets} />
                  ) : (
                    <ul className="penny-rows">
                      {budgets.map((budget) => {
                        const name = categoryLabel(budget);
                        return (
                          <ListRow
                            key={budget.category_id}
                            mark={<CategoryMark icon={budget.icon} name={name} />}
                            title={name}
                          >
                            <BudgetUsage budget={budget} name={name} />
                          </ListRow>
                        );
                      })}
                    </ul>
                  )}
                </Section>
              </div>
            </div>
          );
        }}
      </LoadedContent>
    </div>
  );
}
