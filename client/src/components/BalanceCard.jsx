import { ArrowDown, ArrowUp } from 'lucide-react';
import { HeroAmount } from './HeroAmount';
import { formatCurrency } from '../lib/format';

const ARROWS = { up: ArrowUp, down: ArrowDown };

// The Overview's headline: the selected period's profit, how it compares
// with the one before, and what came in and went out. It's for reading
// only, so nothing on it responds to a tap. All text is white because the
// card is always blue (in light and dark), and white on it passes contrast.
export function BalanceCard({ periodName, net, change, revenue, costs, emptyLedger }) {
  const Arrow = ARROWS[change?.direction];
  return (
    <section
      aria-label="Net profit"
      className="balance-card rounded-[20px] p-5 text-white shadow-[0_8px_24px_-8px_rgba(20,99,232,0.45)] dark:shadow-none"
      style={{ background: 'linear-gradient(var(--card-a), var(--card-b))' }}
    >
      <div className="flex items-baseline justify-between gap-3 text-subhead">
        <span>Net profit</span>
        <span className="balance-period text-right">{periodName}</span>
      </div>
      <div className="mt-1">
        <HeroAmount value={net} />
      </div>
      {/* The row keeps its height whichever of the three it holds, so the
          card doesn't jump when the period changes. */}
      <div className="mt-3 flex min-h-7 items-center">
        {emptyLedger ? (
          <p className="text-footnote font-semibold">No entries yet</p>
        ) : change && (
          // White at 14%, not the 18% first planned: the white wash lifts
          // the blue behind the pill's white text, and at 18% that came to
          // 4.3:1 in light mode, under the 4.5:1 that 13px text needs. At
          // 14% it's at least 4.6:1 where the gradient is lightest.
          // The arrow is a line icon like the rest of the app's glyphs. It's
          // 1em, so it always matches the pill's text, large text included,
          // with a slightly heavier stroke to sit with the semibold letters.
          // Hidden from screen readers, which hear "Up" or "Down" instead.
          <p className="change-pill inline-flex items-center gap-1 rounded-full bg-white/14 px-3 py-1 text-footnote font-semibold">
            {Arrow && <Arrow className="size-[1em] shrink-0" strokeWidth={2.5} aria-hidden="true" />}
            <span aria-hidden="true">{change.text}</span>
            <span className="sr-only">{change.spoken}</span>
          </p>
        )}
      </div>
      {/* Wraps onto two lines when two long amounts won't fit side by side. */}
      <div className="mt-5 flex flex-wrap justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-footnote">Revenue</p>
          <p className="balance-revenue text-headline tabular-nums">{formatCurrency(revenue)}</p>
        </div>
        <div className="min-w-0">
          <p className="text-footnote">Costs</p>
          <p className="balance-costs text-headline tabular-nums">{formatCurrency(costs)}</p>
        </div>
      </div>
    </section>
  );
}
