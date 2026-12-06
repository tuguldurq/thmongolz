'use client';

import { Gamepad2, Menu, UserRound, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Logo } from './logo';
import './header.css';

export function Header() {
  const [open, setOpen] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    void fetch('/api/session')
      .then(async (response) => {
        const session = (await response.json()) as { authenticated: boolean };
        setAuthenticated(session.authenticated);
      })
      .catch(() => setAuthenticated(false));
  }, []);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />
        <button
          className="menu-button"
          aria-label="Toggle navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav className={open ? 'nav open' : 'nav'} aria-label="Main navigation">
          <Link href="/#discover" onClick={() => setOpen(false)}>
            Discover
          </Link>
          <Link href="/developers" onClick={() => setOpen(false)}>
            Developers
          </Link>
          <Link href="/beta" onClick={() => setOpen(false)}>
            Beta
          </Link>
          <Link href="/#network" onClick={() => setOpen(false)}>
            Network
          </Link>
          {authenticated ? (
            <Link className="button secondary" href="/dashboard">
              <UserRound size={16} /> Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login">Sign in</Link>
              <Link className="button" href="/register">
                <Gamepad2 size={16} /> Join the network
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
