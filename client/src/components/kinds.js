import { Egg, HandCoins, ReceiptText } from 'lucide-react';

// The three kinds of record, and how each one looks and reads, written once
// so a sale is the same green with the same icon wherever it shows up.
export const KINDS = ['sale', 'expense', 'harvest'];

export const KIND_LABEL = { sale: 'Sale', expense: 'Expense', harvest: 'Harvest' };
export const RECORD_LABEL = { sale: 'Record a sale', expense: 'Record an expense', harvest: 'Record a harvest' };

// Whole class names rather than `bg-${kind}`: Tailwind finds classes by
// reading the source as text, so one put together while the app runs would
// never get its styles. What sits on these fills is always text-on-kind.
export const KIND_FILL = { sale: 'bg-sale', expense: 'bg-expense', harvest: 'bg-harvest' };

export const KIND_ICON = { sale: HandCoins, expense: ReceiptText, harvest: Egg };
