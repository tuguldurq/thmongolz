'use client';

import { Check, DollarSign, Gamepad2, UserX, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { api, body } from '@/lib/api';

interface Approval {
  id: string;
  gameId: string;
  version: string;
  scanStatus: string;
  createdAt: string;
}

interface FinanceAudit {
  action: string;
  resourceType: string;
  outcome: string;
  occurredAt: string;
}

interface BetaApplication {
  id: string;
  applicantType: string;
  email: string;
  displayName: string;
  studioName: string | null;
  gameSummary: string | null;
  engine: string | null;
  regionId: string | null;
  status: string;
  createdAt: string;
}

interface GameCategory {
  id: string;
  name: string;
  slug: string;
  active: boolean;
}

export default function AdminPage() {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [finance, setFinance] = useState<FinanceAudit[]>([]);
  const [applications, setApplications] = useState<BetaApplication[]>([]);
  const [categories, setCategories] = useState<GameCategory[]>([]);
  const [categoryDraft, setCategoryDraft] = useState({ name: '', slug: '', active: true });

  useEffect(() => {
    void Promise.all([
      api<Approval[]>('admin/publishing/approvals'),
      api<GameCategory[]>('admin/categories'),
    ])
      .then(([pendingApprovals, managedCategories]) => {
        setApprovals(pendingApprovals);
        setCategories(managedCategories);
      })
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : 'Unable to load approvals'),
      );
  }, []);

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const created = await api<GameCategory>('admin/categories', {
        method: 'POST',
        body: body(categoryDraft),
      });
      setCategories((current) =>
        [...current, created].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setCategoryDraft({ name: '', slug: '', active: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to create category');
    }
  }

  async function updateCategory(category: GameCategory) {
    try {
      const updated = await api<GameCategory>(`admin/categories/${category.id}`, {
        method: 'PATCH',
        body: body(category),
      });
      setCategories((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update category');
    }
  }

  async function loadApplications() {
    setError('');
    try {
      setApplications(await api<BetaApplication[]>('admin/beta/applications'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load beta applications');
    }
  }

  async function reviewApplication(application: BetaApplication, status: string) {
    try {
      await api(`admin/beta/applications/${application.id}/review`, {
        method: 'POST',
        body: body({ status, note: `Technical beta review: ${status.toLowerCase()}` }),
      });
      setApplications((current) =>
        current.map((item) => (item.id === application.id ? { ...item, status } : item)),
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to review application');
    }
  }

  async function loadFinance() {
    setError('');
    try {
      setFinance(await api<FinanceAudit[]>('admin/finance/audit-events'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load finance audit');
    }
  }

  async function review(item: Approval, decision: 'APPROVED' | 'REJECTED') {
    setPending(true);
    setError('');
    try {
      await api(`admin/publishing/versions/${item.id}/review`, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: body({
          decision,
          note:
            decision === 'APPROVED'
              ? 'Approved from the administration console.'
              : 'Rejected from the administration console.',
        }),
      });
      setApprovals((current) => current.filter((approval) => approval.id !== item.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Review failed');
    } finally {
      setPending(false);
    }
  }

  async function moderate(event: FormEvent<HTMLFormElement>, resource: 'accounts' | 'games') {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setError('');
    const values = Object.fromEntries(new FormData(form));
    try {
      await api(`admin/moderation/${resource}/${values.resourceId}/suspend`, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: body({ reason: values.reason }),
      });
      form.reset();
      setError(`${resource === 'accounts' ? 'Account' : 'Game'} suspended`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Moderation action failed');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="dashboard-title">
        <div>
          <span className="eyebrow">Platform operations</span>
          <h1>Publishing review</h1>
          <p>Only platform administrators see and approve pending releases.</p>
        </div>
      </div>
      {error && <div className="notice error">{error}</div>}
      <div className="dashboard-section-title">
        <h2>Game categories</h2>
        <span className="muted">Only active categories can be assigned to games.</span>
      </div>
      <section className="panel category-manager">
        <form className="category-create" onSubmit={createCategory}>
          <label>
            Category name
            <input
              value={categoryDraft.name}
              onChange={(event) =>
                setCategoryDraft((current) => ({
                  ...current,
                  name: event.target.value,
                  slug:
                    current.slug ||
                    event.target.value
                      .toLowerCase()
                      .trim()
                      .replace(/[^a-z0-9]+/g, '-'),
                }))
              }
              minLength={2}
              maxLength={64}
              required
              placeholder="Racing"
            />
          </label>
          <label>
            Slug
            <input
              value={categoryDraft.slug}
              onChange={(event) =>
                setCategoryDraft((current) => ({ ...current, slug: event.target.value }))
              }
              pattern="[a-z0-9-]+"
              minLength={2}
              maxLength={48}
              required
              placeholder="racing"
            />
          </label>
          <button className="button">Create category</button>
        </form>
        <div className="category-admin-list">
          {categories.map((category) => (
            <div className="category-admin-row" key={category.id}>
              <input
                aria-label={`${category.name} category name`}
                value={category.name}
                onChange={(event) =>
                  setCategories((current) =>
                    current.map((item) =>
                      item.id === category.id ? { ...item, name: event.target.value } : item,
                    ),
                  )
                }
              />
              <input
                aria-label={`${category.name} category slug`}
                value={category.slug}
                onChange={(event) =>
                  setCategories((current) =>
                    current.map((item) =>
                      item.id === category.id ? { ...item, slug: event.target.value } : item,
                    ),
                  )
                }
              />
              <label className="category-active">
                <input
                  type="checkbox"
                  checked={category.active}
                  onChange={(event) =>
                    setCategories((current) =>
                      current.map((item) =>
                        item.id === category.id ? { ...item, active: event.target.checked } : item,
                      ),
                    )
                  }
                />
                Active
              </label>
              <button className="button secondary" onClick={() => updateCategory(category)}>
                Save
              </button>
            </div>
          ))}
          {!categories.length && <p className="muted">No game categories have been created.</p>}
        </div>
      </section>
      <div className="panel table-panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>Version</th>
              <th>Game</th>
              <th>Scanner</th>
              <th>Submitted</th>
              <th>Decision</th>
            </tr>
          </thead>
          <tbody>
            {approvals.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>v{item.version}</strong>
                </td>
                <td>{item.gameId}</td>
                <td>
                  <span className="status live">{item.scanStatus}</span>
                </td>
                <td>{new Date(item.createdAt).toLocaleString()}</td>
                <td className="review-actions">
                  <button
                    className="button"
                    disabled={pending}
                    onClick={() => review(item, 'APPROVED')}
                  >
                    <Check size={14} /> Approve
                  </button>
                  <button
                    className="button danger"
                    disabled={pending}
                    onClick={() => review(item, 'REJECTED')}
                  >
                    <X size={14} /> Reject
                  </button>
                </td>
              </tr>
            ))}
            {!approvals.length && !error && (
              <tr>
                <td colSpan={5} className="muted">
                  No versions are waiting for review.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="dashboard-section-title">
        <h2>Beta applications</h2>
        <button className="button secondary" onClick={loadApplications}>
          Load applications
        </button>
      </div>
      <div className="panel table-panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>Applicant</th>
              <th>Type</th>
              <th>Game/stack</th>
              <th>Region</th>
              <th>Status</th>
              <th>Decision</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((application) => (
              <tr key={application.id}>
                <td>
                  <strong>{application.displayName}</strong>
                  <span>{application.email}</span>
                </td>
                <td>{application.applicantType}</td>
                <td>
                  <strong>{application.studioName || 'Independent'}</strong>
                  <span>{application.engine || application.gameSummary || 'No summary'}</span>
                </td>
                <td>{application.regionId || 'Not selected'}</td>
                <td>
                  <span className="status pending">{application.status}</span>
                </td>
                <td className="review-actions">
                  <button
                    className="button"
                    onClick={() => reviewApplication(application, 'APPROVED')}
                  >
                    Approve
                  </button>
                  <button
                    className="button danger"
                    onClick={() => reviewApplication(application, 'REJECTED')}
                  >
                    Reject
                  </button>
                </td>
              </tr>
            ))}
            {!applications.length && (
              <tr>
                <td className="muted" colSpan={6}>
                  Load pending beta applications to review them.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="admin-tools">
        <form
          className="panel moderation-card"
          onSubmit={(event) => void moderate(event, 'accounts')}
        >
          <UserX />
          <h2>Suspend account</h2>
          <p className="muted">Revokes refresh tokens and writes an immutable audit record.</p>
          <label>
            Account UUID
            <input name="resourceId" required pattern="[0-9a-fA-F-]{36}" />
          </label>
          <label>
            Reason
            <textarea name="reason" required maxLength={2000} rows={3} />
          </label>
          <button className="button danger" disabled={pending}>
            Suspend account
          </button>
        </form>
        <form className="panel moderation-card" onSubmit={(event) => void moderate(event, 'games')}>
          <Gamepad2 />
          <h2>Suspend game</h2>
          <p className="muted">Removes the game from publication and records the reason.</p>
          <label>
            Game UUID
            <input name="resourceId" required pattern="[0-9a-fA-F-]{36}" />
          </label>
          <label>
            Reason
            <textarea name="reason" required maxLength={2000} rows={3} />
          </label>
          <button className="button danger" disabled={pending}>
            Suspend game
          </button>
        </form>
        <section className="panel moderation-card">
          <DollarSign />
          <h2>Finance audit</h2>
          <p className="muted">Finance administrators can inspect payment and payout events.</p>
          <button className="button secondary" onClick={loadFinance}>
            Load audit events
          </button>
          <div className="finance-list">
            {finance.map((event) => (
              <div key={`${event.action}-${event.occurredAt}`}>
                <strong>{event.action}</strong>
                <span>
                  {event.outcome} · {new Date(event.occurredAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
