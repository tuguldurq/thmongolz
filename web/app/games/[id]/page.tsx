import { Gamepad2, Monitor, Server, ShieldCheck } from 'lucide-react';
import { notFound } from 'next/navigation';
import { BackButton } from '@/components/back-button';
import { LauncherSidebar } from '@/components/launcher-sidebar';
import { GameLaunchButton } from '@/components/game-launch-button';
import { publicApiUrl } from '@/lib/server-api';
import { Game } from '@/lib/types';
import './game.css';

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const response = await fetch(`${publicApiUrl}/catalog/games/${encodeURIComponent(id)}`, {
    next: { revalidate: 30 },
  });
  if (!response.ok) notFound();
  const game = (await response.json()) as Game;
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
          </div>
          <aside className="launch-panel panel">
            <div>
              <Gamepad2 />
              <h2>Enter the world</h2>
              <p className="muted">
                Secure launch and multiplayer sessions arrive with the Phase 4 player runtime.
              </p>
            </div>
            {game.publishedVersion?.platforms.includes('web') ? (
              <GameLaunchButton gameId={game.id} />
            ) : (
              <button className="button" disabled>
                Browser launch unavailable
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
