import { useEffect, useRef } from 'react';
import { LogOut } from 'lucide-react';

// The account button, and the small menu it opens: who's signed in (several
// accounts share the ledger) and the way out. Tapping anywhere else closes it.
// No "are you sure?" on Sign out: signing back in is quick.
export function AccountMenu({ username, open, onOpen, onClose, onSignOut }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    if (!open) return;
    const handleDown = (event) => { if (!ref.current.contains(event.target)) close.current(); };
    window.addEventListener('pointerdown', handleDown);
    return () => window.removeEventListener('pointerdown', handleDown);
  }, [open]);

  return (
    <div ref={ref}>
      <button type="button" className="round on-band on-colour" aria-label="Account" aria-expanded={open} onClick={open ? onClose : onOpen}>
        <span className="avatar" aria-hidden="true">{(Array.from(username.trim())[0] ?? '').toUpperCase()}</span>
      </button>
      {open && (
        <div className="account-menu">
          <p className="px-2 pb-2">Signed in as <b>{username}</b></p>
          <button type="button" className="pill w-full bg-soft hover:bg-softer" onClick={onSignOut}>
            <LogOut size={18} aria-hidden="true" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
