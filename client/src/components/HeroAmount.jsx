import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { formatCount, formatCurrency, splitCurrency } from '../lib/format';

// The three sizes the figure steps down through, widest first: 54, 44 and
// 36px at the usual text size. They're in rem, like all the app's text, so
// the phone's text-size setting scales the figure too; in px it would stay
// 54px while the text around it doubled.
const SIZES = [3.375, 2.75, 2.25];
const MEASURE_SIZE = 3.375;
const DIGITS = '0123456789';

// The biggest size (in rem) at which a text `needed` px wide, measured at
// MEASURE_SIZE, fits in `available` px. Text width grows in step with font size, so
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

// The figure: pesos large, cents at 55% on the same baseline, in
// proportional figures (each digit its own natural width, as the spec's
// type calls for) at rest and all through the roll. A screen reader gets the
// whole amount as one plain string; the styled pieces are hidden from it so
// it isn't read as "₱48,230" then ".50".
//
// `format` is 'currency' (pesos and cents) or 'count' (a whole number, for
// the Harvest tab's eggs). Every rule above holds for both, because the
// sizing measures whatever text is actually drawn.
export function HeroAmount({ value, format = 'currency' }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef(null);
  const measureRef = useRef(null);
  const startRef = useRef(null);
  const digitsRef = useRef(null);
  const [size, setSize] = useState(MEASURE_SIZE);

  // In proportional figures a figure's width depends on which digits it
  // has, not just how many. So the size is judged on hidden copies drawn
  // with every digit as the font's widest one: no figure with the same
  // digits, commas and sign can be wider than its copy. Which digit is the
  // widest depends on the font (in Segoe UI it's the 4; Nunito's are all the
  // same), so it's read off a hidden row of the ten digits; until then the 0
  // stands in. A layout effect, so it's known before the first paint.
  const [widestDigit, setWidestDigit] = useState(DIGITS[0]);
  const measureDigits = () => {
    const widths = [...digitsRef.current.children].map((digit) => digit.getBoundingClientRect().width);
    setWidestDigit(DIGITS[widths.indexOf(Math.max(...widths))]);
  };
  useLayoutEffect(measureDigits, []);

  // What's on screen. It trails `value` while the roll runs, then equals it.
  const [shown, setShown] = useState(value);
  // The figure on screen as of the latest render: where a roll starts (so a
  // new value mid-roll carries on from wherever the figure had got to), and
  // what the start copy below holds when the roll is judged.
  const onScreen = useEffectEvent(() => shown);
  // The format the figure was last drawn in. Switching tabs from pesos to
  // eggs changes what the number means, so that change never rolls: the
  // in-between frames would be meaningless.
  const lastFormat = useRef(format);

  // Whether every frame of a roll from what's on screen to the new value
  // fits the card at the size the new value gets. Every frame is a number
  // between the two ends, so it has no more digits, commas or minus signs
  // than one of them, and none of its digits is wider than the widest. So
  // the wider of the two copies (the ends, every digit the widest) is at
  // least as wide as any frame. The size is judged on the final figure
  // alone (below), so only a roll that starts from a figure with more
  // digits, or with a minus sign the final one lacks, can be too wide.
  function rollFits() {
    const available = ref.current.clientWidth;
    const final = measureRef.current.scrollWidth;
    const wider = Math.max(startRef.current.scrollWidth, final);
    return (wider * fitSize(final, available)) / MEASURE_SIZE <= available;
  }

  useEffect(() => {
    // On first render the figure already shows `value`, so this returns
    // before animating: it never rolls up from nothing on load.
    const from = onScreen();
    const formatChanged = lastFormat.current !== format;
    lastFormat.current = format;
    if (from === value) return undefined;
    if (formatChanged) {
      setShown(value);
      return undefined;
    }
    // With reduced motion, or when a frame of the roll might not fit, the
    // new figure simply replaces the old one. Nothing is ever clipped, and
    // the size never has to change when a roll ends.
    if (reduceMotion || !rollFits()) {
      setShown(value);
      return undefined;
    }
    const roll = animate(from, value, { duration: 0.3, ease: 'easeOut', onUpdate: setShown });
    // A new value mid-roll stops this one, and the next starts from there.
    return () => roll.stop();
  }, [value, format, reduceMotion]);

  // The fit is judged once, on the FINAL figure's copy, not on the number
  // mid-roll: otherwise the size would flicker as the digits changed. With
  // every digit the widest, the copy is at least as wide as the figure at
  // rest, and as every frame of a roll to it from a figure no longer than
  // it. It's 0px wide with hidden overflow, so it can be measured
  // (scrollWidth) without adding to the page's width. A layout effect, so
  // the right size is in place before the browser paints; it runs again
  // once the widest digit is known.
  const finalText = format === 'count' ? formatCount(value) : formatCurrency(value);
  const refit = () => {
    if (ref.current && measureRef.current) {
      setSize(fitSize(measureRef.current.scrollWidth, ref.current.clientWidth));
    }
  };
  useLayoutEffect(refit, [finalText, widestDigit]);
  // And again whenever the figure's box changes size: the card getting
  // wider or narrower (rotating the phone, say), or the text size changing,
  // which changes the figure's height.
  useEffect(() => {
    const observer = new ResizeObserver(refit);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  // And when a font finishes loading. Until Nunito arrives the figure is
  // measured in the phone's own font, and the swap makes the text wider or
  // narrower without touching its box, so the observer above never hears of
  // it and the figure would keep a size worked out for the wrong font.
  useEffect(() => {
    const onFont = () => {
      measureDigits();
      refit();
    };
    document.fonts.addEventListener('loadingdone', onFont);
    return () => document.fonts.removeEventListener('loadingdone', onFont);
  }, []);

  return (
    <p
      ref={ref}
      className="hero-amount relative block w-full whitespace-nowrap text-hero proportional-nums"
      style={{ fontSize: `${size}rem`, lineHeight: 1.1 }}
    >
      <span className="sr-only">{finalText}</span>
      <span aria-hidden="true">
        <Figure value={shown} format={format} />
      </span>
      {/* The measuring copies, every digit the widest: the final figure, and
          the one on screen (where a roll would start). Then the row of ten
          digits the widest is picked from. */}
      <span ref={measureRef} aria-hidden="true" className={MEASURE} style={{ fontSize: `${MEASURE_SIZE}rem` }}>
        <Figure value={value} format={format} digit={widestDigit} />
      </span>
      <span ref={startRef} aria-hidden="true" className={MEASURE} style={{ fontSize: `${MEASURE_SIZE}rem` }}>
        <Figure value={shown} format={format} digit={widestDigit} />
      </span>
      <span ref={digitsRef} aria-hidden="true" className={MEASURE} style={{ fontSize: `${MEASURE_SIZE}rem` }}>
        {[...DIGITS].map((digit) => (
          <span key={digit}>{digit}</span>
        ))}
      </span>
    </p>
  );
}

const MEASURE = 'pointer-events-none invisible absolute left-0 top-0 block h-0 w-0 overflow-hidden whitespace-nowrap';

// Given a `digit`, every digit of the figure is drawn as that one instead:
// the measuring copies use it to stand for the widest figure of that shape.
// A count is drawn whole: no peso sign, no cents.
function Figure({ value, format, digit }) {
  const draw = (text) => (digit ? text.replace(/[0-9]/g, digit) : text);
  if (format === 'count') return draw(formatCount(value));
  const { sign, pesos, cents } = splitCurrency(value);
  return (
    <>
      {sign}
      {draw(pesos)}
      <span style={{ fontSize: '0.55em' }}>{draw(cents)}</span>
    </>
  );
}
