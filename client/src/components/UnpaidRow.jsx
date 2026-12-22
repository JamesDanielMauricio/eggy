import { ChevronRight, Clock } from 'lucide-react';
import { formatCurrency } from '../lib/format';

// Money still owed to the farm (utang), and the way to those sales. It's
// all-time, not the chosen period's: utang is owed until it's paid. Home only
// shows it while something is unpaid.
//
// The words and the amount share a line while the words have 9rem beside it;
// a bigger amount, or larger text, drops onto a line of its own.
export function UnpaidRow({ count, total, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="unpaid-row flex w-full items-center gap-2.5 rounded-button bg-utang-row px-3.5 py-3 text-left text-subhead font-extrabold hover:brightness-95 active:brightness-90"
    >
      <Clock size={20} strokeWidth={2.25} className="shrink-0 text-pending" aria-hidden="true" />
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
        <span className="min-w-0 flex-[1_1_9rem]">{count} {count === 1 ? 'sale' : 'sales'} not paid yet (utang)</span>{' '}
        <span className="unpaid-amount ml-auto min-w-0 text-right font-black tabular-nums [overflow-wrap:anywhere]">{formatCurrency(total)}</span>
      </span>
      <ChevronRight size={18} strokeWidth={2.25} className="shrink-0 text-label-2" aria-hidden="true" />
    </button>
  );
}
