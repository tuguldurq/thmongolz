'use client';

import { CheckCircle2, CircleAlert, FlaskConical, Send } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { api, body } from '@/lib/api';
import './beta.css';

interface Gate {
  key: string;
  title: string;
  status: string;
  evidence: string;
}
interface Readiness {
  mode: string;
  regions: string[];
  ready: boolean;
  gates: Gate[];
}

export default function BetaPage() {
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    void fetch('/api/backend/launch/readiness')
      .then((response) => response.json() as Promise<Readiness>)
      .then(setReadiness)
      .catch(() => setError('Unable to load beta status'));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage('');
    setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await api('beta/applications', {
        method: 'POST',
        body: body({
          ...values,
          acceptTerms: values.acceptTerms === 'on',
          acceptPrivacy: values.acceptPrivacy === 'on',
          adultConfirmed: values.adultConfirmed === 'on',
        }),
      });
      setMessage('Application received. We will contact you using the submitted email.');
      event.currentTarget.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to submit application');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="beta-page section">
      <div className="container">
        <div className="beta-hero">
          <span className="eyebrow">
            <FlaskConical size={14} /> Controlled technical beta
          </span>
          <h1>
            Help shape the
            <br />
            <span>first worlds.</span>
          </h1>
          <p>
            Join a limited developer and player cohort. This beta is free and technical: payments,
            purchases, 500 CCU certification, and production-region compliance approval are
            intentionally unavailable.
          </p>
        </div>
        <div className="beta-grid">
          <form className="panel form beta-application" onSubmit={submit}>
            <div>
              <span className="eyebrow">Application</span>
              <h2>Request access</h2>
              <p className="muted">
                Adults 18+ only. We collect the minimum information required to review an
                application.
              </p>
            </div>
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
            <div className="field-grid">
              <label>
                I am a
                <select name="applicantType">
                  <option value="DEVELOPER">Developer</option>
                  <option value="TESTER">Tester</option>
                </select>
              </label>
              <label>
                Region
                <select name="regionId">
                  <option value="sea-sin-1">Singapore technical beta</option>
                </select>
              </label>
            </div>
            <label>
              Display name
              <input name="displayName" minLength={2} maxLength={80} required />
            </label>
            <label>
              Email
              <input name="email" type="email" required />
            </label>
            <label>
              Studio name
              <input name="studioName" maxLength={120} placeholder="Optional" />
            </label>
            <label>
              Engine / stack
              <input
                name="engine"
                maxLength={64}
                placeholder="Unity, custom TypeScript, browser…"
              />
            </label>
            <label>
              What do you want to test?
              <textarea
                name="gameSummary"
                rows={5}
                maxLength={2000}
                placeholder="Game type, multiplayer mode, or testing interest"
              />
            </label>
            <label className="consent">
              <input type="checkbox" name="acceptTerms" required />{' '}
              <span>I accept the technical-beta terms.</span>
            </label>
            <label className="consent">
              <input type="checkbox" name="acceptPrivacy" required />{' '}
              <span>I consent to the minimum required onboarding data processing.</span>
            </label>
            <label className="consent">
              <input type="checkbox" name="adultConfirmed" required />{' '}
              <span>I confirm that I am 18 or older.</span>
            </label>
            <button className="button" disabled={pending}>
              Apply <Send size={16} />
            </button>
          </form>
          <aside className="panel readiness-panel">
            <div className="readiness-title">
              <div>
                <span className="eyebrow">Launch status</span>
                <h2>{readiness?.ready ? 'Ready' : 'Technical beta gates'}</h2>
              </div>
              <span className={`status ${readiness?.ready ? 'live' : 'pending'}`}>
                {readiness?.mode || 'checking'}
              </span>
            </div>
            <p className="muted">
              A visible blocker means the platform must not be described as production-ready for
              that capability.
            </p>
            <div className="gate-list">
              {readiness?.gates.map((gate) => (
                <div className="gate" key={gate.key}>
                  {gate.status === 'PASS' ? <CheckCircle2 /> : <CircleAlert />}
                  <div>
                    <strong>{gate.title}</strong>
                    <span>
                      {gate.status} · {gate.evidence}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
