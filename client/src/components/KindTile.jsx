import { Bug, Egg, HandCoins, Package, Pill, Wheat } from 'lucide-react';

const KINDS = {
  sale: { Glyph: HandCoins, background: 'bg-kind-sale' },
  expense: { Glyph: Package, background: 'bg-kind-expense' },
  harvest: { Glyph: Egg, background: 'bg-kind-harvest' },
};

// The colour says which kind of entry it is, and for an expense the glyph
// says which item. Colour alone can't tell the items apart: no set of five
// colours stayed distinct for colour-blind readers. An item not listed
// here keeps the generic box.
const EXPENSE_GLYPHS = { Feeds: Wheat, 'Fly Trap': Bug, 'Medicines/Vitamins': Pill, Others: Package };

// A round tile with a white glyph on the kind's colour. It's decoration
// (aria-hidden): the text beside it always says what the entry is. The
// glyph is 20px on every tile, the app's one icon size for tiles. On the
// small 28px tile that still fits: lucide draws inside a 24-unit box with
// about 2px of air on each side, so the drawing itself is about 17px.
export function KindTile({ kind, item, size = 36 }) {
  const { Glyph: kindGlyph, background } = KINDS[kind];
  const Glyph = kind === 'expense' ? (EXPENSE_GLYPHS[item] ?? kindGlyph) : kindGlyph;
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full text-white ${background}`}
      style={{ width: size, height: size }}
    >
      <Glyph size={20} strokeWidth={2} />
    </span>
  );
}
