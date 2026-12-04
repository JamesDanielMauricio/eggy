import { ChevronRight } from 'lucide-react';

// A block of rows on the surface colour with rounded corners, sitting flat
// on the grey page, as in iPhone's settings. It's a real list (<ul>), so a
// screen reader says how many rows it holds and can step through them. The
// role repeats what <ul> already says because Safari drops a list's role
// once its bullets are styled away (Tailwind's base does that to every
// list), and VoiceOver would then never say "list, 6 items".
export function InsetList({ children }) {
  return <ul role="list" className="rounded-xl bg-surface">{children}</ul>;
}

// One row: a label on the left, its value on the right, and an optional
// line under the value in secondary text. A value of null means there's
// nothing to show, which reads as a dash (and the line under it goes too).
// With onClick the whole row is one button, with a chevron saying so.
//
// When the label and value don't fit side by side (large text), the value
// wraps onto a line of its own under the label, still at the right, rather
// than being drawn over the label; only then can a long value wrap too.
export function ListRow({ label, value, sub, onClick }) {
  const missing = value === null || value === undefined;
  const content = (
    // The hairline between rows starts where the text starts rather than at
    // the list's edge, as on iPhone. The first row has none above it.
    <span className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center gap-x-3 border-t-[0.5px] border-separator py-2.5 pr-4 group-first/row:border-t-0">
      <span className="list-row-label min-w-0 flex-auto text-body">{label}</span>
      <span className="ml-auto min-w-0 text-right">
        <span className={`list-row-value block text-body tabular-nums ${missing ? 'text-label-2' : ''}`}>
          {missing ? '—' : value}
        </span>
        {!missing && sub && <span className="list-row-sub block text-subhead text-label-2">{sub}</span>}
      </span>
      {onClick && <ChevronRight size={17} className="-mr-1 shrink-0 text-label-2" aria-hidden="true" />}
    </span>
  );
  return (
    <li className="group/row">
      {onClick ? (
        // The pressed colour follows the list's rounded corners on the first
        // and last rows. The focus ring is drawn just inside the row, so it
        // stays whole however the rows are stacked.
        <button
          type="button"
          onClick={onClick}
          className="flex w-full pl-4 text-left hover:bg-fill focus-visible:-outline-offset-2 active:bg-fill group-first/row:rounded-t-xl group-last/row:rounded-b-xl"
        >
          {content}
        </button>
      ) : (
        <div className="flex pl-4">{content}</div>
      )}
    </li>
  );
}
