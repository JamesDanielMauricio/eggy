import { createPortal } from 'react-dom';
import { useIsPresent } from 'motion/react';
import { House, List } from 'lucide-react';

// The bar's measurements, shared with the page padding, the toast, the
// loading skeleton and Home's sticky column so nothing ends up
// hidden behind it. The values are defined in index.css, because the page's
// scroll padding needs them too; these name them for inline styles.
export const TAB_BAR_BOTTOM = 'var(--tab-bar-bottom)';
export const TAB_BAR_HEIGHT = 'var(--tab-bar-height)';
// Where page content stops: 1rem above the bar.
export const TAB_BAR_CLEARANCE = 'var(--tab-bar-clearance)';

// A flat bar across the bottom of the screen, in the page's own colour with
// a hairline above it, holding the app's two screens and nothing else.
// Recording has buttons of its own on both of them. On wide screens the bar
// still spans the window, and the tabs sit together in the middle.
//
// It's drawn straight into <body> (a portal), not inside the screen. Screens
// slide in with a CSS transform, and while an element has a transform, any
// position: fixed element inside it is placed against that element instead
// of the window. Inside the screen, the bar rode along with the slide: on a
// short screen it was drawn near the top of the phone for a third of a
// second, then snapped down. The portal moves only where the bar sits in the
// page; it still belongs to AppShell and disappears with it.
export function TabBar({ tab, onOverview, onActivity }) {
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
        <div className="mx-auto grid max-w-[20rem] grid-cols-2 items-center px-2" style={{ minHeight: TAB_BAR_HEIGHT }}>
          <TabLink href="/" label="Home" icon={House} current={tab === 'overview'} onSelect={onOverview} />
          <TabLink href="#activity" label="Records" icon={List} current={tab === 'activity'} onSelect={onActivity} />
        </div>
      </nav>
    </>,
    document.body,
  );
}

// An invisible line on the bar's top edge, where the bar starts to cover the
// page. It draws nothing and takes no taps; it's what switches on the page's
// scroll padding in index.css (html:has(...)), and the smoke test measures
// focus rings against it. Screens without the bar
// (sign-in, the full-screen error) don't render it, so they keep the whole
// window. The loading skeleton renders it too, so nothing moves when the
// real screen arrives. (The name is from the fade it replaced.)
export function ScrollEdgeFade() {
  return (
    <div
      aria-hidden="true"
      className="scroll-edge-fade pointer-events-none fixed inset-x-0 h-0"
      style={{ bottom: `calc(${TAB_BAR_BOTTOM} + env(safe-area-inset-bottom) + ${TAB_BAR_HEIGHT})` }}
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
      <span className={`text-small ${current ? 'font-black' : ''}`}>{label}</span>
    </a>
  );
}
