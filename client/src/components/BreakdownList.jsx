import { formatShare } from '../lib/format';
import { KindTile } from './KindTile';
import { InsetList } from './ListGroup';

const BAR_COLOURS = { profit: 'var(--chart-profit)', costs: 'var(--chart-costs)' };

// "Sales by size" and "Costs by category": each row names a category and
// gives its amount and its share of the period's total, with a thin bar
// drawing that share. Every row prints its own numbers, so the list is its
// own table and needs no hover layer. With no rows it says so in one line.
export function BreakdownList({ title, rows, tone, emptyText }) {
  return (
    <section>
      <h2 className="text-title3">{title}</h2>
      <div className="mt-2">
        <InsetList>
          {rows.length === 0 ? (
            <li className="flex min-h-11 items-center px-4 py-2.5 text-body text-label-2">{emptyText}</li>
          ) : (
            rows.map((row) => <BreakdownRow key={row.name} row={row} colour={BAR_COLOURS[tone]} />)
          )}
        </InsetList>
      </div>
    </section>
  );
}

function BreakdownRow({ row, colour }) {
  return (
    <li className="group/row flex items-center gap-3 pl-4">
      {row.item && <KindTile kind="expense" item={row.item} size={28} />}
      {/* The hairline between rows starts at the text, past the tile. */}
      <div className="min-w-0 flex-1 border-t-[0.5px] border-separator py-3 pr-4 group-first/row:border-t-0">
        {/* With large text the amount wraps under the name, at the right,
            instead of running into it. */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="breakdown-name min-w-0 text-body">{row.name}</span>
          <span className="breakdown-value ml-auto shrink-0 whitespace-nowrap text-body tabular-nums">{row.valueText}</span>
        </div>
        <div className="mt-2 flex items-center gap-3">
          {/* The bar repeats the percentage beside it, so it's hidden from
              screen readers, which read the number instead. */}
          <div aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-fill">
            <div className="h-full rounded-full" style={{ width: `${row.share * 100}%`, background: colour }} />
          </div>
          <span className="w-10 shrink-0 text-right text-footnote text-label-2 tabular-nums">{formatShare(row.share)}</span>
        </div>
      </div>
    </li>
  );
}
