// A period's harvests added up, for Home's details. `average` is per harvest
// logged, and null (not 0 or NaN) when nothing was logged, so there's nothing
// to average.
export function harvestTotals(harvests) {
  let harvested = 0;
  let rejected = 0;
  for (const h of harvests) {
    harvested += h.harvested;
    rejected += h.rejected;
  }
  return { harvested, rejected, count: harvests.length, average: harvests.length ? harvested / harvests.length : null };
}
