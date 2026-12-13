import { Search } from 'lucide-react';
import { GameCard } from '@/components/game-card';
import { LauncherSidebar } from '@/components/launcher-sidebar';
import { fetchCatalog } from '@/lib/server-api';
import './catalog.css';

export const dynamic = 'force-dynamic';

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = '' } = await searchParams;
  const { items } = await fetchCatalog(q);
  return (
    <div className="launcher-page catalog-shell">
      <LauncherSidebar />
      <section className="catalog-page section">
        <div className="catalog-surface">
          <span className="eyebrow">Approved worlds</span>
          <div className="catalog-heading">
            <h1>
              Find your next
              <br />
              <span>obsession.</span>
            </h1>
            <form className="search-box" role="search">
              <Search size={19} />
              <input
                aria-label="Search games"
                defaultValue={q}
                name="q"
                placeholder="Search titles, descriptions, or tags"
              />
            </form>
          </div>
          <p className="muted results-count">
            {items.length} world{items.length === 1 ? '' : 's'} available
          </p>
          <div className="catalog-grid">
            {items.map((game, index) => (
              <GameCard key={game.id} game={game} index={index} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
