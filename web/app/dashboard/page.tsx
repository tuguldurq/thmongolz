'use client';

import {
  ArrowRight,
  Boxes,
  Gamepad2,
  MessageSquareText,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Game, Studio } from '@/lib/types';

export default function DashboardPage() {
  const [studios, setStudios] = useState<Studio[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    void api<Studio[]>('studios')
      .then(async (items) => {
        setStudios(items);
        const lists = await Promise.all(
          items.map((studio) => api<Game[]>(`studios/${studio.id}/games`)),
        );
        setGames(lists.flat());
      })
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : 'Unable to load workspace'),
      );
  }, []);

  const published = games.filter((game) => game.status === 'PUBLISHED').length;
  return (
    <>
      <div className="dashboard-title">
        <div>
          <span className="eyebrow">Developer control plane</span>
          <h1>Workspace overview</h1>
          <p>Your studios, games, packages, and publishing state in one place.</p>
        </div>
        <Link className="button" href="/dashboard/games/new">
          <UploadCloud size={17} /> New game
        </Link>
      </div>
      {error && <div className="notice error">{error}</div>}
      <div className="stat-grid">
        <article className="panel stat-card">
          <span>Studios</span>
          <strong>{studios.length}</strong>
          <small>tenant workspaces</small>
        </article>
        <article className="panel stat-card">
          <span>Games</span>
          <strong>{games.length}</strong>
          <small>all environments</small>
        </article>
        <article className="panel stat-card">
          <span>Published</span>
          <strong>{published}</strong>
          <small>approved and live</small>
        </article>
        <article className="panel stat-card">
          <span>Drafts</span>
          <strong>{games.length - published}</strong>
          <small>ready for work</small>
        </article>
      </div>
      <div className="dashboard-section-title">
        <h2>Recent games</h2>
        <Link className="button secondary" href="/dashboard/games">
          View all <ArrowRight size={14} />
        </Link>
      </div>
      <div className="panel table-panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>Game</th>
              <th>Studio</th>
              <th>Status</th>
              <th>Mode</th>
            </tr>
          </thead>
          <tbody>
            {games.slice(0, 5).map((game) => (
              <tr key={game.id}>
                <td>
                  <Link href={`/dashboard/games/${game.id}`}>
                    <strong>{game.title}</strong>
                    <span>{game.slug}</span>
                  </Link>
                </td>
                <td>{studios.find((studio) => studio.id === game.studioId)?.name || 'Studio'}</td>
                <td>
                  <span className={`status ${game.status === 'PUBLISHED' ? 'live' : 'pending'}`}>
                    {game.status}
                  </span>
                </td>
                <td>{game.serverMode.replaceAll('_', ' ')}</td>
              </tr>
            ))}
            {!games.length && (
              <tr>
                <td colSpan={4} className="muted">
                  No games yet. Create your first studio, then register a game.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="dashboard-section-title">
        <h2>Quick actions</h2>
      </div>
      <div className="quick-grid">
        <Link className="panel quick-card" href="/dashboard/studios">
          <Boxes />
          <strong>Create a studio</strong>
          <span>Invite teammates and assign roles.</span>
        </Link>
        <Link className="panel quick-card" href="/dashboard/games/new">
          <Gamepad2 />
          <strong>Register a game</strong>
          <span>Set metadata and execution mode.</span>
        </Link>
        <Link className="panel quick-card" href="/dashboard/admin">
          <ShieldCheck />
          <strong>Review submissions</strong>
          <span>Approve or reject validated versions.</span>
        </Link>
        <Link className="panel quick-card" href="/dashboard/feedback">
          <MessageSquareText />
          <strong>Send beta feedback</strong>
          <span>Report bugs, performance, usability, or moderation issues.</span>
        </Link>
      </div>
    </>
  );
}
