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
        className="activity-row flex min-h-[60px] w-full items-stretch pl-4 text-left hover:bg-fill focus-visible:-outline-offset-2 active:bg-fill group-first/row:rounded-t-card group-last/row:rounded-b-card"
      >
        <span className="my-auto mr-3 flex">
          <KindTile kind={entry.kind} item={entry.kind === 'expense' ? entry.title : undefined} />
        </span>
        {/* The hairline between rows starts at the text, past the tile.
            The text keeps at least 7rem beside the amount; when large text
            leaves less than that, the amount wraps under it, at the right,
            instead of squeezing the title down to its first letter.
            The title and subtitle stay on one line each, cut short with
            "…" when too long. But once this part of the row is under 12rem
            wide they wrap instead. A rem grows with the text size, so that
            only happens with large text, never at the usual size, even on
            a 320px phone (13rem there). Cut short at 200%, even "1,033
            good · 8 rejected" lost its last part. */}
        <span className="@container flex min-w-0 flex-1 flex-wrap items-center gap-x-3 border-t-[0.5px] border-separator py-2.5 pr-4 group-first/row:border-t-0">
          <span className="min-w-0 flex-[1_1_7rem]">
            <span className="row-title block truncate text-body @max-[12rem]:whitespace-normal @max-[12rem]:break-words">{entry.title}</span>
            <span className="row-subtitle block truncate text-subhead text-label-2 @max-[12rem]:whitespace-normal @max-[12rem]:break-words">{entry.subtitle}</span>
          </span>
          <span className="ml-auto shrink-0 text-right">
            <span className={`block whitespace-nowrap text-body tabular-nums ${TONE_CLASS[entry.tone]}`}>{entry.amountText}</span>
            {entry.pending && <span className="block text-subhead text-pending">Unpaid</span>}
          </span>
        </span>
      </button>
    </li>
  );
}
