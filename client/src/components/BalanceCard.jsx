import { useId } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { HeroAmount } from './HeroAmount';
import { METRICS, METRIC_LABELS } from '../lib/metrics';

const ARROWS = { up: ArrowUp, down: ArrowDown };

// The Overview's headline, in the style of a money app's balance: text tabs
// (Profit, Sales, Costs, Harvest), then the chosen one's big number for the
// selected period, black on the white page, with what it is and when under
// it. It's for reading only, apart from the tabs. `figure` comes from
// metricFigure() in lib/metrics.js; `change` is the Profit tab's comparison
// with the period before, drawn as a pill.
export function BalanceCard({ metric, onMetricChange, periodName, figure, change, emptyLedger }) {
  const Arrow = ARROWS[change?.direction];
  return (
    <section aria-label={figure.label} className="balance-card">
      <MetricTabs value={metric} onChange={onMetricChange} />
      <div className="mt-4">
        <HeroAmount value={figure.value} format={figure.format} />
      </div>
      {/* What the number is and when, under it rather than above: the tab
          already names it, so a label over the figure would only repeat. */}
      <p className="mt-1 text-subhead text-label-2">
        {figure.label} · <span className="balance-period">{periodName}</span>
      </p>
      {/* The row keeps its height whichever of these it holds, so the page
          doesn't jump when the tab or the period changes. */}
      <div className="mt-3 flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1">
        {emptyLedger ? (
          <p className="text-footnote font-semibold">No entries yet</p>
        ) : metric === 'profit' ? (
          change && (
            // The arrow is a line icon at 1em, with a slightly heavier stroke
            // to sit with the semibold letters. Hidden from screen readers,
            // which hear "Up" or "Down" in the words instead. Black on the
            // grey fill, so it reads in both themes.
            <p className="change-pill inline-flex items-center gap-1 rounded-full bg-fill px-3 py-1 text-footnote font-semibold text-label">
              {Arrow && <Arrow className="size-[1em] shrink-0" strokeWidth={2.5} aria-hidden="true" />}
              <span aria-hidden="true">{change.text}</span>
              <span className="sr-only">{change.spoken}</span>
            </p>
          )
        ) : (
          figure.lines.map((line) => (
            <p key={line.text} className="balance-line text-subhead text-label-2">
              {line.text}
            </p>
          ))
        )}
      </div>
    </section>
  );
}

// The four tabs. They're native radio buttons, like the period control, so
// the arrow keys, form semantics and screen-reader announcements come from
// the browser. The chosen tab is black and semibold with a green line under
// it; the others are grey and regular. The weight and colour carry the
// choice on their own (the line is a second cue), and every label is laid
// out at its semibold width, so a new choice moves nothing.
function MetricTabs({ value, onChange }) {
  const groupId = useId();
  const reduceMotion = useReducedMotion();
  return (
    <LayoutGroup id={groupId}>
      <div role="radiogroup" aria-label="Show" className="flex flex-wrap gap-x-5 border-b-[0.5px] border-separator">
        {METRICS.map((option) => {
          const selected = option === value;
          return (
            <label
              key={option}
              className={`relative flex min-h-11 min-w-max cursor-pointer items-center text-body has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-tint ${selected ? 'text-label' : 'text-label-2 hover:text-label'}`}
            >
              <input
                type="radio"
                name="metric"
                value={option}
                checked={selected}
                onChange={() => onChange(option)}
                // Covers the whole tab so a tap anywhere on it lands on the
                // radio; opacity-0 rather than display:none keeps it focusable.
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
              <span
                data-label={METRIC_LABELS[option]}
                className={`relative whitespace-nowrap ${selected ? 'font-semibold' : ''} after:invisible after:block after:h-0 after:overflow-hidden after:font-semibold after:content-[attr(data-label)]`}
              >
                {METRIC_LABELS[option]}
              </span>
              {selected && (
                <motion.span
                  layoutId="metric-underline"
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-tint"
                  transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
                />
              )}
            </label>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
