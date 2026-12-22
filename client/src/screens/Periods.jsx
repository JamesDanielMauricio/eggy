import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Choices, DateField } from '../components/FormFields';
import { allDates, boardSpan, periodRows, rangeProblem } from '../lib/board';
import { formatCount, formatCurrency, formatEggs } from '../lib/format';
import { allTimeProfit, resultSentence } from '../lib/summary';

const SPANS = [
  { value: 'daily', label: 'Days', title: 'Your days' },
  { value: 'weekly', label: 'Weeks', title: 'Your weeks' },
  { value: 'monthly', label: 'Months', title: 'Your months' },
  { value: 'yearly', label: 'Years', title: 'Your years' },
  { value: 'range', label: 'Dates', title: 'Any dates' },
];
const PAGE = 60;

// Every board there is to open, as rows with a bar each: the profit chart, in a
// form that needs no axes. It opens on the kind of board that was showing.
export function Periods({ ledger, board, today, account, onChoose, onBack }) {
  const [span, setSpan] = useState(board.g);
  const titleRef = useRef(null);
  useLayoutEffect(() => { titleRef.current.focus({ preventScroll: true }); }, []);
  const { made, value } = resultSentence(allTimeProfit(ledger.sales, ledger.expenses), '');

  return (
    <main className="board" data-periods>
      <div className="bar">
        <button type="button" className="pill on-band on-colour" onClick={onBack}>
          <ChevronLeft size={22} aria-hidden="true" />
          Back
        </button>
        <span className="flex-1" />
        {account}
      </div>
      <div className="periods">
        <div className="periods-inner">
          <h1 ref={titleRef} tabIndex={-1} className="title-focus text-heading font-heavy">{SPANS.find((s) => s.value === span).title}</h1>
          <button type="button" className="all-time pill mt-1 -ml-3.5 hover:bg-softer text-left" onClick={() => onChoose(allDates(ledger, today))}>
            <span className="font-normal">All time, you {made ? 'made' : 'lost'} <b>{formatCurrency(value)}</b></span>
            <ChevronRight size={18} className="shrink-0" aria-hidden="true" />
          </button>
          <div className="mt-2 max-w-md">
            <Choices name="span" label="Show by" options={SPANS} value={span} onChange={setSpan} />
          </div>
          {span === 'range'
            ? <DatesForm board={board} today={today} onChoose={onChoose} />
            : <Rows key={span} ledger={ledger} g={span} today={today} onChoose={onChoose} />}
        </div>
      </div>
    </main>
  );
}

function Rows({ ledger, g, today, onChoose }) {
  const [limit, setLimit] = useState(PAGE);
  const rows = useMemo(() => periodRows(ledger, g, today), [ledger, g, today]);
  // Every bar is drawn against the biggest result of them all, so making the
  // list longer never changes the ones already showing.
  const biggest = Math.max(...rows.map((row) => Math.abs(row.net)));
  return (
    <div className="mt-2">
      {rows.slice(0, limit).map((row) => (
        <button key={row.board.value} type="button" className="period" data-period={row.board.value} onClick={() => onChoose(row.board)}>
          <b>{row.name}</b>{' '}
          <b>{formatCurrency(row.net)}</b>
          {row.net !== 0 && <span className="period-bar" data-lost={row.net < 0 || undefined} style={{ width: `${Math.max(1, (Math.abs(row.net) / biggest) * 100)}%` }} />}{' '}
          <span className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted">
            {row.current && <span>So far</span>}{' '}
            <span>Paid sales {formatCurrency(row.revenue)}</span>{' '}
            <span>Expenses {formatCurrency(row.costs)}</span>{' '}
            <span>{formatEggs(row.eggs)} harvested</span>{' '}
            {row.unpaid > 0 && <span className="rounded-box bg-tag px-1.5 text-label-ink">{formatCount(row.unpaid)} not paid</span>}
          </span>
        </button>
      ))}
      {rows.length > limit && (
        <button type="button" className="show-more pill mt-3" onClick={() => setLimit(limit + PAGE)}>Show more</button>
      )}
    </div>
  );
}

function DatesForm({ board, today, onChoose }) {
  const span = boardSpan(board);
  const [from, setFrom] = useState(span.from);
  const [to, setTo] = useState(span.from <= today && span.to > today ? today : span.to);
  const [problem, setProblem] = useState(null);
  const problemId = useId();
  const change = (set) => (value) => { set(value); setProblem(null); };

  function handleSubmit(event) {
    event.preventDefault();
    const wrong = rangeProblem(from, to);
    if (wrong) setProblem(wrong);
    else onChoose({ g: 'range', from, to });
  }

  return (
    <form noValidate className="mt-4 grid max-w-md gap-3" onSubmit={handleSubmit}>
      <div className="two">
        <DateField label="From" name="from" value={from} today={today} onChange={change(setFrom)} invalid={Boolean(problem)} describedBy={problemId} />
        <DateField label="To" name="to" value={to} today={today} onChange={change(setTo)} invalid={Boolean(problem)} describedBy={problemId} />
      </div>
      {problem && <p id={problemId} role="alert" className="field-error">{problem}</p>}
      <button type="submit" className="pill go main-button on-colour">Show these dates</button>
    </form>
  );
}
