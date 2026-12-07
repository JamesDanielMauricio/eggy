import { Bug, Egg, HandCoins, Package, Pill, Wheat } from 'lucide-react';

const KIND_GLYPHS = { sale: HandCoins, expense: Package, harvest: Egg };

// The glyph says which kind of entry it is, and for an expense which item.
// The tiles are one colour, like Maya's icons, so the glyph carries it all;
// the text beside a tile always says the same in words. An item not listed
// here keeps the generic box.
const EXPENSE_GLYPHS = { Feeds: Wheat, 'Fly Trap': Bug, 'Medicines/Vitamins': Pill, Others: Package };

// A round tile with the glyph in the text colour on a grey fill. It's decoration
// (aria-hidden): the text beside it always says what the entry is. The
// glyph is 20px on every tile, the app's one icon size for tiles. On the
// small 28px tile that still fits: lucide draws inside a 24-unit box with
// about 2px of air on each side, so the drawing itself is about 17px.
export function KindTile({ kind, item, size = 36 }) {
  const kindGlyph = KIND_GLYPHS[kind];
  const Glyph = kind === 'expense' ? (EXPENSE_GLYPHS[item] ?? kindGlyph) : kindGlyph;
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center rounded-full bg-fill text-label"
      style={{ width: size, height: size }}
    >
      <Glyph size={20} strokeWidth={2} />
    </span>
  );
}
