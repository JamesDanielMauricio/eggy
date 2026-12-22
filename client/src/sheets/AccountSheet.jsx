import { LogOut } from 'lucide-react';
import { DoneButton, Sheet } from '../components/Sheet';

// The username's first letter in a yellow circle: the account's picture.
// Decorative, because the text beside it (or the button's label) says who.
function Initial({ name, className }) {
  const letter = (Array.from(name.trim())[0] ?? '').toUpperCase();
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full bg-harvest font-black text-on-kind ${className}`}>
      {letter}
    </span>
  );
}

// Sits beside the Overview's title and opens the account sheet. The circle
// is 36px, but the button around it is 44px, the smallest comfortable tap.
// Both are fixed in px, like the tab bar's +: the letter is a picture (the
// button is named "Account"), and a circle that grew with large text would
// no longer fit beside the title, leaving an empty line of its own.
export function AccountButton({ username, onClick }) {
  return (
    <button type="button" aria-label="Account" onClick={onClick} className="-mr-[4px] flex size-[44px] shrink-0 items-center justify-center rounded-full">
      <Initial name={username} className="size-[36px] text-[17px]" />
    </button>
  );
}

// Who's signed in, and the way out. Only three things, so on phones the
// sheet is just tall enough for them (fitContent) rather than nearly the
// whole screen. Done in the top bar comes first, so the sheet opens with
// focus on it rather than on Log out, and a screen reader on a phone finds a
// control that closes the sheet.
export function AccountSheet({ open, onClose, username, onLogout }) {
  return (
    <Sheet open={open} onClose={onClose} title="Account" trailing={<DoneButton />} fitContent>
      <div className="flex flex-col items-center gap-3 pt-6 pb-8 text-center">
        <Initial name={username} className="size-14 text-title3" />
        <p className="text-body">Signed in as <span className="font-black">{username}</span></p>
      </div>
      {/* No "are you sure?": signing back in is quick. The sheet closes
          first, so it isn't left open behind the sign-in screen. */}
      <button
        type="button"
        onClick={() => { onClose(); onLogout(); }}
        className="flex min-h-11 w-full items-center gap-3 rounded-card bg-surface-raised px-4 text-left text-body font-extrabold text-destructive hover:bg-fill active:bg-fill"
      >
        <LogOut size={17} aria-hidden="true" />
        Log out
      </button>
    </Sheet>
  );
}
