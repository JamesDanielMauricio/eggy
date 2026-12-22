import { ArrowDown, ArrowUp } from 'lucide-react';
import { HeroAmount } from './HeroAmount';
import { formatCurrency } from '../lib/format';

const ARROWS = { up: ArrowUp, down: ArrowDown };

// Home's answer to "how are we doing?", said as a sentence with the figure
// big in the middle of it, then how that compares with before, then the two
// amounts it comes from. It's for reading only. The words come from
// resultSentence() and changeText() in lib/summary.js.
export function BalanceCard({ sentence, change, emptyLedger, paidSales, expenses }) {
  const line = emptyLedger ? { text: 'Nothing recorded yet. Start with a button below.', direction: null } : change;
  const Arrow = ARROWS[line.direction];
  return (
    <section aria-label="Profit or loss" className="balance-card">
      {/* One paragraph, so a screen reader hears one sentence. The spaces are
          written out because the figure is a block, which hides them from the
          eye but not from the ear. */}
      <p className="result-sentence text-sentence">
        {sentence.before}{' '}
        <HeroAmount value={sentence.value} meaning={sentence.made ? 'made' : 'lost'} />{' '}
        {sentence.after}
      </p>
      {/* Green only when things got better. The arrow and the words say it
          too, so the colour is never the only sign. With large text the line
          wraps, so it has a box's corners rather than full round ends, and
          the arrow stays beside the first line (a box one line tall, 1lh). */}
      <p className={`change-pill mt-2.5 flex w-fit items-start gap-1.5 rounded-box px-3 py-1.5 text-footnote font-extrabold ${line.direction === 'up' ? 'bg-up-bg text-up-text' : 'bg-surface text-label'}`}>
        {Arrow && (
          <span className="flex h-[1lh] shrink-0 items-center">
            <Arrow className="size-[1.1em]" strokeWidth={2.75} aria-hidden="true" />
          </span>
        )}
        <span className="min-w-0 text-pretty">{line.text}</span>
      </p>
      <dl className="mt-3 flex flex-wrap gap-2.5">
        <StatBox label="Paid sales" amount={paidSales} />
        <StatBox label="Expenses" amount={expenses} />
      </dl>
    </section>
  );
}

// Side by side while each has 8rem (the smallest phone just fits two) and room
// for its whole amount; when large text or a huge amount needs more, the
// second one drops under the first.
function StatBox({ label, amount }) {
  return (
    <div className="stat-box max-w-full flex-[1_1_8rem] rounded-box bg-surface px-3.5 py-2.5">
      <dt className="text-small text-label-2">{label}</dt>
      <dd className="text-headline break-words tabular-nums">{formatCurrency(amount)}</dd>
    </div>
  );
}
