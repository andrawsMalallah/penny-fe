import { useState } from 'react';
import { analyticsApi } from '../../api/endpoints';
import type { AnalyticsPeriod } from '../../api/types';
import { Figure } from '../../components/ui/Figure';
import { FormField } from '../../components/ui/FormField';
import { ListRow } from '../../components/ui/ListRow';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { MoneyPair } from '../../components/ui/MoneyPair';
import { Section } from '../../components/ui/Section';
import { useI18n } from '../../i18n/useI18n';
import { currentMonthYM, getDeviceTimezone, todayYMD } from '../../utils/date';
import { joinDetails } from '../../utils/joinDetails';
import { compareDecimals } from '../../utils/money';
import type { ActivityFilters } from '../../utils/router';
import { useLoaded } from '../../utils/useLoaded';
import { CategoryMark } from '../categories/CategoryMark';
import { BreakdownList } from './BreakdownList';
import { FlowFigures } from './FlowFigures';
import { MonthsChart } from './MonthsChart';
import { SpendingBar } from './SpendingBar';

const PERIODS: AnalyticsPeriod[] = ['this_month', 'previous_month', 'this_year', 'custom'];

interface PeriodReportProps {
  onOpenEntries: (filters: Partial<ActivityFilters>) => void;
  refreshTrigger: number;
}

export function PeriodReport({ onOpenEntries, refreshTrigger }: PeriodReportProps) {
  const { t, categoryLabel } = useI18n();
  const [period, setPeriod] = useState<AnalyticsPeriod>('this_month');
  const [customStart, setCustomStart] = useState(() => `${currentMonthYM()}-01`);
  const [customEnd, setCustomEnd] = useState(() => todayYMD());
  const query = {
    period,
    timezone: getDeviceTimezone(),
    start: period === 'custom' ? customStart : undefined,
    end: period === 'custom' ? customEnd : undefined,
  };
  const periodKey = `${period}/${query.start}/${query.end}/${refreshTrigger}`;
  const summary = useLoaded(() => analyticsApi.getSummary(query), periodKey);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div role="group" aria-label={t.analytics.period} className="penny-pills penny-pills-scroll">
          {PERIODS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={period === option}
              onClick={() => setPeriod(option)}
              className="penny-pill"
            >
              {t.analytics.periods[option]}
            </button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 max-w-md">
            <FormField
              id="analytics-start" label={t.activity.startDate} type="date" dir="ltr" required
              max={customEnd} value={customStart}
              // Clearing the date would ask for a period that has no start.
              onValueChange={(date) => { if (date) setCustomStart(date); }}
            />
            <FormField
              id="analytics-end" label={t.activity.endDate} type="date" dir="ltr" required
              min={customStart} value={customEnd}
              onValueChange={(date) => { if (date) setCustomEnd(date); }}
            />
          </div>
        )}
      </div>

      <LoadedContent source={summary} rows={6}>
        {({ flow, trend, position, categories, accounts, groups, people, ...dates }) => {
          const chartCurrencies = (['IQD', 'USD'] as const).filter((currency) =>
            trend.some((point) =>
              [point[currency].income, point[currency].expense].some((amount) => compareDecimals(amount, '0') > 0)
            )
          );
          return (
            <div className="penny-divided">
              <FlowFigures flow={flow} previousStart={dates.previous_start} previousEnd={dates.previous_end} />

              <div className="penny-divided-columns">
                <BreakdownList
                  key={`categories/${periodKey}`}
                  title={t.analytics.breakdownCategories} emptyTitle={t.analytics.noSpending}
                  firstPage={categories}
                  loadPage={(page) => analyticsApi.getCategories({ ...query, page })}
                >
                  {(row) => {
                    const name = categoryLabel(row);
                    return (
                      <ListRow
                        key={row.category_id}
                        mark={<CategoryMark icon={row.icon} name={name} />}
                        title={name}
                        onOpen={() => onOpenEntries({
                          category: String(row.category_id), start: dates.start, end: dates.end,
                        })}
                      >
                        <SpendingBar name={name} spent={row.spent_iqd} total={flow.IQD.expense} currency="IQD" />
                        <SpendingBar name={name} spent={row.spent_usd} total={flow.USD.expense} currency="USD" />
                      </ListRow>
                    );
                  }}
                </BreakdownList>

                {chartCurrencies.length > 0 && (
                  <Section className="penny-divided-section" title={t.analytics.sixMonthTrend}>
                    <div className="space-y-7">
                      {chartCurrencies.map((currency) => (
                        <MonthsChart key={currency} trend={trend} currency={currency} />
                      ))}
                    </div>
                  </Section>
                )}
              </div>

              <Section className="penny-divided-section" title={t.analytics.positionTitle}>
                <dl className="penny-figures">
                  <Figure label={t.analytics.holdings}>
                    <MoneyPair iqd={position.IQD.holdings} usd={position.USD.holdings} />
                  </Figure>
                  <Figure label={t.debts.directions.owed_to_me}>
                    <MoneyPair iqd={position.IQD.owed_to_me} usd={position.USD.owed_to_me} />
                  </Figure>
                  <Figure label={t.debts.directions.i_owe}>
                    <MoneyPair iqd={position.IQD.i_owe} usd={position.USD.i_owe} />
                  </Figure>
                  <Figure label={t.analytics.netPosition}>
                    <MoneyPair iqd={position.IQD.net_position} usd={position.USD.net_position} />
                  </Figure>
                </dl>
              </Section>

              <div className="penny-divided-columns">
                <BreakdownList
                  key={`accounts/${periodKey}`}
                  title={t.analytics.breakdownAccounts} emptyTitle={t.common.noData}
                  firstPage={accounts}
                  loadPage={(page) => analyticsApi.getAccounts({ ...query, page })}
                >
                  {(row) => (
                    <ListRow
                      key={row.id}
                      title={row.name}
                      detail={joinDetails([row.group_name, row.archived && t.common.archived])}
                      end={<MoneyPair iqd={row.balance_iqd} usd={row.balance_usd} />}
                      onOpen={() => onOpenEntries({ account: String(row.id) })}
                    />
                  )}
                </BreakdownList>
                <BreakdownList
                  key={`groups/${periodKey}`}
                  title={t.analytics.breakdownGroups} emptyTitle={t.common.noData}
                  firstPage={groups}
                  loadPage={(page) => analyticsApi.getGroups({ ...query, page })}
                >
                  {(row) => (
                    <ListRow
                      key={row.id ?? 'ungrouped'}
                      title={row.name || t.analytics.ungrouped}
                      end={<MoneyPair iqd={row.balance_iqd} usd={row.balance_usd} />}
                    />
                  )}
                </BreakdownList>
                <BreakdownList
                  key={`people/${periodKey}`}
                  title={t.analytics.breakdownPeople} emptyTitle={t.debts.noOpenDebts}
                  firstPage={people}
                  loadPage={(page) => analyticsApi.getPeople({ ...query, page })}
                >
                  {(row) => (
                    <ListRow key={row.person_id} title={row.person_name}>
                      {([
                        [t.debts.directions.owed_to_me, row.owed_to_me_iqd, row.owed_to_me_usd],
                        [t.debts.directions.i_owe, row.i_owe_iqd, row.i_owe_usd],
                      ] as const)
                        .filter(([, iqd, usd]) => [iqd, usd].some((amount) => compareDecimals(amount, '0') !== 0))
                        .map(([label, iqd, usd]) => (
                          <span key={label} className="flex justify-between gap-3 text-sm">
                            <span className="text-muted">{label}</span>
                            <span className="text-end font-semibold"><MoneyPair iqd={iqd} usd={usd} /></span>
                          </span>
                        ))}
                    </ListRow>
                  )}
                </BreakdownList>
              </div>
            </div>
          );
        }}
      </LoadedContent>
    </div>
  );
}
