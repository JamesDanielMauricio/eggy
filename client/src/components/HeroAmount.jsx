import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { formatCurrency, splitCurrency } from '../lib/format';

// The three sizes the figure steps down through, widest first: 48, 40 and
// 34px at the usual text size. They're in rem, like all the app's text, so
// the phone's text-size setting scales the figure too; in px it stayed 48px
// while the text around it doubled.
const SIZES = [3, 2.5, 2.125];
const MEASURE_SIZE = 3;

// The biggest size (in rem) at which a text `needed` px wide, measured at
// 3rem, fits in `available` px. Text width grows in step with font size, so
// one measurement is enough to judge every size. If even the smallest step
// is too wide the figure shrinks continuously instead, so it never clips.
function fitSize(needed, available) {
  if (!needed || !available) return MEASURE_SIZE;
  for (const size of SIZES) {
    if ((needed * size) / MEASURE_SIZE <= available) return size;
  }
  // Rounded down, so a fraction of a pixel can't push it past the edge.
  return Math.floor(((MEASURE_SIZE * available) / needed) * 1000) / 1000;
}

// The figure: pesos large, cents at 60% on the same baseline. A screen
// reader gets the whole amount as one plain string; the styled pieces are
// hidden from it so it isn't read as "₱48,230" then ".50".
export function HeroAmount({ value }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef(null);
  const measureRef = useRef(null);
  const [size, setSize] = useState(MEASURE_SIZE);

  // What's on screen. It trails `value` while the roll runs, then equals it.
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);
  useEffect(() => {
    // On first render `shownRef` already equals `value`, so this returns
    // before animating: the figure never rolls up from nothing on load.
    if (shownRef.current === value) return undefined;
    const show = (next) => { shownRef.current = next; setShown(next); };
    if (reduceMotion) {
      show(value);
      return undefined;
    }
    const roll = animate(shownRef.current, value, { duration: 0.3, ease: 'easeOut', onUpdate: show });
    // A new value mid-roll stops this one, and the next roll starts from
    // wherever the figure had got to.
    return () => roll.stop();
  }, [value, reduceMotion]);

  // The fit is judged on the FINAL text, using a hidden copy, not on the
  // number mid-roll: otherwise the size would flicker as the digits changed.
  // The copy is 0px wide with hidden overflow, so it can be measured
  // (scrollWidth) without adding to the page's width. A layout effect, so
  // the right size is in place before the browser paints.
  const finalText = formatCurrency(value);
  const refit = () => {
    if (ref.current && measureRef.current) {
      setSize(fitSize(measureRef.current.scrollWidth, ref.current.clientWidth));
    }
  };
  useLayoutEffect(refit, [finalText]);
  // And again whenever the figure's box changes size: the card getting
  // wider or narrower (rotating the phone, say), or the text size changing,
  // which changes the figure's height.
  useEffect(() => {
    const observer = new ResizeObserver(refit);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <p
      ref={ref}
      className="hero-amount relative block w-full whitespace-nowrap text-hero tabular-nums"
      style={{ fontSize: `${size}rem`, lineHeight: 1.0833 }}
    >
      <span className="sr-only">{finalText}</span>
      <span aria-hidden="true">
        <Figure value={shown} />
      </span>
      <span
        ref={measureRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute left-0 top-0 block h-0 w-0 overflow-hidden whitespace-nowrap"
        style={{ fontSize: `${MEASURE_SIZE}rem` }}
      >
        <Figure value={value} />
      </span>
    </p>
  );
}

function Figure({ value }) {
  const { sign, pesos, cents } = splitCurrency(value);
  return (
    <>
      {sign}
      {pesos}
      <span style={{ fontSize: '0.6em' }}>{cents}</span>
    </>
  );
}
