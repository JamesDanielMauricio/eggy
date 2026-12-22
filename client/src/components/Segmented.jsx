import { useId } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';

// 36px for the period control, 44px for form segments. Minimums on each
// segment rather than a fixed height on the row, so the row can grow when
// large text wraps it onto two lines.
const HEIGHTS = { sm: 'min-h-9', md: 'min-h-11' };

// A label that turns heavy when it's chosen, so the choice shows in the
// words as well as in the fill behind them: colour never works alone. Every
// label is laid out at its heavy width, chosen or not, through an invisible
// copy of zero height in ::after, so a new choice moves and resizes nothing;
// text-center keeps a lighter label in the middle of that width. Being
// invisible, the copy isn't read out as part of the choice's name either.
export function ChoiceLabel({ text, selected, className = '' }) {
  return (
    <span
      data-label={text}
      className={`relative whitespace-nowrap text-center ${selected ? 'font-black' : 'font-bold'} after:invisible after:block after:h-0 after:overflow-hidden after:font-black after:content-[attr(data-label)] ${className}`}
    >
      {text}
    </span>
  );
}

// A row of exclusive choices, like iOS's segmented control. The choices are
// native radio buttons, so the arrow keys, form semantics and screen-reader
// announcements all come from the browser instead of being rebuilt here.
// Each option's label is the segment, and an ink thumb glides to the chosen
// one, whose label turns heavy and takes the colour that reads on ink.
// `ariaLabel` is for an option whose visible text alone wouldn't make sense
// read out. `raised` is for a control inside a sheet, where the track takes
// the raised colour, as the sheet's other groups do (see Banner).
//
// Segments are all the same width, unless `proportional`: then each is as
// wide as its label plus an equal share of the room left over. That's for a
// row of labels that differ a lot in length, like the seven egg sizes
// ("Jumbo" beside "S"), which at equal widths would cut the long ones off.
//
// No segment is ever narrower than its label (min-w-max): when large text
// makes the labels too wide for one row, the row wraps onto a second one
// instead of cutting them down to "D…", "W…".
//
// `variant="chips"` draws the same radios as separate pills with no track,
// for the Overview's period control.
export function Segmented({ name, label, options, value, onChange, size = 'md', proportional = false, variant = 'segmented', raised = false }) {
  const chips = variant === 'chips';
  // The thumb is shared between segments through layoutId, which must be
  // unique to this control: two Segmented controls on a screen would
  // otherwise steal each other's thumb.
  const groupId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <LayoutGroup id={groupId}>
      {/* The track's corners are half a segment's height (both in rem), so it
          has full round ends on one row, and keeps the same corners when
          large text wraps it onto two. */}
      <div role="radiogroup" aria-label={label} className={`flex w-full flex-wrap ${chips ? 'gap-2' : `rounded-[1.375rem] ${raised ? 'bg-surface-raised' : 'bg-surface'}`}`}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <label
              key={option.value}
              // The radio itself is invisible, so the ring is drawn on the
              // segment when the radio inside has keyboard focus. Tab lands
              // on the chosen one, which is filled with ink, so there the
              // ring is drawn inside the fill in the colour of its text.
              className={`relative flex min-w-max ${HEIGHTS[size]} ${proportional ? 'flex-auto' : 'flex-1'} cursor-pointer items-center justify-center rounded-full text-subhead has-focus-visible:outline-2 ${chips ? 'bg-surface has-focus-visible:-outline-offset-4' : 'has-focus-visible:-outline-offset-7'} ${selected ? 'text-on-ink has-focus-visible:outline-on-ink' : 'has-focus-visible:outline-tint'}`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                aria-label={option.ariaLabel}
                // Covers the whole segment so a tap anywhere on it lands on
                // the radio; opacity-0 rather than display:none keeps it
                // focusable.
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
              {selected && (
                <motion.span
                  layoutId="segmented-thumb"
                  aria-hidden="true"
                  data-chip-thumb={chips ? '' : undefined}
                  className={`absolute rounded-full bg-label ${chips ? 'inset-0' : 'inset-1'}`}
                  transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
                />
              )}
              <ChoiceLabel text={option.label} selected={selected} className="px-2" />
            </label>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
