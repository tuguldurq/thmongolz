'use client';

import { useState } from 'react';
import { Gamepad2, LoaderCircle } from 'lucide-react';
import Link from 'next/link';
import { api, body } from '@/lib/api';

export function GameLaunchButton({ gameId }: { gameId: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  async function launch() {
    setPending(true);
    setError('');
    try {
      const session = await fetch('/api/session').then(
        async (response) =>
          (await response.json()) as {
            authenticated: boolean;
          },
      );
      if (!session.authenticated) {
        setSignedIn(false);
        return;
      }
      setSignedIn(true);
      const result = await api<{ launchUrl: string | null }>(`games/${gameId}/runtime/launch`, {
        method: 'POST',
        body: body({ platform: 'web' }),
      });
      if (!result.launchUrl) throw new Error('This published version cannot launch in a browser');
      window.open(result.launchUrl, '_blank', 'noopener,noreferrer');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to launch game');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="game-launch-control">
      <button className="button" type="button" disabled={pending} onClick={launch}>
        {pending ? <LoaderCircle className="spin" size={16} /> : <Gamepad2 size={16} />}
        {pending ? 'Starting…' : 'Play now'}
      </button>
      {signedIn === false && (
        <p className="launch-message">
          <Link href="/login">Sign in</Link> to launch this game.
        </p>
      )}
      {error && <p className="launch-message error">{error}</p>}
    </div>
  );
}
