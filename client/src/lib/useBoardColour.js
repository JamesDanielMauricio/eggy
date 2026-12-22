import { useLayoutEffect } from 'react';
import { useMediaQuery } from './useMediaQuery';

// Gives the page the colour of the board that's open. <html> says which board
// it is and index.css turns that into colours, so a form over the board (which
// the browser draws apart from the rest of the page) has them too. The bar at
// the top of the phone follows: `edge` names the colour that touches it.
export function useBoardColour(tone, lost = false, edge = '--band') {
  const dark = useMediaQuery('(prefers-color-scheme: dark)');
  // Before the browser paints, so a board is never drawn in the last one's colour.
  useLayoutEffect(() => {
    const page = document.documentElement;
    page.dataset.tone = tone;
    page.toggleAttribute('data-lost', lost);
    const colour = getComputedStyle(page).getPropertyValue(edge).trim();
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.content = colour;
  }, [tone, lost, edge, dark]);
}
