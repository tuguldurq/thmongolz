'use client';

import { Plus, Users } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { api, body } from '@/lib/api';
import { Studio } from '@/lib/types';

export default function StudiosPage() {
  const [studios, setStudios] = useState<Studio[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [inviteStudio, setInviteStudio] = useState<Studio | null>(null);

  const load = () => api<Studio[]>('studios').then(setStudios);
  useEffect(() => {
    void load().catch(() => setError('Unable to load studios'));
  }, []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      await api<Studio>('studios', {
        method: 'POST',
        body: body(Object.fromEntries(new FormData(event.currentTarget))),
      });
      setOpen(false);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to create studio');
    } finally {
      setPending(false);
    }
  }

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!inviteStudio) return;
    setPending(true);
    setError('');
    try {
      await api(`studios/${inviteStudio.id}/invitations`, {
        method: 'POST',
        body: body(Object.fromEntries(new FormData(event.currentTarget))),
      });
      setInviteStudio(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to send invitation');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="dashboard-title">
        <div>
          <span className="eyebrow">Organizations</span>
          <h1>Studios</h1>
          <p>Own games, invite collaborators, and isolate every project.</p>
        </div>
        <button className="button" onClick={() => setOpen(true)}>
          <Plus size={17} /> New studio
        </button>
      </div>
      {error && !open && <div className="notice error">{error}</div>}
      <div className="workspace-grid">
        {studios.map((studio) => (
          <article className="panel workspace-card" key={studio.id}>
            <span className="status live">{studio.role}</span>
            <h3>{studio.name}</h3>
            <p>/{studio.slug}</p>
            <footer>
              <span className="muted">{new Date(studio.createdAt).toLocaleDateString()}</span>
              {studio.role === 'OWNER' || studio.role === 'ADMIN' ? (
                <button className="text-action" onClick={() => setInviteStudio(studio)}>
                  <Users size={14} /> Invite
                </button>
              ) : (
                <span className="muted">View only</span>
              )}
            </footer>
          </article>
        ))}
      </div>
      {!studios.length && (
        <div className="panel empty-launch">
          <Users />
          <div>
            <h3>No studios yet</h3>
            <p>Create a studio before registering games or inviting teammates.</p>
          </div>
          <button className="button" onClick={() => setOpen(true)}>
            Create studio
          </button>
        </div>
      )}
      {open && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={() => setOpen(false)}>
          <div
            className="panel dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="studio-dialog-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2 id="studio-dialog-title">Create studio</h2>
            <p className="muted">A studio owns games and role assignments.</p>
            <form className="form" onSubmit={create}>
              {error && <div className="notice error">{error}</div>}
              <label>
                Studio name
                <input
                  name="name"
                  minLength={2}
                  maxLength={80}
                  required
                  autoFocus
                  placeholder="Steppe Works"
                />
              </label>
              <label>
                Studio slug
                <input
                  name="slug"
                  minLength={3}
                  maxLength={48}
                  required
                  pattern="[a-z0-9-]+"
                  placeholder="steppe-works"
                />
              </label>
              <div className="dialog-actions">
                <button className="button secondary" type="button" onClick={() => setOpen(false)}>
                  Cancel
                </button>
                <button className="button" disabled={pending}>
                  Create studio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {inviteStudio && (
        <div
          className="dialog-backdrop"
          role="presentation"
          onMouseDown={() => setInviteStudio(null)}
        >
          <div
            className="panel dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-dialog-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2 id="invite-dialog-title">Invite to {inviteStudio.name}</h2>
            <p className="muted">
              Invitations are bound to the account email and expire in seven days.
            </p>
            <form className="form" onSubmit={invite}>
              {error && <div className="notice error">{error}</div>}
              <label>
                Email address
                <input name="email" type="email" required autoFocus />
              </label>
              <label>
                Role
                <select name="role" defaultValue="DEVELOPER">
                  <option value="ADMIN">Admin</option>
                  <option value="DEVELOPER">Developer</option>
                  <option value="VIEWER">Viewer</option>
                </select>
              </label>
              <div className="dialog-actions">
                <button
                  className="button secondary"
                  type="button"
                  onClick={() => setInviteStudio(null)}
                >
                  Cancel
                </button>
                <button className="button" disabled={pending}>
                  Send invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
