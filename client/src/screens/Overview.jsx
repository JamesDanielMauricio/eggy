import { BalanceCard } from '../components/BalanceCard';
import { LargeTitle } from '../components/LargeTitle';
import { QuickActions } from '../components/QuickActions';
import { Segmented } from '../components/Segmented';
import { periodName } from '../lib/labels';
import { getPeriodDefaultValue } from '../lib/periods';
import { changeFor, changeText, periodSummary, unpaidSummary } from '../lib/summary';

const PERIODS = [
  { value: 'daily', label: 'Day' },
  { value: 'weekly', label: 'Week' },
  { value: 'monthly', label: 'Month' },
  { value: 'yearly', label: 'Year' },
];

// The first tab. So far: the title, the period control that scopes the
// screen, the balance card and the quick actions. `notice` is the "Updating…"
// pill or the refresh banner, which AppShell decides on because they're about
// the whole ledger.
export function Overview({ ledger, today, state, onStateChange, onAdd, onShowUnpaid, account, notice }) {
  const { granularity, selected } = state;
  const summary = periodSummary(ledger, granularity, selected);
  const change = changeText(changeFor(ledger, granularity, selected, today));
  const emptyLedger = ledger.sales.length + ledger.expenses.length + ledger.harvests.length === 0;

  // Picking a period always lands on the current one (today, this week...),
  // never on whichever one was selected before.
  function changeGranularity(next) {
    const now = getPeriodDefaultValue(next);
    onStateChange({ ...state, granularity: next, selected: now, windowEnd: now });
  }

  return (
    <>
      <LargeTitle title="Overview" trailing={account} below={notice} />
      <div className="mt-4">
        <Segmented name="granularity" label="Period" size="sm" options={PERIODS} value={granularity} onChange={changeGranularity} />
      </div>
      <div className="mt-6">
        <BalanceCard
          periodName={periodName(granularity, selected, today)}
          net={summary.net}
          change={change}
          revenue={summary.revenue}
          costs={summary.costs}
          emptyLedger={emptyLedger}
        />
      </div>
      <div className="mt-6">
        <QuickActions unpaidCount={unpaidSummary(ledger.sales).count} onAdd={onAdd} onUnpaid={onShowUnpaid} />
      </div>
    </>
  );
}
