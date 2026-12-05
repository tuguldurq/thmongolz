'use client';

import {
  Boxes,
  ChartNoAxesCombined,
  CloudCog,
  Gamepad2,
  LogOut,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Account } from '@/lib/types';
import './dashboard-shell.css';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    void fetch('/api/session')
      .then(async (response) => {
        const session = (await response.json()) as {
          authenticated: boolean;
          account?: Account;
        };
        if (!session.authenticated || !session.account) {
          router.replace('/login');
          return;
        }
        setAccount(session.account);
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="sidebar-label">WORKSPACE</div>
        <nav aria-label="Dashboard navigation">
          <Link className={pathname === '/dashboard' ? 'active' : ''} href="/dashboard">
            <ChartNoAxesCombined /> Overview
          </Link>
          <Link className={pathname.includes('/studios') ? 'active' : ''} href="/dashboard/studios">
            <Boxes /> Studios
          </Link>
          <Link className={pathname.includes('/games') ? 'active' : ''} href="/dashboard/games">
            <Gamepad2 /> Games
          </Link>
          <Link className={pathname.includes('/admin') ? 'active' : ''} href="/dashboard/admin">
            <ShieldCheck /> Administration
          </Link>
          <Link className={pathname.includes('/hosting') ? 'active' : ''} href="/dashboard/hosting">
            <CloudCog /> Hosting
          </Link>
        </nav>
        <div className="sidebar-account">
          <div className="avatar">{account?.displayName.slice(0, 1).toUpperCase() || '…'}</div>
          <div>
            <strong>{account?.displayName || 'Loading'}</strong>
            <span>{account?.email || 'Connecting…'}</span>
          </div>
          <Link href="/dashboard/profile" aria-label="Profile">
            <UserRound size={17} />
          </Link>
          <button onClick={logout} aria-label="Sign out">
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <div className="dashboard-main">{children}</div>
    </div>
  );
}
