import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PERIOD_UNITS } from '../lib/labels';

// ‹ December 2026 ›: which period Home is showing, and the way to the ones
// before and after it. The arrows sit here rather than on the chart because
// they change everything under them, not just the bars.
//
// The name takes the room between the arrows and wraps there, so neither
// arrow leaves the screen however long it is ("Dec 29, 2025–Jan 4, 2026") or
// large the text. A single word too long for the room breaks as a last resort.
export function PeriodStepper({ granularity, name, canPrev, canNext, onPrev, onNext }) {
  const unit = PERIOD_UNITS[granularity];
  return (
    <div className="flex items-center gap-[8px]">
      <Arrow label={`Previous ${unit}`} Icon={ChevronLeft} can={canPrev} onClick={onPrev} />
      <p className="balance-period min-w-0 flex-1 text-center text-title3 text-balance [overflow-wrap:anywhere]">{name}</p>
      <Arrow label={`Next ${unit}`} Icon={ChevronRight} can={canNext} onClick={onNext} />
    </div>
  );
}

// 44px in px, not rem: it holds only an icon, which keeps its size as the
// text grows, and the room is better spent on the name.
// At the ends an arrow is aria-disabled rather than disabled, and ignores
// the press: a disabled button drops keyboard focus to the page, so
// › pressed onto the last period sent the next Tab back to the top.
function Arrow({ label, Icon, can, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={can ? onClick : undefined}
      aria-disabled={!can || undefined}
      className="flex size-[44px] shrink-0 items-center justify-center rounded-full bg-surface not-aria-disabled:hover:bg-fill not-aria-disabled:active:bg-fill aria-disabled:opacity-30"
    >
      <Icon size={22} strokeWidth={2.5} aria-hidden="true" />
    </button>
  );
}
