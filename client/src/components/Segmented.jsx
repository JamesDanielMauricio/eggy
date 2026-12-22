import { useId } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { KIND_FILL } from './kinds';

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
      className={`relative text-center ${selected ? 'font-black' : 'font-bold'} after:invisible after:block after:h-0 after:overflow-hidden after:font-black after:content-[attr(data-label)] ${className}`}
    >
      {text}
    </span>
  );
}

// A set of exclusive choices. They're native radio buttons, so the arrow
// keys, form semantics and screen-reader announcements all come from the
// browser instead of being rebuilt here. Each option's label is what's drawn
// and tapped; the chosen one is filled, and its words turn heavy and take the
// colour that reads on the fill. `raised` is for one inside a sheet, which
// takes the raised colour, as the sheet's other groups do (see Banner).
//
// Two shapes, by `variant`:
// - 'switch', like iOS's segmented control: a few short choices in one track,
//   all the same width, with a thumb that glides to the chosen one. An option
//   with a `kind` (sale, expense, harvest) wears that kind's colour when
//   chosen instead of ink, with its words and focus ring dark.
// - 'pills': a wrapping row of separate pills, each as wide as its words.
//   That's for choices with longer names, like the seven egg sizes, which
//   would have to be cut down to "XS" and "XL" to share one track.
//
// No choice in a track is ever narrower than its label (min-w-max): when
// large text makes the labels too wide for one row, the row wraps onto a
// second one instead of cutting them down to "D…", "W…". A pill can fill a row
// by itself, so its words wrap inside it if even that is too narrow. Each is
// at least 44px tall: a minimum on each rather than a fixed height on the row,
// so the row can grow when it wraps.
export function Segmented({ name, label, options, value, onChange, variant = 'switch', raised = false }) {
  const pills = variant === 'pills';
  const ground = raised ? 'bg-surface-raised' : 'bg-surface';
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
      <div role="radiogroup" aria-label={label} className={`flex w-full flex-wrap ${pills ? 'gap-2' : `rounded-[1.375rem] ${ground}`}`}>
        {options.map((option) => {
          const selected = option.value === value;
          const chosen = option.kind ? 'text-on-kind has-focus-visible:outline-on-kind' : 'text-on-ink has-focus-visible:outline-on-ink';
          const shape = pills
            ? `max-w-full px-3 has-focus-visible:-outline-offset-4 ${selected ? 'bg-label' : ground}`
            : 'min-w-max flex-1 has-focus-visible:-outline-offset-7';
          return (
            <label
              key={option.value}
              // The radio itself is invisible, so the ring is drawn on the
              // segment when the radio inside has keyboard focus. Tab lands
              // on the chosen one, which is filled, so there the
              // ring is drawn inside the fill in the colour of its text.
              className={`relative flex min-h-11 cursor-pointer items-center justify-center rounded-full text-subhead has-focus-visible:outline-2 ${shape} ${selected ? chosen : 'has-focus-visible:outline-tint'}`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                // Covers the whole choice so a tap anywhere on it lands on
                // the radio; opacity-0 rather than display:none keeps it
                // focusable.
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
              {selected && !pills && (
                <motion.span
                  layoutId="segmented-thumb"
                  aria-hidden="true"
                  data-thumb=""
                  className={`absolute inset-1 rounded-full ${KIND_FILL[option.kind] ?? 'bg-label'}`}
                  transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
                />
              )}
              <ChoiceLabel text={option.label} selected={selected} className={pills ? '' : 'px-2'} />
            </label>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
