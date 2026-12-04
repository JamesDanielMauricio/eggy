import { useState } from 'react';
import { salePrices, saleTotal } from './salePricing';

// `initialSource` is where a new sale's prices start, such as the last
// per-tray price for its size ({ basis: 'perTray', amount: '210.00' }), so
// the owner doesn't retype a price that rarely changes. It's ignored when
// editing (the sale's own total wins) and when its amount is blank (no
// earlier sale to carry over), which starts empty, as before.
export function useSalePricing(quantity, sale, initialSource) {
  const [source, setSource] = useState(() => {
    if (sale) return { basis: 'existing', amount: saleTotal(sale).toFixed(2), quantity: sale.quantity };
    if (initialSource?.amount) return initialSource;
    return { basis: 'perEgg', amount: '' };
  });

  return {
    ...salePrices(source, quantity),
    changePerEgg: (amount) => setSource({ basis: 'perEgg', amount }),
    changePerTray: (amount) => setSource({ basis: 'perTray', amount }),
    changeTotal: (amount) => setSource({ basis: 'total', amount }),
    reset: () => setSource({ basis: 'perEgg', amount: '' }),
  };
}
