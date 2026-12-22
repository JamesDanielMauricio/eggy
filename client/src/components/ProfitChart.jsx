import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChartColumn, ChevronLeft, ChevronRight, Table2 } from 'lucide-react';
import { formatCurrency, formatTick } from '../lib/format';
import { periodLongName, periodShortName, tickLabel } from '../lib/labels';
import { chartScale } from '../lib/series';

const UNITS = { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year' };

// Sizes in px. The bars get a 180px plot, with 24px of period labels under it.
const PLOT = 180;
const LABELS = 24;
const HEIGHT = PLOT + LABELS;
const HEADROOM = 16; // above the top gridline, where its tick label sits
const MAX_BAR = 24;
const CORNER = 4;
const MAX_BAND = 48;
const POPOVER_GAP = 8;
// Quick to start and gentle to land, the same curve as the screen slide.
const EASE_OUT = [0.22, 1, 0.36, 1];

const HEADER_BUTTON = '-my-2.5 flex min-h-11 shrink-0 items-center justify-center rounded-full text-tint not-aria-disabled:hover:opacity-70 not-aria-disabled:active:opacity-50 aria-disabled:opacity-30';

// Judged in centavos, the way formatCurrency rounds: a net of −0.001 shows
// as ₱0.00, so it mustn't be called a loss or drawn in the loss colour.
const isLoss = (net) => Math.round(net * 100) < 0;

// What a screen reader calls a bar: "November 2026: profit ₱12,300.00".
const barName = (g, p) =>
  `${periodLongName(g, p.value)}: ${isLoss(p.net) ? `loss ${formatCurrency(-p.net)}` : `profit ${formatCurrency(p.net)}`}`;

// Two decimals is finer than a screen pixel, and keeps the path short.
const px = (n) => Math.round(n * 100) / 100;

// One bar, from the zero line out to its value. It's a path, not a <rect>,
// because a rect can only round all four corners: the end at the zero line
// has to stay square, so every bar visibly grows out of the same line, and
// only the far end is rounded. The corners are curves rather than arcs, and
// every bar has the same commands whatever its sign, because motion morphs
// one path into the next number by number: an arc has on/off flags that
// can't be morphed, and paths with different commands can't be either.
function barPath(x, width, base, tip) {
  const r = Math.min(CORNER, Math.abs(base - tip), width / 2);
  const shoulder = tip < base ? tip + r : tip - r;
  const right = x + width;
  return [
    `M${px(x)},${px(base)}`,
    `L${px(x)},${px(shoulder)}`,
    `Q${px(x)},${px(tip)} ${px(x + r)},${px(tip)}`,
    `L${px(right - r)},${px(tip)}`,
    `Q${px(right)},${px(tip)} ${px(right)},${px(shoulder)}`,
    `L${px(right)},${px(base)}`,
    'Z',
  ].join(' ');
}

// The element's width in px, kept current as it resizes (a phone turning, a
// window resizing). Read in a layout effect, before the first paint, so the
// first frame already draws the bars at their real size.
function useWidth(ref) {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

// The profit card: one bar per period, tap one to select it. The header
// has the Table/Chart switch and ‹ › to step through periods. `series` is
// the window of periods (oldest first) and `empty` means the ledger holds
// nothing at all.
export function ProfitChart({
  granularity, series, selected, onSelect, canPrev, canNext, onPrev, onNext, onFirst, onLast, view, onToggleView, empty,
}) {
  const title = `Profit by ${UNITS[granularity]}`;
  const bodyRef = useRef(null);
  const width = useWidth(bodyRef);
  const asTable = view === 'table';

  return (
    <article className="profit-card rounded-card bg-surface p-4">
      {/* The buttons' negative margins keep their 44px tap targets without
          making the header taller than its title. No gaps: the buttons'
          own padding spaces them, and on a 360px phone "Profit by month"
          only fits on one line without them. When it doesn't fit (large
          text), the buttons wrap below the title as one group, kept at the
          right, instead of being drawn over it.
          The arrow buttons are 44px wide in px, not rem: they hold only an
          icon, which keeps its size as the text grows. In rem they doubled
          with 200% text, and the group no longer fitted a 360px phone.
          At the ends they're aria-disabled rather than disabled, and ignore
          the press: a disabled button drops keyboard focus to the page, so
          › pressed onto the last period sent the next Tab back to the top. */}
      <div className="flex flex-wrap items-center">
        <h2 className="min-w-0 flex-auto text-title3">{title}</h2>
        <div className="ml-auto flex items-center">
          <button type="button" onClick={onToggleView} className={`${HEADER_BUTTON} gap-1 px-2 text-subhead font-extrabold`}>
            {asTable ? <ChartColumn size={17} aria-hidden="true" /> : <Table2 size={17} aria-hidden="true" />}
            {asTable ? 'Chart' : 'Table'}
          </button>
          <button type="button" aria-label="Previous period" onClick={canPrev ? onPrev : undefined} aria-disabled={!canPrev || undefined} className={`${HEADER_BUTTON} w-[44px]`}>
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          {/* Pulled into the card's padding so its glyph lines up with the
              right edge of the plot and the tick labels. */}
          <button type="button" aria-label="Next period" onClick={canNext ? onNext : undefined} aria-disabled={!canNext || undefined} className={`${HEADER_BUTTON} -mr-[12px] w-[44px]`}>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
      {/* Measured even while the table shows, so switching back draws the
          bars at once, at the right size. */}
      <div ref={bodyRef} className="mt-2">
        {asTable ? (
          <ProfitTable granularity={granularity} series={series} selected={selected} title={title} />
        ) : (
          <Plot
            title={title}
            width={width}
            granularity={granularity}
            series={series}
            selected={selected}
            empty={empty}
            onSelect={onSelect}
            keys={{ ArrowLeft: canPrev ? onPrev : null, ArrowRight: canNext ? onNext : null, Home: onFirst, End: onLast }}
          />
        )}
      </div>
    </article>
  );
}

// The bars themselves. The drawing is one SVG hidden from screen readers;
// over it lies a row of invisible full-height buttons, one per period,
// which are what fingers, the mouse, the keyboard and screen readers use.
function Plot({ title, width, granularity, series, selected, empty, onSelect, keys }) {
  const reduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(null);
  const groupRef = useRef(null);
  const moved = useRef(false);
  const drawn = useRef(false);

  const { ticks, min, max } = chartScale(series.map((p) => p.net));
  const yOf = (value) => HEADROOM + ((max - value) / (max - min)) * (PLOT - HEADROOM);
  const zero = Math.round(yOf(0));
  const tickLabels = empty ? [] : ticks.map((tick) => ({ tick, text: formatTick(tick), y: Math.round(yOf(tick)) }));
  // The tick labels sit at the right end of their lines, inside the plot, so
  // the bars stop short of them: a gutter as wide as the longest label
  // (about 7px a character at 11px), plus a little air.
  const gutter = tickLabels.length ? Math.max(...tickLabels.map((label) => label.text.length)) * 7 + 6 : 0;
  const plotWidth = Math.max(0, width - gutter);
  const column = plotWidth / series.length;
  const barWidth = Math.max(1, Math.round(Math.min(MAX_BAR, 0.55 * column)));
  const bandWidth = Math.min(column, MAX_BAND);
  const centreOf = (i) => (i + 0.5) * column;
  const selectedIndex = series.findIndex((p) => p.value === selected);
  const hoveredIndex = series.findIndex((p) => p.value === hovered);
  // Weeks are labelled on every third bar, counting back from the newest:
  // a date ("Nov 23") is wider than one bar.
  const labelled = (i) => granularity !== 'weekly' || (series.length - 1 - i) % 3 === 0;
  // Rising bars stand on the zero line; falling ones hang just under it, so
  // neither is hidden by the 1px line itself.
  const baseOf = (net) => (isLoss(net) ? zero + 1 : zero);
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.2, ease: EASE_OUT };
  // Roving tabindex: the chart is a single stop for the Tab key, landing on
  // the selected bar; the arrow keys then move between bars.
  const tabStop = selectedIndex >= 0 ? selected : series[series.length - 1]?.value;

  // Bars added after the chart first appeared (switching Month to Day adds
  // some) grow from the zero line, like the rest easing to their new
  // heights. The first drawing never animates: see `initial` below.
  useLayoutEffect(() => {
    if (width > 0) drawn.current = true;
  });

  // After a key moves the selection, focus follows it to the new bar.
  useLayoutEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    groupRef.current?.querySelector(`[data-period="${selected}"]`)?.focus();
  });

  function handleKey(event) {
    if (!(event.key in keys)) return;
    event.preventDefault(); // Home and End would otherwise scroll the page
    const move = keys[event.key];
    if (!move) return; // already at that end
    moved.current = true;
    move();
  }

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label={`${title}. Choose a period.`}
      onKeyDown={handleKey}
      className="relative"
      style={{ height: HEIGHT }}
    >
      {/* overflow-visible: a week label under the first bar may reach a few
          px past the plot's left edge, into the card's padding. */}
      <svg className="profit-chart block overflow-visible" width={width} height={HEIGHT} aria-hidden="true">
        {!empty && selectedIndex >= 0 && (
          <rect x={px(centreOf(selectedIndex) - bandWidth / 2)} y={0} width={px(bandWidth)} height={HEIGHT} rx={8} style={{ fill: 'var(--fill)' }} />
        )}
        {!empty && hoveredIndex >= 0 && hoveredIndex !== selectedIndex && (
          <rect x={px(centreOf(hoveredIndex) - bandWidth / 2)} y={0} width={px(bandWidth)} height={HEIGHT} rx={8} style={{ fill: 'var(--fill)', opacity: 0.5 }} />
        )}
        {tickLabels.filter(({ tick }) => tick !== 0).map(({ tick, y }) => (
          <line key={tick} x1={0} x2={width} y1={y + 0.5} y2={y + 0.5} strokeWidth={1} style={{ stroke: 'var(--chart-grid)' }} />
        ))}
        {!empty && width > 0 && series.map((p, i) => {
          const x = Math.round(centreOf(i) - barWidth / 2);
          const base = baseOf(p.net);
          return (
            <motion.path
              // Index keys: when the window slides or the period changes,
              // each bar keeps its place and eases to its new height
              // instead of being replaced.
              key={i}
              // false on the first drawing: the bars appear at their
              // heights rather than growing in on every app open.
              initial={drawn.current ? { d: barPath(x, barWidth, base, base) } : false}
              animate={{ d: barPath(x, barWidth, base, Math.round(yOf(p.net))) }}
              transition={transition}
              style={{ fill: isLoss(p.net) ? 'var(--chart-loss)' : 'var(--chart-profit)' }}
            />
          );
        })}
        <line x1={0} x2={width} y1={zero + 0.5} y2={zero + 0.5} strokeWidth={1} style={{ stroke: 'var(--chart-zero)' }} />
        {tickLabels.map(({ tick, text, y }) => (
          <text key={tick} x={width} y={y - 4} textAnchor="end" fontSize={11} className="tabular-nums" style={{ fill: 'var(--label-2)' }}>
            {text}
          </text>
        ))}
        {!empty && series.map((p, i) => labelled(i) && (
          <text
            key={p.value}
            x={px(centreOf(i))}
            y={PLOT + 16}
            textAnchor="middle"
            fontSize={11}
            fontWeight={p.value === selected ? 900 : 600}
            style={{ fill: p.value === selected ? 'var(--label)' : 'var(--label-2)' }}
          >
            {tickLabel(granularity, p.value)}
          </text>
        ))}
      </svg>

      <div className="absolute inset-y-0 left-0 flex" style={{ width: plotWidth }}>
        {series.map((p) => (
          <button
            key={p.value}
            type="button"
            data-period={p.value}
            aria-label={barName(granularity, p)}
            aria-pressed={p.value === selected}
            tabIndex={p.value === tabStop ? 0 : -1}
            onClick={() => onSelect(p.value)}
            // Mouse only. A finger has no hover, and a tap already selects
            // the period, which the card above then shows in full.
            onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(p.value); }}
            onPointerLeave={() => setHovered(null)}
            className="h-full min-w-0 flex-1 cursor-pointer rounded-lg"
          />
        ))}
      </div>

      {empty && (
        <p className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center text-subhead text-label-2" style={{ height: PLOT }}>
          No entries yet
        </p>
      )}

      {hoveredIndex >= 0 && (
        <Popover
          granularity={granularity}
          point={series[hoveredIndex]}
          columnLeft={hoveredIndex * column}
          columnRight={(hoveredIndex + 1) * column}
          width={width}
        />
      )}
    </div>
  );
}

// The mouse's readout for one period. Values lead and labels follow: the
// reader already knows what they're pointing at and wants the number.
// Hidden from screen readers, which hear the same through the bar's name,
// the card above and the table.
function Popover({ granularity, point, columnLeft, columnRight, width }) {
  const ref = useRef(null);
  // Beside the column, on whichever side has room, so it never covers the
  // bar it describes. Placed before paint, once its own width is known.
  useLayoutEffect(() => {
    const el = ref.current;
    const w = el.offsetWidth;
    const after = columnRight + POPOVER_GAP;
    const before = columnLeft - POPOVER_GAP - w;
    let left = after;
    if (after + w > width) left = before >= 0 ? before : Math.max(0, width - w);
    el.style.left = `${left}px`;
  }, [columnLeft, columnRight, width, point]);

  const rows = [['Profit', point.net], ['Revenue', point.revenue], ['Costs', point.costs]];
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="chart-popover pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-xl border-[0.5px] border-separator bg-surface-raised px-3 py-2 shadow-[0_4px_16px_rgba(0,0,0,0.12)]"
    >
      <p className="text-small font-black">{periodShortName(granularity, point.value)}</p>
      <div className="mt-1 grid grid-cols-[auto_auto] items-baseline gap-x-2">
        {rows.map(([name, amount]) => (
          <Fragment key={name}>
            <span className="text-right text-footnote font-extrabold tabular-nums">{formatCurrency(amount)}</span>
            <span className="text-small text-label-2">{name}</span>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

// The same periods as a table, newest first: every value the bars stand
// for, readable without pointing at anything. Scrolls sideways inside the
// card if huge amounts ever make it wider than a narrow phone.
function ProfitTable({ granularity, series, selected, title }) {
  // 12px between columns: as much as four columns of money can spare on a
  // 360px phone.
  const cell = 'px-1.5 py-2';
  return (
    <div className="-mx-1.5 overflow-x-auto">
      {/* Separate borders (with no spacing): in the collapsed mode tables
          default to, cells ignore their rounded corners. */}
      <table className="profit-table w-full border-separate border-spacing-0 text-footnote">
        <caption className="sr-only">{`${title}, newest first`}</caption>
        <thead className="text-label-2">
          <tr>
            <th scope="col" className={`${cell} text-left font-semibold`}>Period</th>
            <th scope="col" className={`${cell} text-right font-semibold`}>Revenue</th>
            <th scope="col" className={`${cell} text-right font-semibold`}>Costs</th>
            <th scope="col" className={`${cell} text-right font-semibold`}>Net</th>
          </tr>
        </thead>
        <tbody>
          {[...series].reverse().map((p) => {
            const isSelected = p.value === selected;
            // The row's fill goes on its cells: a <tr>'s own background
            // ignores the rounded ends given to its first and last cells.
            const fill = isSelected ? 'bg-fill' : '';
            return (
              <tr key={p.value}>
                <th scope="row" className={`${cell} ${fill} rounded-l-lg text-left font-semibold`}>
                  {/* Each day number is held to its month by a no-break
                      space, so on the narrowest phones a long week wraps
                      after its dash ("Nov 30–" over "Dec 6"), never inside
                      a date. */}
                  {periodShortName(granularity, p.value).replace(/ (\d)/g, ' $1')}
                  {isSelected && <span className="sr-only"> (selected)</span>}
                </th>
                <td className={`${cell} ${fill} whitespace-nowrap text-right tabular-nums`}>{formatCurrency(p.revenue)}</td>
                <td className={`${cell} ${fill} whitespace-nowrap text-right tabular-nums`}>{formatCurrency(p.costs)}</td>
                <td className={`${cell} ${fill} rounded-r-lg whitespace-nowrap text-right tabular-nums`}>{formatCurrency(p.net)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
