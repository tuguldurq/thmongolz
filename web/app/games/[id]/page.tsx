import { Gamepad2, Monitor, Server, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BackButton } from '@/components/back-button';
import { LauncherSidebar } from '@/components/launcher-sidebar';
import { publicApiUrl } from '@/lib/server-api';
import { Game } from '@/lib/types';
import './game.css';

type LeaderboardResult = {
  items: Array<{
    rank: number;
    accountId: string;
    displayName: string;
    username: string;
    score: number;
    points: number;
    lines: number;
    level: number;
  }>;
};

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [gameResponse, leaderboardResponse] = await Promise.all([
    fetch(`${publicApiUrl}/catalog/games/${encodeURIComponent(id)}`, {
      next: { revalidate: 30 },
    }),
    fetch(`${publicApiUrl}/games/${encodeURIComponent(id)}/leaderboard`, {
      next: { revalidate: 30 },
    }),
  ]);
  if (!gameResponse.ok) notFound();
  const game = (await gameResponse.json()) as Game;
  const leaderboard = leaderboardResponse.ok
    ? ((await leaderboardResponse.json()) as LeaderboardResult)
    : { items: [] };
  return (
    <div className="launcher-page detail-shell">
      <LauncherSidebar />
      <section className="game-detail">
        <div className="detail-art">
          <div className="container detail-art-inner">
            <span className="detail-letter">{game.title[0]}</span>
            <span className="status live">Published</span>
          </div>
        </div>
        <div className="container detail-grid">
          <div>
            <BackButton />
            <span className="eyebrow">{game.category || 'Independent game'}</span>
            <h1>{game.title}</h1>
            <p className="detail-description">{game.description}</p>
            <div className="tag-row">
              {game.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            <section className="detail-leaderboard panel" aria-labelledby="leaderboard-title">
              <div className="leaderboard-heading">
                <div>
                  <span className="eyebrow">All-time rankings</span>
                  <h2 id="leaderboard-title">Leaderboard</h2>
                </div>
                <span>{leaderboard.items.length ? 'Top 50 players' : 'Be the first'}</span>
              </div>
              {leaderboard.items.length ? (
                <ol className="leaderboard-list">
                  {leaderboard.items.slice(0, 10).map((entry) => (
                    <li key={entry.accountId}>
                      <span className="leaderboard-rank">#{entry.rank}</span>
                      <div>
                        <strong>{entry.displayName}</strong>
                        <span>@{entry.username}</span>
                      </div>
                      <span className="leaderboard-score">{entry.score.toLocaleString()}</span>
                      <span>{entry.points.toLocaleString()} pts</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="leaderboard-empty">
                  Ranked scores will appear here after the first completed run.
                </p>
              )}
            </section>
          </div>
          <aside className="launch-panel panel">
            <div>
              <Gamepad2 />
              <h2>Enter the world</h2>
              <p className="muted">
                {game.slug === 'tetris'
                  ? 'Play instantly in your browser. No download or account required.'
                  : 'Secure launch and multiplayer sessions arrive with the Phase 4 player runtime.'}
              </p>
            </div>
            {game.slug === 'tetris' ? (
              <Link
                className="button"
                href={`/games/${game.id}/play`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Play now
              </Link>
            ) : (
              <button className="button" disabled>
                Launching soon
              </button>
            )}
            <div className="launch-facts">
              <span>
                <Monitor size={16} /> {game.publishedVersion?.platforms.join(', ') || 'Web'}
              </span>
              <span>
                <Server size={16} /> {game.serverMode.replaceAll('_', ' ').toLowerCase()}
              </span>
              <span>
                <ShieldCheck size={16} /> Version {game.publishedVersion?.version}
              </span>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
