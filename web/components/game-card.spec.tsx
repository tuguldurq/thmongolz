import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Game } from '@/lib/types';
import { GameCard } from './game-card';

const game: Game = {
  id: '4dbdcf9a-fcad-4b62-90e7-fc5f5d5ed4e1',
  slug: 'steppe-tactics',
  title: 'Steppe Tactics',
  description: 'A browser strategy game built around cooperative multiplayer decisions.',
  status: 'PUBLISHED',
  serverMode: 'PLATFORM_HOSTED',
  category: 'strategy',
  tags: ['browser', 'multiplayer'],
  publishedVersionId: 'version-id',
  publishedVersion: { version: '1.0.0', platforms: ['web'] },
  createdAt: '2026-12-05T00:00:00.000Z',
  updatedAt: '2026-12-05T00:00:00.000Z',
};

describe('GameCard', () => {
  it('links approved catalog metadata to the game detail', () => {
    render(<GameCard game={game} index={0} />);

    expect(screen.getByRole('heading', { name: 'Steppe Tactics' })).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', `/games/${game.id}`);
    expect(screen.getByText('web')).toBeInTheDocument();
    expect(screen.getByText('Multiplayer')).toBeInTheDocument();
  });
});
