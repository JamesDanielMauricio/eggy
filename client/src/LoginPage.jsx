import { useState } from 'react';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import AppIcon from './components/AppIcon';
import { login } from './lib/api';

export default function LoginPage({ onLoggedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(username, password);
      onLoggedIn(user.username);
    } catch (err) {
      // Read the status directly instead of using errorMessage(): that helper
      // words a 401 as "your session has expired", which is wrong here, where
      // a 401 just means the username or password didn't match.
      setError(err.status === 401 ? 'Wrong username or password.' : 'Could not log in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <AppIcon size={72} />
          <h1 className="mt-4 text-[1.75rem] font-bold leading-9 text-label">Egg Farm Ledger</h1>
          <p className="mt-1 text-body text-label-2">Sign in to the farm&rsquo;s ledger</p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* An inset list: one rounded surface, a hairline between the rows.
              The hairline starts where the text starts, as in every other
              list in the app, so it sits on the password row's inner box. */}
          <div className="rounded-2xl bg-surface">
            <label className="flex min-h-11 items-center gap-3 px-4">
              <span className="w-24 shrink-0 text-body text-label">Username</span>
              {/* Phones capitalise the first letter of a text field by default,
                  which turned "demo" into "Demo" — and usernames are matched
                  exactly, so the login failed for no visible reason. */}
              <input
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                className="min-h-11 min-w-0 flex-1 bg-transparent text-body text-label"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>

            <div className="pl-4">
              <div className="flex min-h-11 items-center gap-3 border-t-[0.5px] border-separator pr-1">
                <label className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="w-24 shrink-0 text-body text-label">Password</span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    className="min-h-11 min-w-0 flex-1 bg-transparent text-body text-label"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>
                {/* Lets you check what you typed on a phone keyboard before
                    submitting, instead of retyping after a failed attempt. */}
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="flex size-11 shrink-0 items-center justify-center rounded-lg text-label-2 hover:text-label"
                >
                  {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                </button>
              </div>
            </div>
          </div>

          {/* At least 50px rather than exactly: with large text the label
              needs more height, and a fixed height would cut it off. */}
          <button
            type="submit"
            disabled={submitting}
            className="mt-6 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-accent text-body font-semibold text-on-accent active:opacity-80 disabled:opacity-70"
          >
            {submitting && <LoaderCircle size={17} className="motion-safe:animate-spin" aria-hidden="true" />}
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>

          {error && (
            <p role="alert" className="mt-4 text-center text-subhead text-destructive">
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
