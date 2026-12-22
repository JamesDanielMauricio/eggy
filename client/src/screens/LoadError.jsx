import { CircleAlert, RefreshCw } from 'lucide-react';

// The words useLedger gives a failed load that brought no reason of its own:
// no connection, or a server error without a message. Under the heading they
// only said the same thing twice, so the screen says instead what happened
// and what to do, in words true of both cases.
const NO_REASON = 'Could not load your records. Please retry.';
const NO_REASON_BODY = 'Your records are kept online and didn’t come through this time. Check your connection, then retry.';

// The first load failed, so there's no board to show. A failure that has its
// own words (the session ran out, or the server said what went wrong) still
// shows them as they are.
export function LoadError({ message, onRetry }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-ground px-8 text-center text-white">
      <div role="alert" className="flex flex-col items-center">
        <CircleAlert size={28} aria-hidden="true" />
        <h1 className="mt-3 text-heading font-heavy">Couldn’t load the ledger</h1>
        <p className="mt-1 max-w-sm text-pretty">{message === NO_REASON ? NO_REASON_BODY : message}</p>
      </div>
      <button type="button" onClick={onRetry} className="pill on-colour mt-6 bg-card px-6 text-ink hover:bg-soft">
        <RefreshCw size={18} aria-hidden="true" />
        Retry
      </button>
    </main>
  );
}
