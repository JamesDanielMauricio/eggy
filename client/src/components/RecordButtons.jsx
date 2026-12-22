import { KINDS, KIND_FILL, KIND_ICON, RECORD_LABEL } from './kinds';

// The way to add anything to the ledger: one big button for each kind of
// record, in that kind's colour, saying in words what it does.
//
// Three of them share a row, icon above words, whenever the row is at least
// 17.5rem wide: that's three 88px buttons and their gaps, what the smallest
// phone (320px) has room for. It's a container query (@min-…), so it asks
// about the room these buttons really have, and in rem, so large text counts
// as less room: then each becomes a full-width row, icon beside words.
// `kinds` can be fewer, for a screen that's about one kind; those are
// always full-width rows.
export function RecordButtons({ onRecord, kinds = KINDS }) {
  const across = kinds.length === 3;
  return (
    <div className="@container">
      <div className={`grid gap-2 ${across ? '@min-[17.5rem]:grid-cols-3' : ''}`}>
        {kinds.map((kind) => {
          const Icon = KIND_ICON[kind];
          return (
            <button
              key={kind}
              type="button"
              data-kind={kind}
              onClick={() => onRecord(kind)}
              className={`record-button flex min-h-14 items-center gap-3 rounded-record px-4 py-3 text-left text-[1rem] leading-[1.2] font-black ${KIND_FILL[kind]} text-on-kind hover:brightness-95 active:brightness-90 ${across ? '@min-[17.5rem]:min-h-[6.5rem] @min-[17.5rem]:flex-col @min-[17.5rem]:items-start @min-[17.5rem]:justify-between @min-[17.5rem]:gap-2 @min-[17.5rem]:px-2.5' : ''}`}
            >
              <Icon size={28} strokeWidth={2.25} className="shrink-0" aria-hidden="true" />
              <span>{RECORD_LABEL[kind]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
