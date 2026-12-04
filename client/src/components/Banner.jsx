import { CircleAlert } from 'lucide-react';

// An error shown in place, near whatever failed, with an optional way to
// fix it (Retry). role="alert" makes screen readers announce it the moment
// it appears. Unlike a toast it stays until the problem is gone.
export function Banner({ children, actionLabel, onAction }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl bg-surface px-4 py-3">
      <CircleAlert size={20} className="shrink-0 text-destructive" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-subhead">{children}</p>
      {actionLabel && (
        // The negative margins give the button a 44px tap target without
        // making the banner any taller.
        <button
          type="button"
          onClick={onAction}
          className="-my-3 -mr-2 min-h-11 shrink-0 px-2 text-subhead font-semibold text-tint hover:opacity-70 active:opacity-50"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
