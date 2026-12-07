import { createPortal } from 'react-dom';
import { useIsPresent } from 'motion/react';
import { List, Plus, Wallet } from 'lucide-react';

// The bar's measurements, shared with the page padding, the toast, the
// loading skeleton and the Overview's sticky column so nothing ends up
// hidden behind it. The values are defined in index.css, because the page's
// scroll padding needs them too; these name them for inline styles.
export const TAB_BAR_BOTTOM = 'var(--tab-bar-bottom)';
export const TAB_BAR_HEIGHT = 'var(--tab-bar-height)';
// How far the + rises above the bar's top edge.
export const TAB_BAR_OVERHANG = 'var(--tab-bar-overhang)';
// Where page content stops: 1rem above the top of the +.
export const TAB_BAR_CLEARANCE = 'var(--tab-bar-clearance)';

// A flat bar across the bottom of the screen, in the page's own colour with
// a hairline above it, as in a money app: Home and Activity either side of a
// mint + that rises above the bar. The + is a button, not a tab, since it
// opens a sheet rather than a screen. On wide screens the bar still spans
// the window, and its three cells sit together in the middle 400px.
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
        className="fixed inset-x-0 z-30 border-t-[0.5px] border-separator bg-bg"
        style={{ bottom: TAB_BAR_BOTTOM, paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto grid max-w-[400px] grid-cols-3 items-center px-2" style={{ minHeight: TAB_BAR_HEIGHT }}>
          <TabLink href="/" label="Home" icon={Wallet} current={tab === 'overview'} onSelect={onOverview} />
          {/* The + is 56px in px, not rem: it holds only an icon, which keeps
              its size when the phone's text gets larger. In rem it doubled
              with 200% text and spread over the labels beside it. It's
              centred on the bar's top edge (self-start, then up by half its
              height), black on mint (13.1:1), with a soft neutral shadow
              that lifts it in both themes. */}
          <div className="flex justify-center self-start">
            <button
              type="button"
              aria-label="Add entry"
              onClick={onAdd}
              className="flex size-[56px] items-center justify-center rounded-full bg-accent text-on-accent shadow-[0_4px_12px_rgba(0,0,0,0.18)] hover:brightness-105 active:brightness-95 dark:shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
              style={{ marginTop: `calc(-1 * ${TAB_BAR_OVERHANG})` }}
            >
              <Plus size={24} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>
          <TabLink href="#activity" label="Activity" icon={List} current={tab === 'activity'} onSelect={onActivity} />
        </div>
      </nav>
    </>,
    document.body,
  );
}

// An invisible line at the top of the +, where page content and keyboard
// focus stop above the bar. It draws nothing and takes no taps; it's what
// switches on the page's scroll padding in index.css (html:has(...)), and
// the smoke test measures focus rings against it. Screens without the bar
// (sign-in, the full-screen error) don't render it, so they keep the whole
// window. The loading skeleton renders it too, so nothing moves when the
// Overview arrives. (The name is from the fade it replaced.)
export function ScrollEdgeFade() {
  return (
    <div
      aria-hidden="true"
      className="scroll-edge-fade pointer-events-none fixed inset-x-0 h-0"
      style={{ bottom: `calc(${TAB_BAR_BOTTOM} + env(safe-area-inset-bottom) + ${TAB_BAR_HEIGHT} + ${TAB_BAR_OVERHANG})` }}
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
      className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl py-1 no-underline ${current ? 'text-tint' : 'text-label-2 hover:text-label'}`}
    >
      <Icon size={24} aria-hidden="true" />
      <span className="text-caption2 font-medium">{label}</span>
    </a>
  );
}
