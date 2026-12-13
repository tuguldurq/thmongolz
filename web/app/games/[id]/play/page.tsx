import { ArrowLeft, Gamepad2 } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TetrisGame } from '@/components/tetris-game';
import { LauncherSidebar } from '@/components/launcher-sidebar';
import { publicApiUrl } from '@/lib/server-api';
import { Game } from '@/lib/types';
import './play.css';

export default async function PlayGamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const response = await fetch(`${publicApiUrl}/catalog/games/${encodeURIComponent(id)}`, {
    next: { revalidate: 30 },
  });
  if (!response.ok) notFound();
  const game = (await response.json()) as Game;

  if (game.slug !== 'tetris' || !game.publishedVersion?.id) notFound();

  return (
    <div className="launcher-page play-shell">
      <LauncherSidebar />
      <section className="play-page">
        <div className="container">
          <div className="play-heading">
            <div>
              <Link className="back-link" href={`/games/${game.id}`}>
                <ArrowLeft size={15} /> Game details
              </Link>
              <span className="eyebrow">
                <Gamepad2 size={14} /> {game.category || 'Browser game'}
              </span>
              <h1>{game.title}</h1>
            </div>
            <p>Choose solo, ranked, a random 1v1 opponent, or invite a friend to a private room.</p>
          </div>
          <TetrisGame gameId={game.id} gameVersionId={game.publishedVersion.id} />
        </div>
      </section>
    </div>
  );
}
