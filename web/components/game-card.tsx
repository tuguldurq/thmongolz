import { ArrowUpRight, Monitor, Users } from 'lucide-react';
import Link from 'next/link';
import { Game } from '@/lib/types';
import './game-card.css';

const accents = ['lime', 'violet', 'orange', 'blue'];

export function GameCard({ game, index = 0 }: { game: Game; index?: number }) {
  const accent = accents[index % accents.length];
  return (
    <Link className="game-card panel" href={`/games/${game.id}`}>
      <div className={`game-art ${accent}`} aria-hidden="true">
        <span className="art-grid" />
        <span className="game-monogram">{game.title.slice(0, 1).toUpperCase()}</span>
        <span className="status live">Playable</span>
      </div>
      <div className="game-body">
        <div className="game-title-row">
          <div>
            <span className="eyebrow">{game.category || 'Featured game'}</span>
            <h3>{game.title}</h3>
          </div>
          <ArrowUpRight size={20} />
        </div>
        <p>{game.description}</p>
        <div className="game-meta">
          <span>
            <Monitor size={14} /> {game.publishedVersion?.platforms.join(', ') || 'Cross-platform'}
          </span>
          <span>
            <Users size={14} /> Multiplayer
          </span>
        </div>
      </div>
    </Link>
  );
}
