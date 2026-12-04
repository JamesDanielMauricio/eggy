import { KindTile } from './KindTile';

// The amount's colour comes from the entry's tone (set in lib/activity.js):
// green for money in, orange for utang, plain for money out, grey for eggs.
const TONE_CLASS = {
  positive: 'text-positive',
  pending: 'text-pending',
  label: 'text-label',
  secondary: 'text-label-2',
};

// One entry as a row of a list: its tile, title and one-line subtitle on the
// left, the amount on the right (with "Unpaid" under it for utang). The whole
// row is one button, because tapping it opens the entry's details. Used by
// Activity and by the Overview's Latest section, so both read the same.
export function ActivityRow({ entry, onOpen }) {
  return (
    <li className="group/row">
      <button
        type="button"
        onClick={() => onOpen?.(entry.key)}
        // The pressed colour follows the list's rounded corners on the first
        // and last rows; the focus ring sits just inside the row so no
        // neighbour can cut it off.
        className="activity-row flex min-h-[60px] w-full items-stretch pl-4 text-left hover:bg-fill focus-visible:-outline-offset-2 active:bg-fill group-first/row:rounded-t-xl group-last/row:rounded-b-xl"
      >
        <span className="my-auto mr-3 flex">
          <KindTile kind={entry.kind} item={entry.kind === 'expense' ? entry.title : undefined} />
        </span>
        {/* The hairline between rows starts at the text, past the tile. */}
        <span className="flex min-w-0 flex-1 items-center gap-3 border-t-[0.5px] border-separator py-2.5 pr-4 group-first/row:border-t-0">
          <span className="min-w-0 flex-1">
            <span className="row-title block truncate text-body">{entry.title}</span>
            <span className="row-subtitle block truncate text-subhead text-label-2">{entry.subtitle}</span>
          </span>
          <span className="shrink-0 text-right">
            <span className={`block whitespace-nowrap text-body tabular-nums ${TONE_CLASS[entry.tone]}`}>{entry.amountText}</span>
            {entry.pending && <span className="block text-subhead text-pending">Unpaid</span>}
          </span>
        </span>
      </button>
    </li>
  );
}
