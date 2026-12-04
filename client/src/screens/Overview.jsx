import { LargeTitle } from '../components/LargeTitle';

// The first tab. For now only its title, the account button beside it and
// the shell's notice under it; the period control, balance card, chart and
// lists are built on this. `notice` is the "Updating…" pill or the refresh
// banner, which AppShell decides on because they're about the whole ledger.
export function Overview({ account, notice }) {
  return <LargeTitle title="Overview" trailing={account} below={notice} />;
}
