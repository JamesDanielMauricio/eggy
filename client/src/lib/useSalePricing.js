import { useState } from 'react';
import { salePrices, saleTotal } from './salePricing';

// The three linked prices of a sale form. An edit starts from the sale's
// own total; a new sale starts empty, and its price is typed.
export function useSalePricing(quantity, sale) {
  const [source, setSource] = useState(() => (sale
    ? { basis: 'existing', amount: saleTotal(sale).toFixed(2), quantity: sale.quantity }
    : { basis: 'perEgg', amount: '' }));

  return {
    ...salePrices(source, quantity),
    changePerEgg: (amount) => setSource({ basis: 'perEgg', amount }),
    changePerTray: (amount) => setSource({ basis: 'perTray', amount }),
    changeTotal: (amount) => setSource({ basis: 'total', amount }),
  };
}
