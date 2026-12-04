import { createPortal } from 'react-dom';
import { useIsPresent } from 'motion/react';
import { List, Plus, Wallet } from 'lucide-react';

// Where the floating bar sits, shared with the page padding, the toast and
// the loading skeleton so nothing ends up hidden behind it. The values are
// defined in index.css (just above the iPhone's home indicator, at least
// 1rem off the bottom edge), because the page's scroll padding needs them
// too; these name them for inline styles.
export const TAB_BAR_BOTTOM = 'var(--tab-bar-bottom)';
export const TAB_BAR_HEIGHT = 'var(--tab-bar-height)';
// Page content stops 24px above the bar, so the bar never covers the last row.
export const TAB_BAR_CLEARANCE = 'var(--tab-bar-clearance)';

// A floating capsule: the Overview and Activity tabs either side of a raised
// + button. The + is a button, not a tab, since it opens a sheet rather
// than a screen. The material is translucent, so content scrolling
// underneath shows through blurred instead of vanishing behind a slab.
//
// It's drawn straight into <body> (a portal), not inside the screen. Screens
// slide in with a CSS transform, and while an element has a transform, any
// position: fixed element inside it is placed against that element instead
// of the window. Inside the screen, the bar rode along with the slide: on a
// short screen it was drawn near the top of the phone for a third of a
// second, then snapped down. The portal moves only where the bar sits in the
// page; it still belongs to AppShell and disappears with it.
export function TabBar({ tab, onOverview, onActivity, onAdd }) {
  // False while the screen this bar belongs to is on its way out (just after
  // logging out). A leaving screen is made inert so nothing in it can be
  // pressed or focused; the bar sits outside it now, so it does the same.
  const present = useIsPresent();
  return createPortal(
    <>
      <ScrollEdgeFade />
      <nav
        aria-label="Tabs"
        inert={!present}
        className="fixed inset-x-4 z-30 mx-auto grid grid-cols-3 items-center rounded-full border-[0.5px] border-separator bg-surface/80 px-2 shadow-[0_4px_16px_rgba(0,0,0,0.08)] backdrop-blur-xl md:max-w-[400px]"
        style={{ bottom: TAB_BAR_BOTTOM, minHeight: TAB_BAR_HEIGHT }}
      >
        <TabLink href="/" label="Overview" icon={Wallet} current={tab === 'overview'} onSelect={onOverview} />
        {/* The + is 56px in px, not rem: it holds only an icon, which keeps
            its size when the phone's text gets larger. In rem it doubled with
            200% text and spread over the "Overview" and "Activity" labels.
            Its soft blue shadow is for light mode only, like the balance
            card's: on the dark bar a blue shadow reads as a glow, so there it
            lifts the button with a plain dark shadow instead. */}
        <div className="flex justify-center">
          <button
            type="button"
            aria-label="Add entry"
            onClick={onAdd}
            className="flex size-[56px] items-center justify-center rounded-full bg-brand text-white shadow-[0_4px_12px_rgba(10,91,216,0.35)] hover:brightness-110 active:brightness-90 dark:shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
          >
            <Plus size={24} aria-hidden="true" />
          </button>
        </div>
        <TabLink href="#activity" label="Activity" icon={List} current={tab === 'activity'} onSelect={onActivity} />
      </nav>
    </>,
    document.body,
  );
}

// The scroll-edge effect under the floating bar: towards the bottom of the
// screen the page fades into its own ground colour, so whatever scrolls
// under and beside the bar is calmed instead of showing as crisp fragments
// around it. Solid from the screen's edge up to the bar's middle (the strip
// it floats over, the home indicator's included, and the text beside its
// rounded ends), then thinning to nothing just above it. It sits over the
// page and under the bar (z-20, the compact title bar's layer at the top),
// at every width, and lets every tap through. The loading skeleton draws it
// too, so it's already in place when the real bar arrives. Keyboard focus
// never stops underneath it: see the scroll padding in index.css.
export function ScrollEdgeFade() {
  return (
    <div
      aria-hidden="true"
      className="scroll-edge-fade pointer-events-none fixed inset-x-0 bottom-0 z-20"
      style={{
        height: `calc(${TAB_BAR_BOTTOM} + ${TAB_BAR_HEIGHT} + 0.75rem)`,
        background: `linear-gradient(to top, var(--bg) calc(${TAB_BAR_BOTTOM} + ${TAB_BAR_HEIGHT} / 2), transparent)`,
      }}
    />
  );
}

// A real link, so it reads as navigation and the current tab can say so with
// aria-current. The app handles a plain click itself, without a page load;
// a click with a modifier key is left to the browser (open in a new tab).
function TabLink({ href, label, icon: Icon, current, onSelect }) {
  function handleClick(event) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onSelect();
  }
  return (
    <a
      href={href}
      aria-current={current ? 'page' : undefined}
      onClick={handleClick}
      className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-full py-1 no-underline ${current ? 'text-tint' : 'text-label-2 hover:text-label'}`}
    >
      <Icon size={24} aria-hidden="true" />
      <span className="text-caption2 font-medium">{label}</span>
    </a>
  );
}
