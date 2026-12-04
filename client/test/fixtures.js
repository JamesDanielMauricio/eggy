// Shared made-up records for the lib tests (not the farm's figures).
export const TODAY = '2026-12-04'; // a Friday; ISO week 2026-W49 runs Mon Nov 30 – Sun Dec 6
export const sales = [
  { id: 's1', eggSize: 'Large', quantity: 300, date: '2026-11-03', pricePerEgg: 7, totalPrice: 2100, status: 'paid', description: null, createdAt: '2026-11-03T08:00:00.000Z' },
  { id: 's2', eggSize: 'Large', quantity: 60, date: '2026-11-20', pricePerEgg: 7.5, totalPrice: null, status: 'pending', description: null, createdAt: '2026-11-20T08:00:00.000Z' },
  { id: 's3', eggSize: 'Medium', quantity: 150, date: '2026-12-02', pricePerEgg: 7, totalPrice: 1050, status: 'paid', description: null, createdAt: '2026-12-02T08:00:00.000Z' },
];
export const expenses = [
  { id: 'e1', item: 'Feeds', quantity: 2, date: '2026-11-10', price: 1450, description: null, createdAt: '2026-11-10T08:00:00.000Z' },
  { id: 'e2', item: 'Others', quantity: 1, date: '2026-09-15', price: 300, description: null, createdAt: '2026-09-15T08:00:00.000Z' },
];
export const harvests = [
  { id: 'h1', harvested: 1000, rejected: 30, date: '2026-12-01', createdAt: '2026-12-01T08:00:00.000Z' },
  { id: 'h2', harvested: 1025, rejected: 31, date: '2026-12-03', createdAt: '2026-12-03T08:00:00.000Z' },
];
export const ledger = { sales, expenses, harvests };
