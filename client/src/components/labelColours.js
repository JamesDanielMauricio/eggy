// The colour of a card's label: each egg size and each thing bought has its
// own, from index.css. A name that isn't in the lists gets the plain grey one.
const COLOURS = {
  'Extra Small': '--size-extra-small',
  Small: '--size-small',
  Medium: '--size-medium',
  Large: '--size-large',
  'Extra Large': '--size-extra-large',
  Jumbo: '--size-jumbo',
  Reject: '--size-reject',
  Feeds: '--item-feeds',
  'Fly Trap': '--item-fly-trap',
  'Medicines/Vitamins': '--item-medicine',
  Others: '--item-others',
};

export const labelColour = (name) => `var(${COLOURS[name] ?? '--item-others'})`;
