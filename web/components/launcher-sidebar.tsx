import { Blocks, Gamepad2, Grid2X2, Search, Swords, Trophy, UserRound } from 'lucide-react';
import Link from 'next/link';
import './launcher-sidebar.css';

const categoryIcons = [Swords, Trophy, Gamepad2, Blocks];

export function LauncherSidebar({ categories = [] }: { categories?: string[] }) {
  return (
    <aside className="category-sidebar">
      <Link className="launcher-logo" href="/" aria-label="The Mongolz home">
        M
      </Link>
      <nav className="category-nav" aria-label="Game categories">
        <Link className="category-link active" href="/" aria-label="All games">
          <Grid2X2 size={19} />
          <span>All games</span>
        </Link>
        {categories.map((name, index) => {
          const Icon = categoryIcons[index % categoryIcons.length];
          const slug = name
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-');
          return (
            <Link
              className="category-link"
              href={`/#category-${slug}`}
              aria-label={name}
              key={name}
            >
              <Icon size={19} />
              <span>{name}</span>
            </Link>
          );
        })}
        <Link className="category-link" href="/catalog" aria-label="Search games">
          <Search size={19} />
          <span>Search</span>
        </Link>
        <Link className="category-link" href="/beta" aria-label="Rewards">
          <Trophy size={19} />
          <span>Rewards</span>
        </Link>
      </nav>
      <Link className="sidebar-avatar" href="/dashboard" aria-label="Open dashboard">
        <UserRound size={18} />
      </Link>
    </aside>
  );
}
