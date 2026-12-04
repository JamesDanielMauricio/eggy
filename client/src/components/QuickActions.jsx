import { Egg, HandCoins, NotebookPen, Receipt } from 'lucide-react';

const ACTIONS = [
  { kind: 'sale', label: 'Sale', Icon: HandCoins },
  { kind: 'expense', label: 'Expense', Icon: Receipt },
  { kind: 'harvest', label: 'Harvest', Icon: Egg },
];

// The four shortcuts under the card: three open the Add sheet on that kind of
// entry, and Unpaid goes to the sales still owed. Each circle is 56px, the
// largest tap target in the app.
export function QuickActions({ unpaidCount, onAdd, onUnpaid }) {
  return (
    // Four across while each column has at least 4rem (64px at normal text
    // size, enough on a 320px phone). The minimum is in rem, so large text,
    // which makes the circles and labels wider, drops to fewer columns
    // instead of overlapping them.
    <div className="grid grid-cols-[repeat(auto-fit,minmax(4rem,1fr))] gap-2">
      {ACTIONS.map(({ kind, label, Icon }) => (
        <Action key={kind} label={label} onClick={() => onAdd(kind)}>
          <Icon size={24} strokeWidth={2} className="text-tint" aria-hidden="true" />
        </Action>
      ))}
      <Action
        label="Unpaid"
        // Spoken as "Unpaid sales, 3" so the count isn't lost with the badge hidden.
        ariaLabel={unpaidCount > 0 ? `Unpaid sales, ${unpaidCount}` : 'Unpaid sales'}
        onClick={onUnpaid}
        badge={unpaidCount > 0 ? unpaidCount : null}
      >
        <NotebookPen size={24} strokeWidth={2} className="text-tint" aria-hidden="true" />
      </Action>
    </div>
  );
}

function Action({ label, ariaLabel, onClick, badge, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="quick-action flex flex-col items-center gap-2 active:opacity-60"
    >
      <span className="quick-action-circle relative grid size-14 place-items-center rounded-full bg-surface">
        {children}
        {badge !== null && badge !== undefined && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-badge px-1.5 text-caption font-semibold text-white"
          >
            {badge}
          </span>
        )}
      </span>
      <span className="text-footnote text-label">{label}</span>
    </button>
  );
}
