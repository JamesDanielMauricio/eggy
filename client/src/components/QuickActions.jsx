import { CalendarDays, Egg, HandCoins, History, NotebookPen, Receipt, TrendingDown, TrendingUp } from 'lucide-react';

// The bottom row's shortcuts into Activity, already filtered. Their names
// say "list" because "Sales" and "Harvest" are also tabs over the big
// number, and a screen reader would otherwise hear two controls with one
// name that do different things.
const LISTS = [
  { filter: 'sales', label: 'Sales', ariaLabel: 'Sales list', Icon: TrendingUp },
  { filter: 'expenses', label: 'Expenses', ariaLabel: 'Expenses list', Icon: TrendingDown },
  { filter: 'harvests', label: 'Harvests', ariaLabel: 'Harvests list', Icon: CalendarDays },
  { filter: 'all', label: 'All', ariaLabel: 'All activity', Icon: History },
];

const ADDS = [
  { kind: 'sale', label: 'Sale', Icon: HandCoins },
  { kind: 'expense', label: 'Expense', Icon: Receipt },
  { kind: 'harvest', label: 'Harvest', Icon: Egg },
];

// The icon grid under the big number, as in a money app's services grid:
// one grey card, two rows of plain one-colour icons. The top row records
// (three open the Add sheet on that kind of entry, Unpaid goes to the sales
// still owed); the bottom row opens Activity filtered to one kind.
export function QuickActions({ unpaidCount, onAdd, onUnpaid, onShowActivity }) {
  return (
    // Four columns at most: a column is never narrower than a quarter of
    // the card (less the gaps) or than 4.5rem, whichever is wider. The 4.5rem
    // is in rem, so large text widens it and the grid drops to fewer
    // columns instead of overlapping its labels.
    <div className="grid grid-cols-[repeat(auto-fit,minmax(max(4.5rem,calc((100%-1.5rem)/4)),1fr))] gap-2 rounded-2xl bg-surface p-2">
      {ADDS.map(({ kind, label, Icon }) => (
        <Action key={kind} label={label} Icon={Icon} onClick={() => onAdd(kind)} />
      ))}
      <Action
        label="Unpaid"
        Icon={NotebookPen}
        // Spoken as "Unpaid sales, 3" so the count isn't lost with the badge hidden.
        ariaLabel={unpaidCount > 0 ? `Unpaid sales, ${unpaidCount}` : 'Unpaid sales'}
        onClick={onUnpaid}
        badge={unpaidCount > 0 ? unpaidCount : null}
      />
      {LISTS.map(({ filter, label, ariaLabel, Icon }) => (
        <Action key={filter} label={label} ariaLabel={ariaLabel} Icon={Icon} onClick={() => onShowActivity?.({ filter, query: '' })} />
      ))}
    </div>
  );
}

// One cell: a 24px line icon in the text colour over its label. The whole
// cell is the button (at least 44px each way), and it darkens a little on
// hover and press.
function Action({ label, ariaLabel, Icon, onClick, badge }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="quick-action flex min-h-11 min-w-11 flex-col items-center gap-1.5 rounded-xl px-1 py-3 text-label hover:bg-fill active:bg-fill"
    >
      <span className="relative">
        <Icon size={24} strokeWidth={2} aria-hidden="true" />
        {badge !== null && badge !== undefined && (
          <span
            aria-hidden="true"
            className="absolute -right-3 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-badge px-1.5 text-caption font-semibold text-white"
          >
            {badge}
          </span>
        )}
      </span>
      <span className="text-footnote">{label}</span>
    </button>
  );
}
