import { useId } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';

// 36px for the period control, 40px for form segments. Minimums on each
// segment rather than a fixed height on the row, so the row can grow when
// large text wraps it onto two lines.
const HEIGHTS = { sm: 'min-h-9', md: 'min-h-10' };

// A row of exclusive choices, like iOS's segmented control. The choices are
// native radio buttons, so the arrow keys, form semantics and screen-reader
// announcements all come from the browser instead of being rebuilt here.
// Each option's label is the segment, and a white (dark: grey) thumb glides
// to the chosen one, whose label turns semibold. `ariaLabel` is for an
// option whose visible text alone wouldn't make sense read out.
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
// the chosen one filled mint with black text (13.1:1), for the Overview's
// period control. The semibold label still carries the choice too, so the
// mint is never the only cue.
export function Segmented({ name, label, options, value, onChange, size = 'md', proportional = false, variant = 'segmented' }) {
  const chips = variant === 'chips';
  // The thumb is shared between segments through layoutId, which must be
  // unique to this control: two Segmented controls on a screen would
  // otherwise steal each other's thumb.
  const groupId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <LayoutGroup id={groupId}>
      <div role="radiogroup" aria-label={label} className={`flex w-full flex-wrap ${chips ? 'gap-2' : 'rounded-[9px] bg-fill'}`}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <label
              key={option.value}
              // The radio itself is invisible, so the ring is drawn on the
              // segment when the radio inside has keyboard focus. Drawn
              // inside the segment, since a ring outside would overlap its
              // neighbours. On the chosen chip the ring is black, like its
              // text: the tint is mint itself in dark mode, so a tint ring
              // would vanish on the mint chip, the very one Tab lands on.
              className={`relative flex min-w-max ${HEIGHTS[size]} ${proportional ? 'flex-auto' : 'flex-1'} cursor-pointer items-center justify-center text-subhead has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 ${chips && selected ? 'has-focus-visible:outline-on-accent' : 'has-focus-visible:outline-tint'} ${chips ? 'rounded-full bg-fill' : 'rounded-[9px]'} ${chips && selected ? 'text-on-accent' : ''}`}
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
                  className={chips ? 'absolute inset-0 rounded-full bg-accent' : 'absolute inset-0.5 rounded-[7px] bg-thumb shadow-[0_1px_3px_rgba(0,0,0,0.15)]'}
                  transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
                />
              )}
              {/* The chosen label is semibold and the rest regular, so the
                  choice shows in the label itself, as on iPhone. The thumb
                  alone can't carry it: against its track it measures 1.27:1
                  in light mode and 2.1 to 2.8:1 in dark, under the 3:1 a
                  state needs (WCAG 1.4.11). Regular rather than medium for
                  the rest, because on Windows the browser draws Segoe UI's
                  medium with its semibold face, and the two looked the same.
                  Every label is laid out at its semibold width, chosen or
                  not, through an invisible copy of zero height in ::after,
                  so a new choice moves and resizes nothing; text-center
                  keeps a regular label in the middle of that width. Being
                  invisible, the copy isn't read out as part of the radio's
                  name either. */}
              <span
                data-label={option.label}
                className={`relative whitespace-nowrap px-2 text-center ${selected ? 'font-semibold' : ''} after:invisible after:block after:h-0 after:overflow-hidden after:font-semibold after:content-[attr(data-label)]`}
              >
                {option.label}
              </span>
            </label>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
