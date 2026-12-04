'use client';

import { ArrowRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Game, Studio } from '@/lib/types';

export default function GamesPage() {
  const [games, setGames] = useState<Game[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    void api<Studio[]>('studios')
      .then(async (studios) => {
        const lists = await Promise.all(
          studios.map((studio) => api<Game[]>(`studios/${studio.id}/games`)),
        );
        setGames(lists.flat());
      })
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : 'Unable to load games'),
      );
  }, []);

  return (
    <>
      <div className="dashboard-title">
        <div>
          <span className="eyebrow">Publishing inventory</span>
          <h1>Games</h1>
          <p>Register titles, inspect versions, and control publication.</p>
        </div>
        <Link className="button" href="/dashboard/games/new">
          <Plus size={17} /> New game
        </Link>
      </div>
      {error && <div className="notice error">{error}</div>}
      <div className="panel table-panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Execution</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {games.map((game) => (
              <tr key={game.id}>
                <td>
                  <strong>{game.title}</strong>
                  <span>{game.slug}</span>
                </td>
                <td>{game.category || 'Uncategorized'}</td>
                <td>{game.serverMode.replaceAll('_', ' ')}</td>
                <td>
                  <span className={`status ${game.status === 'PUBLISHED' ? 'live' : 'pending'}`}>
                    {game.status}
                  </span>
                </td>
                <td>
                  <Link href={`/dashboard/games/${game.id}`} aria-label={`Open ${game.title}`}>
                    <ArrowRight size={17} />
                  </Link>
                </td>
              </tr>
            ))}
            {!games.length && (
              <tr>
                <td colSpan={5} className="muted">
                  No games have been registered.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
