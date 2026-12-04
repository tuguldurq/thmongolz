'use client';

import { FormEvent, useEffect, useState } from 'react';
import { api, body } from '@/lib/api';
import { Account } from '@/lib/types';

export default function ProfilePage() {
  const [account, setAccount] = useState<Account | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    void api<Account>('auth/me')
      .then(setAccount)
      .catch(() => setError('Unable to load profile'));
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setError('');
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget));
      const updated = await api<Account>('auth/me', { method: 'PATCH', body: body(values) });
      setAccount(updated);
      setMessage('Profile saved');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save profile');
    }
  }

  return (
    <>
      <div className="dashboard-title">
        <div>
          <span className="eyebrow">Identity</span>
          <h1>Profile</h1>
          <p>Manage the public information attached to your account.</p>
        </div>
      </div>
      <form className="panel form game-form" onSubmit={save}>
        {error && <div className="notice error">{error}</div>}
        {message && <div className="notice success">{message}</div>}
        <label>
          Email
          <input value={account?.email || ''} disabled readOnly />
        </label>
        <div className="field-grid">
          <label>
            Username
            <input
              key={`u-${account?.username}`}
              name="username"
              defaultValue={account?.username}
              minLength={3}
              maxLength={32}
              pattern="[a-zA-Z0-9_.-]+"
              required
            />
          </label>
          <label>
            Display name
            <input
              key={`d-${account?.displayName}`}
              name="displayName"
              defaultValue={account?.displayName}
              minLength={2}
              maxLength={80}
              required
            />
          </label>
        </div>
        <label>
          Avatar URL
          <input
            name="avatarUrl"
            key={`a-${account?.avatarUrl || ''}`}
            type="url"
            defaultValue={account?.avatarUrl || ''}
            pattern="https://.*"
            placeholder="https://…"
          />
        </label>
        <div>
          <button className="button">Save profile</button>
        </div>
      </form>
    </>
  );
}
