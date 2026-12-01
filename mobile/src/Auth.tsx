import { useState } from 'react';
import { db, unwrap } from './data';

export const ACCESS_NOTICE = 'You are not verified by the COMPANY';

export default function Auth({ onBack }: { onBack?: () => void }) {
  const [role, setRole] = useState<'admin' | 'donor' | 'ngo'>('admin');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (role !== 'admin') {
      setMessage(ACCESS_NOTICE);
      return;
    }
    setBusy(true);
    setMessage('');
    const f = new FormData(e.currentTarget);
    try {
      const email = String(f.get('email') || '').trim();
      const password = String(f.get('password') || '');
      const result = unwrap(await db.auth.signInWithPassword({ email, password }));
      const profile = unwrap(
        await db.from('profiles').select('role').eq('id', result.user!.id).single(),
      );
      if (profile?.role !== 'admin') {
        await db.auth.signOut().catch(() => {});
        sessionStorage.removeItem('food4all-login-role');
        throw Error(ACCESS_NOTICE);
      }
      sessionStorage.setItem('food4all-login-role', 'admin');
      window.location.hash = '/home';
    } catch (err: any) {
      sessionStorage.removeItem('food4all-login-role');
      setMessage(err?.message || 'Connection interrupted. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      {onBack && (
        <button type="button" className="text-button" onClick={onBack}>
          ← Back to journey
        </button>
      )}
      <div className="auth-art">
        <span className="flower" aria-hidden="true">✳</span>
        <p className="eyebrow">GOOD FOOD. SHARED WITH CARE.</p>
        <h1>
          Good food.
          <br />
          <em>Greater purpose.</em>
        </h1>
        <p>
          A little extra can mean everything.
          <br />
          Connecting food with the people who need it.
        </p>
        <span className="veg">VEGETARIAN ONLY · INDIA</span>
      </div>

      <form onSubmit={submit} className="panel">
        <div className="auth-heading">
          <h2>Welcome back</h2>
          <span className="eyebrow">PRIVATE PILOT</span>
        </div>

        <fieldset disabled={busy}>
          <div className="login-roles" role="group" aria-label="Account type">
            {(
              [
                ['donor', 'Lawn / donor'],
                ['ngo', 'NGO'],
                ['admin', 'Admin'],
              ] as const
            ).map(([value, label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={role === value}
                onClick={() => {
                  setRole(value);
                  setMessage('');
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {role === 'admin' ? (
            <>
              <p>Sign in with your company-approved admin account.</p>
              <label className="field">
                <span>Admin email</span>
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="Your admin email"
                />
              </label>
              <label className="field">
                <span>Password</span>
                <input
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                />
              </label>
            </>
          ) : (
            <p className="notice" role="status">
              {ACCESS_NOTICE}
            </p>
          )}

          <button className="primary full" disabled={busy}>
            {busy ? 'Checking access…' : role === 'admin' ? 'Sign in as admin' : 'Sign in'}
          </button>
        </fieldset>

        {message && (
          <p role="alert" className="notice">
            {message}
          </p>
        )}

        <p className="micro">
          Access is by invitation only. Currently, only company-approved admin accounts are active.
          Contact the company for onboarding.
        </p>
      </form>

      <p className="auth-footer">Made for sharing. Built on trust.</p>
    </div>
  );
}
