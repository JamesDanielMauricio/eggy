import { CircleAlert, X } from 'lucide-react';

// Something that failed, said on the board until it's put right or dismissed.
// role="alert" makes a screen reader read it out the moment it appears.
export function Banner({ children, actionLabel, onAction, onDismiss }) {
  return (
    <div role="alert" className="notice flex items-center gap-2 rounded-box bg-card py-1 pr-1 pl-3 text-ink">
      <CircleAlert size={20} className="shrink-0 text-money-out" aria-hidden="true" />
      <p className="min-w-0 flex-1 py-2 text-pretty">{children}</p>
      <button type="button" className="pill quiet shrink-0" onClick={onAction}>{actionLabel}</button>
      {onDismiss && (
        <button type="button" className="round quiet" aria-label="Dismiss" onClick={onDismiss}>
          <X size={20} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
