'use client';

import {
  Blocks,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Grid2X2,
  Search,
  Swords,
  Trophy,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import './launcher-sidebar.css';

const categoryIcons = [Swords, Trophy, Gamepad2, Blocks];

export function LauncherSidebar({ categories = [] }: { categories?: string[] }) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem('launcher-sidebar-expanded');
    queueMicrotask(() => setExpanded(saved === 'true'));
  }, []);

  useEffect(() => {
    document.body.classList.toggle('launcher-sidebar-expanded', expanded);
    return () => document.body.classList.remove('launcher-sidebar-expanded');
  }, [expanded]);

  function toggleSidebar() {
    setExpanded((current) => {
      const next = !current;
      window.localStorage.setItem('launcher-sidebar-expanded', String(next));
      return next;
    });
  }

  return (
    <aside className={`category-sidebar ${expanded ? 'expanded' : 'collapsed'}`}>
      <Link className="launcher-logo" href="/" aria-label="The Mongolz home">
        <strong>M</strong>
        <span>The Mongolz</span>
      </Link>
      <button
        className="sidebar-toggle"
        type="button"
        aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
        aria-expanded={expanded}
        onClick={toggleSidebar}
      >
        {expanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
      </button>
      <nav className="category-nav" aria-label="Game categories">
        <Link className="category-link active" href="/" aria-label="All games">
          <Grid2X2 size={19} />
          <span className="category-label">All games</span>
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
              <span className="category-label">{name}</span>
            </Link>
          );
        })}
        <Link className="category-link" href="/catalog" aria-label="Search games">
          <Search size={19} />
          <span className="category-label">Search</span>
        </Link>
        <Link className="category-link" href="/beta" aria-label="Rewards">
          <Trophy size={19} />
          <span className="category-label">Rewards</span>
        </Link>
      </nav>
      <Link className="sidebar-avatar" href="/dashboard" aria-label="Open dashboard">
        <UserRound size={18} />
        <span>Dashboard</span>
      </Link>
    </aside>
  );
}
