import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Egg } from './components/Egg';
import { login } from './lib/api';
import { EGG_SIZES } from './lib/catalog';
import { useBoardColour } from './lib/useBoardColour';

const ROW_OF_EGGS = EGG_SIZES.filter((size) => size !== 'Reject');

export default function LoginPage({ onLoggedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const usernameId = useId();
  const passwordId = useId();
  useBoardColour('blue', false, '--ground');

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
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
    <main className="sign-in">
      <div className="sign-in-hero">
        <h1>Egg Farm Ledger</h1>
        <p className="mt-3 text-name">Sign in to the farm’s ledger</p>
        <div className="egg-row">
          {ROW_OF_EGGS.map((size) => <Egg key={size} size={size} scale={2.95} outline={2.5} />)}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor={usernameId} className="field-label">Username</label>
          {/* Phones capitalise the first letter of a text field by default,
              which turned "demo" into "Demo" — and usernames are matched
              exactly, so the login failed for no visible reason. */}
          <input
            id={usernameId}
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            className="box"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor={passwordId} className="field-label">Password</label>
          <div className="relative">
            <input
              id={passwordId}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              className="box pr-12"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {/* Lets you check what you typed on a phone keyboard before
                submitting, instead of retyping after a failed attempt. */}
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="round quiet absolute top-1/2 right-[3px] -translate-y-1/2"
            >
              {showPassword ? <EyeOff size={22} aria-hidden="true" /> : <Eye size={22} aria-hidden="true" />}
            </button>
          </div>
          {error && <p role="alert" className="field-error">{error}</p>}
        </div>

        {/* Not disabled while it works: that would drop the keyboard's focus. */}
        <button type="submit" aria-disabled={submitting || undefined} className="pill go main-button on-colour w-full">
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
