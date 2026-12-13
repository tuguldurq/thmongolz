import { Coins, Grid2X2, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { GameCard } from '@/components/game-card';
import { LauncherSidebar } from '@/components/launcher-sidebar';
import { fetchCatalog } from '@/lib/server-api';
import './home.css';

export const dynamic = 'force-dynamic';

function categorySlug(category: string) {
  return category
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export default async function HomePage() {
  const { items } = await fetchCatalog();
  const groupedGames = new Map<string, typeof items>();

  for (const game of items) {
    const category = game.category?.trim() || 'Featured';
    groupedGames.set(category, [...(groupedGames.get(category) ?? []), game]);
  }
  const categories = Array.from(groupedGames, ([name, games]) => ({ name, games }));

  return (
    <div className="home-page">
      <div className="launcher-glow glow-one" />
      <div className="launcher-glow glow-two" />
      <div className="home-shell">
        <LauncherSidebar categories={categories.map(({ name }) => name)} />

        <main className="home-content" id="all-games">
          <div className="home-toolbar">
            <div>
              <h1>All games</h1>
              <p>Total games: {items.length}</p>
            </div>
            <div className="launcher-account">
              <span className="launcher-coins">
                <Coins size={14} /> 6,213,912
              </span>
              <Link className="launcher-buy" href="/login">
                <ShoppingBag size={14} /> Buy coins
              </Link>
            </div>
          </div>

          {categories.map(({ name, games }, categoryIndex) => (
            <section className="game-section" id={`category-${categorySlug(name)}`} key={name}>
              <div className="game-section-head">
                <h2>{name}</h2>
                <Link href="/catalog">Show all</Link>
              </div>
              <div className="home-game-grid">
                {games.map((game, index) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    index={index + categoryIndex * games.length}
                  />
                ))}
              </div>
            </section>
          ))}

          {!categories.length && (
            <section className="empty-catalog panel">
              <Grid2X2 size={28} />
              <div>
                <h2>No games published yet</h2>
                <p>Approved multiplayer games will appear here automatically.</p>
              </div>
              <Link className="button secondary" href="/developers">
                Build a game
              </Link>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
