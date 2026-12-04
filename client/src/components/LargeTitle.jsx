import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// The compact bar's height below the status bar (the safe area). Shared
// with the Overview's sticky left column, which holds just under the bar.
// It's defined in index.css, because the page's scroll padding needs it too.
export const COMPACT_BAR_HEIGHT = 'var(--compact-bar-height)';

// A tab's 34px title, with an optional button beside it (`trailing`),
// something between the two (`accessory`: the Overview's period control, on
// wide screens) and content under it (`below`). Once the title scrolls up
// out of sight, a compact bar fades in at the top with the same title, as on
// an iPhone, so the owner still knows which tab they're on. The bar is
// aria-hidden: the h1 stays in the page, and a screen reader would otherwise
// hear the title twice.
export function LargeTitle({ title, accessory, trailing, below }) {
  const headingRef = useRef(null);
  const barRef = useRef(null);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    // The bar itself covers the top of the screen, so the title counts as
    // gone once it has slid fully under the bar, not under the screen edge.
    const observer = new IntersectionObserver(
      ([entry]) => setCompact(!entry.isIntersecting),
      { rootMargin: `-${barRef.current.offsetHeight}px 0px 0px 0px` },
    );
    observer.observe(headingRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <header className="pt-[calc(env(safe-area-inset-top)+1rem)]">
      {/* Drawn into <body>, like the tab bar, so a sliding screen can't
          carry it along (see TabBar). */}
      {createPortal(
        <div
          ref={barRef}
          aria-hidden="true"
          className={`compact-bar fixed inset-x-0 top-0 z-20 border-b-[0.5px] border-separator bg-surface/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-out ${compact ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        >
          <div className="mx-auto flex max-w-[640px] items-center justify-center px-12" style={{ minHeight: COMPACT_BAR_HEIGHT }}>
            <span className="truncate text-headline">{title}</span>
          </div>
        </div>,
        document.body,
      )}
      {/* With large text the title and the button no longer fit side by
          side, so the button wraps onto a line of its own, kept at the
          right (ml-auto), instead of being drawn over the title.
          With an accessory between them, the title and the button each
          take half of the room the accessory leaves (flex-1), which keeps
          the accessory centred in the row. Neither of them can be squeezed
          narrower than its own content (so no min-w-0 then): with large
          text the row wraps instead, first the button onto the next line,
          then the accessory too. Whatever wraps keeps the page's order, so
          what's seen, the Tab key and a screen reader all go title,
          accessory, button. The h1 keeps its place among the children
          either way, so the compact bar's observer keeps watching the same
          element when the accessory comes and goes. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 ref={headingRef} className={`text-large-title ${accessory ? 'flex-1' : 'min-w-0'}`}>{title}</h1>
        {accessory}
        {trailing && <div className={accessory ? 'flex flex-1 justify-end' : 'ml-auto'}>{trailing}</div>}
      </div>
      {below}
    </header>
  );
}
