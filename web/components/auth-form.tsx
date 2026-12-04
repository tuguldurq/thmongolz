'use client';

import { ArrowRight, Gamepad2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import './auth-form.css';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const register = mode === 'register';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPending(true);
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (!response.ok) {
        const problem = (await response.json()) as { detail?: string };
        throw new Error(problem.detail || 'Unable to continue');
      }
      router.push('/dashboard');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to continue');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="auth-layout">
      <div className="auth-feature">
        <span className="auth-kicker">
          <Gamepad2 size={16} /> THE MONGOLZ NETWORK
        </span>
        <div>
          <span className="eyebrow">One identity. Every world.</span>
          <h1>
            {register ? (
              <>
                Create without
                <br />
                <span>limits.</span>
              </>
            ) : (
              <>
                Welcome
                <br />
                <span>back.</span>
              </>
            )}
          </h1>
          <p>
            Manage games, publish versions, invite a team, and reach players through one production
            control plane.
          </p>
        </div>
        <div className="auth-proof">
          <span className="status live">Secure session</span>
          <span className="status live">Tenant isolated</span>
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-panel-inner">
          <span className="eyebrow">{register ? 'New account' : 'Account access'}</span>
          <h2>{register ? 'Start building' : 'Sign in'}</h2>
          <p className="muted">
            {register
              ? 'Your developer workspace is one minute away.'
              : 'Continue to your player and developer workspace.'}
          </p>
          <form className="form" onSubmit={submit}>
            {error && (
              <div className="notice error" role="alert">
                {error}
              </div>
            )}
            {register && (
              <div className="field-grid">
                <label>
                  Username
                  <input
                    name="username"
                    minLength={3}
                    maxLength={32}
                    pattern="[a-zA-Z0-9_.-]+"
                    required
                    autoComplete="username"
                    placeholder="steppe_dev"
                  />
                </label>
                <label>
                  Display name
                  <input
                    name="displayName"
                    minLength={2}
                    maxLength={80}
                    required
                    autoComplete="name"
                    placeholder="Steppe Studio"
                  />
                </label>
              </div>
            )}
            <label>
              Email address
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="you@studio.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                minLength={register ? 12 : undefined}
                maxLength={128}
                required
                autoComplete={register ? 'new-password' : 'current-password'}
                placeholder={register ? 'At least 12 characters' : 'Your password'}
              />
            </label>
            {!register && (
              <Link className="auth-forgot" href="/forgot-password">
                Forgot password?
              </Link>
            )}
            <button className="button auth-submit" disabled={pending}>
              {pending ? 'Please wait…' : register ? 'Create account' : 'Sign in'}{' '}
              <ArrowRight size={17} />
            </button>
          </form>
          <div className="auth-switch">
            {register ? 'Already have an account?' : 'New to the network?'}{' '}
            <Link href={register ? '/login' : '/register'}>
              {register ? 'Sign in' : 'Create an account'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
