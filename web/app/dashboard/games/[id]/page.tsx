'use client';

import { ArrowLeft, Check, UploadCloud } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Game, GameVersion, Studio } from '@/lib/types';
import './game-manage.css';

export default function ManageGamePage() {
  const { id } = useParams<{ id: string }>();
  const [game, setGame] = useState<Game | null>(null);
  const [studio, setStudio] = useState<Studio | null>(null);
  const [versions, setVersions] = useState<GameVersion[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    const studios = await api<Studio[]>('studios');
    for (const candidate of studios) {
      const games = await api<Game[]>(`studios/${candidate.id}/games`);
      const match = games.find((item) => item.id === id);
      if (match) {
        setGame(match);
        setStudio(candidate);
        setVersions(await api<GameVersion[]>(`studios/${candidate.id}/games/${id}/versions`));
        return;
      }
    }
    setError('Game was not found in any authorized studio');
  }, [id]);
  useEffect(() => {
    void Promise.resolve()
      .then(load)
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : 'Unable to load game'),
      );
  }, [load]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!studio) return;
    setPending(true);
    setError('');
    try {
      const form = new FormData(event.currentTarget);
      await api<GameVersion>(`studios/${studio.id}/games/${id}/versions`, {
        method: 'POST',
        body: form,
      });
      setUploadOpen(false);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to upload package');
    } finally {
      setPending(false);
    }
  }

  async function transition(version: GameVersion, action: 'submit' | 'publish') {
    if (!studio) return;
    setPending(true);
    setError('');
    try {
      await api<GameVersion>(`studios/${studio.id}/games/${id}/versions/${version.id}/${action}`, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
      });
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Transition failed');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Link className="back-link" href="/dashboard/games">
        <ArrowLeft size={15} /> All games
      </Link>
      <div className="dashboard-title">
        <div>
          <span className="eyebrow">{studio?.name || 'Game'}</span>
          <h1>{game?.title || 'Loading game…'}</h1>
          <p>{game?.description}</p>
        </div>
        <button className="button" onClick={() => setUploadOpen(true)}>
          <UploadCloud size={17} /> Upload version
        </button>
      </div>
      {error && !uploadOpen && <div className="notice error">{error}</div>}
      <div className="version-timeline">
        {versions.map((version) => (
          <article className="panel version-row" key={version.id}>
            <div className="version-state">
              <Check size={18} />
              <span>v{version.version}</span>
            </div>
            <div>
              <strong>{version.changelog || 'No changelog'}</strong>
              <span>{new Date(version.createdAt).toLocaleString()}</span>
            </div>
            <div>
              <span className={`status ${version.scanStatus === 'CLEAN' ? 'live' : 'pending'}`}>
                {version.scanStatus} scan
              </span>
              <span
                className={`status ${version.approvalStatus === 'APPROVED' ? 'live' : 'pending'}`}
              >
                {version.approvalStatus}
              </span>
            </div>
            <div className="version-actions">
              {version.status === 'DRAFT' && version.scanStatus === 'CLEAN' && (
                <button
                  className="button secondary"
                  disabled={pending}
                  onClick={() => transition(version, 'submit')}
                >
                  Submit for review
                </button>
              )}
              {version.approvalStatus === 'APPROVED' && version.status !== 'PUBLISHED' && (
                <button
                  className="button"
                  disabled={pending}
                  onClick={() => transition(version, 'publish')}
                >
                  Publish
                </button>
              )}
            </div>
          </article>
        ))}
        {!versions.length && (
          <div className="panel empty-launch">
            <UploadCloud />
            <div>
              <h3>No versions yet</h3>
              <p>Upload a scanned ZIP package and its JSON manifest.</p>
            </div>
          </div>
        )}
      </div>
      {uploadOpen && (
        <div className="dialog-backdrop" onMouseDown={() => setUploadOpen(false)}>
          <div
            className="panel dialog large-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2 id="upload-title">Upload game version</h2>
            <p className="muted">The game ID in the manifest must match this game.</p>
            <form className="form" onSubmit={upload}>
              {error && <div className="notice error">{error}</div>}
              <div className="upload-drop">
                <UploadCloud size={26} />
                <p>Choose one ZIP package (maximum 100 MB)</p>
                <input name="package" type="file" accept=".zip,application/zip" required />
              </div>
              <label>
                Package manifest JSON
                <textarea
                  name="manifest"
                  rows={10}
                  required
                  defaultValue={JSON.stringify(
                    {
                      schemaVersion: 1,
                      gameId: id,
                      version: '1.0.0',
                      kind: 'browser',
                      engine: { name: 'Unity', version: '6000.0' },
                      platforms: ['web'],
                      entrypoint: 'index.html',
                      artifacts: [
                        {
                          path: 'index.html',
                          sha256: '0'.repeat(64),
                          sizeBytes: 1,
                          mediaType: 'text/html',
                        },
                      ],
                      multiplayer: {
                        mode: 'real-time',
                        serverAuthority: true,
                        minPlayers: 2,
                        maxPlayers: 16,
                        protocol: 'websocket',
                      },
                      resources: {
                        cpuMilli: 500,
                        memoryMiB: 512,
                        storageMiB: 1024,
                        maxProcesses: 64,
                      },
                    },
                    null,
                    2,
                  )}
                />
              </label>
              <label>
                Changelog
                <textarea
                  name="changelog"
                  rows={2}
                  maxLength={4000}
                  placeholder="What changed in this version?"
                />
              </label>
              <div className="dialog-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setUploadOpen(false)}
                >
                  Cancel
                </button>
                <button className="button" disabled={pending}>
                  Upload and scan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
