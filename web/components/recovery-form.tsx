'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import '@/components/auth-form.css';

export function RecoveryForm({
  mode,
  token,
}: {
  mode: 'request' | 'reset' | 'verify';
  token?: string;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    setMessage('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch('/api/auth/recover', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-recovery-action': mode === 'reset' ? 'confirm' : mode,
        },
        body: JSON.stringify(mode === 'request' ? values : { ...values, token }),
      });
      if (!response.ok) {
        const problem = (await response.json()) as { detail?: string };
        throw new Error(problem.detail || 'Unable to complete the request');
      }
      setMessage(
        mode === 'request'
          ? 'If the account exists, reset instructions have been queued.'
          : mode === 'verify'
            ? 'Email verified. You can continue to the dashboard.'
            : 'Password updated. You can now sign in.',
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to complete the request');
    } finally {
      setPending(false);
    }
  }

  const title =
    mode === 'request' ? 'Reset password' : mode === 'reset' ? 'Choose a password' : 'Verify email';
  return (
    <div className="recovery-page">
      <div className="panel recovery-panel">
        <span className="eyebrow">Account recovery</span>
        <h1>{title}</h1>
        <p className="muted">
          {mode === 'request'
            ? 'Enter your email. Account existence is intentionally not disclosed.'
            : 'This secure link can only be used once.'}
        </p>
        <form className="form" onSubmit={submit}>
          {error && (
            <div className="notice error" role="alert">
              {error}
            </div>
          )}
          {message && (
            <div className="notice success" role="status">
              {message}
            </div>
          )}
          {mode === 'request' && (
            <label>
              Email address
              <input name="email" type="email" required autoComplete="email" />
            </label>
          )}
          {mode === 'reset' && (
            <label>
              New password
              <input
                name="password"
                type="password"
                minLength={12}
                maxLength={128}
                required
                autoComplete="new-password"
              />
            </label>
          )}
          {mode === 'verify' && !token && (
            <div className="notice error">Verification token is missing.</div>
          )}
          <button className="button" disabled={pending || (mode !== 'request' && !token)}>
            {pending ? 'Working…' : mode === 'verify' ? 'Verify email' : 'Continue'}{' '}
            <ArrowRight size={16} />
          </button>
        </form>
        <Link className="recovery-back" href="/login">
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
