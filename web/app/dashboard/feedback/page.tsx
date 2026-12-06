'use client';

import { Send } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { api, body } from '@/lib/api';

export default function FeedbackPage() {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setError('');
    setMessage('');
    const values = Object.fromEntries(new FormData(form));
    try {
      await api('beta/feedback', {
        method: 'POST',
        body: body({
          ...values,
          rating: values.rating ? Number(values.rating) : undefined,
        }),
      });
      setMessage('Feedback submitted with the current beta build tag.');
      form.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to submit feedback');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="dashboard-title">
        <div>
          <span className="eyebrow">Technical beta</span>
          <h1>Feedback</h1>
          <p>Reports are attached to the running beta build for triage and reproducibility.</p>
        </div>
      </div>
      <form className="panel form game-form" onSubmit={submit}>
        {error && <div className="notice error">{error}</div>}
        {message && <div className="notice success">{message}</div>}
        <div className="field-grid">
          <label>
            Category
            <select name="category">
              <option value="BUG">Bug</option>
              <option value="PERFORMANCE">Performance</option>
              <option value="USABILITY">Usability</option>
              <option value="DEVELOPER">Developer experience</option>
              <option value="MODERATION">Moderation</option>
            </select>
          </label>
          <label>
            Rating
            <select name="rating" defaultValue="">
              <option value="">No rating</option>
              <option>1</option>
              <option>2</option>
              <option>3</option>
              <option>4</option>
              <option>5</option>
            </select>
          </label>
        </div>
        <label>
          Summary
          <input name="summary" minLength={3} maxLength={200} required />
        </label>
        <label>
          Details
          <textarea
            name="details"
            rows={8}
            maxLength={4000}
            placeholder="Steps to reproduce, expected behavior, actual behavior, browser/build information"
          />
        </label>
        <button className="button" disabled={pending}>
          Submit feedback <Send size={16} />
        </button>
      </form>
    </>
  );
}
