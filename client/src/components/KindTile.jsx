import { Bug, Package, Pill, Wheat } from 'lucide-react';
import { KIND_FILL, KIND_ICON } from './kinds';

// An expense's icon says what was bought. An item not listed here gets the
// plain expense receipt.
const EXPENSE_ICONS = { Feeds: Wheat, 'Fly Trap': Bug, 'Medicines/Vitamins': Pill, Others: Package };

// The icon's size inside each size of tile: small beside the expense types,
// 40px in the lists, and large at the top of a record's details.
const ICON_SIZE = { 28: 20, 40: 22, 56: 28 };

// A round tile in its kind's colour, the same colour as that kind's Record
// button: green for a sale, coral for an expense, yellow for a harvest. It's
// decoration (aria-hidden), and colour never works alone: the icon differs
// too, and the text beside a tile always says what the record is.
export function KindTile({ kind, item, size = 40 }) {
  const Icon = (kind === 'expense' && EXPENSE_ICONS[item]) || KIND_ICON[kind];
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full ${KIND_FILL[kind]} text-on-kind`}
      style={{ width: size, height: size }}
    >
      <Icon size={ICON_SIZE[size]} strokeWidth={2} />
    </span>
  );
}
