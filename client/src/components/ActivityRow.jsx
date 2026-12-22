import { KindTile } from './KindTile';

// The amount's colour comes from the entry's tone (set in lib/activity.js):
// green for money in, plain for money out, grey for eggs. Utang is plain too,
// since the money hasn't come in; its pink tag is what marks it.
const TONE_CLASS = {
  positive: 'text-positive',
  pending: 'text-label',
  label: 'text-label',
  secondary: 'text-label-2',
};

// One entry as a row of a list: its tile, what happened and a line about it on
// the left, the amount on the right (with an "Unpaid" tag under it for utang).
// The whole row is one button, because tapping it opens the entry's details.
// Used by Records and by Home's Latest records, so both read the same.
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
          <KindTile kind={entry.kind} item={entry.record.item} />
        </span>
        {/* The hairline between rows starts at the text, past the tile.
            The text keeps at least 7rem beside the amount; when a 320px
            phone or large text leaves less than that, the amount wraps under
            it, at the right, instead of squeezing the title into a column of
            single words.
            The title is the record itself, so it wraps and is never cut
            short. The line under it (a note can run to a paragraph) stays
            on one line, ending in "…". But once this part of the row is
            under 12rem wide it wraps too. A rem grows with the text size,
            so that only happens with large text, never at the usual size,
            even on a 320px phone. Cut short at 200%, even "1,033 good ·
            8 rejected" lost its last part. */}
        <span className="@container flex min-w-0 flex-1 flex-wrap items-center gap-x-3 border-t-[0.5px] border-separator py-2.5 pr-4 group-first/row:border-t-0">
          <span className="min-w-0 flex-[1_1_7rem]">
            <span className="row-title block break-words text-record">{entry.title}</span>
            {entry.subtitle && <span className="row-subtitle block truncate text-footnote text-label-2 @max-[12rem]:whitespace-normal @max-[12rem]:break-words">{entry.subtitle}</span>}
          </span>
          <span className="ml-auto shrink-0 text-right">
            <span className={`block whitespace-nowrap text-record tabular-nums ${TONE_CLASS[entry.tone]}`}>{entry.amountText}</span>
            {entry.pending && <span className="unpaid-tag mt-0.5 ml-auto block w-max rounded-full bg-utang px-2 py-px text-small font-extrabold text-on-kind">Unpaid</span>}
          </span>
        </span>
      </button>
    </li>
  );
}
