'use client';

import { CloudCog, DollarSign, Gauge, Server } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { api, body } from '@/lib/api';
import { Game, Studio } from '@/lib/types';

interface Subscription {
  planId: string;
  spendingLimitCents: number;
  alertThresholdPercent: number;
  maxPlatformServers: number;
}
interface Usage {
  estimatedCents: number;
  cpuMillicoreSeconds: number;
}
interface ServerView {
  id: string;
  regionId: string;
  lifecycleStatus: string;
  healthy: boolean;
  activePlayers: number;
  maxPlayers: number;
  lastHealthAt: string | null;
}

export default function HostingPage() {
  const [studios, setStudios] = useState<Studio[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [studioId, setStudioId] = useState('');
  const [gameId, setGameId] = useState('');
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [servers, setServers] = useState<ServerView[]>([]);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    void api<Studio[]>('studios')
      .then(async (items) => {
        setStudios(items);
        if (items[0]) setStudioId(items[0].id);
        setGames(
          (
            await Promise.all(items.map((studio) => api<Game[]>(`studios/${studio.id}/games`)))
          ).flat(),
        );
      })
      .catch(() => setNotice('Unable to load hosting workspace'));
  }, []);

  useEffect(() => {
    if (!studioId) return;
    void Promise.all([
      api<Subscription>(`studios/${studioId}/hosting/subscription`),
      api<Usage>(`studios/${studioId}/hosting/usage`),
    ])
      .then(([sub, summary]) => {
        setSubscription(sub);
        setUsage(summary);
      })
      .catch(() => setNotice('Unable to load hosting plan'));
  }, [studioId]);

  useEffect(() => {
    if (!gameId) return;
    void api<ServerView[]>(`games/${gameId}/servers`)
      .then(setServers)
      .catch(() => setServers([]));
  }, [gameId]);

  async function savePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      setSubscription(
        await api<Subscription>(`studios/${studioId}/hosting/subscription`, {
          method: 'PUT',
          body: body(values),
        }),
      );
      setNotice('Hosting plan updated');
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Unable to update plan');
    }
  }

  async function savePolicy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await api(`games/${gameId}/hosting/policy`, {
        method: 'PUT',
        body: body({
          minInstances: Number(values.minInstances),
          maxInstances: Number(values.maxInstances),
          targetPlayersPerInstance: Number(values.targetPlayersPerInstance),
          scaleUpThresholdPercent: Number(values.scaleUpThresholdPercent),
          scaleDownIdleSeconds: Number(values.scaleDownIdleSeconds),
          enabledRegions: String(values.enabledRegions)
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean),
          egressAllowlist: String(values.egressAllowlist)
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean),
        }),
      });
      setNotice('Autoscaling policy updated');
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Unable to update policy');
    }
  }

  async function drain(serverId: string) {
    try {
      await api(`games/${gameId}/servers/${serverId}`, {
        method: 'DELETE',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
      });
      setServers((items) =>
        items.map((item) =>
          item.id === serverId ? { ...item, healthy: false, lifecycleStatus: 'DRAINING' } : item,
        ),
      );
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Unable to drain server');
    }
  }

  return (
    <>
      <div className="dashboard-title">
        <div>
          <span className="eyebrow">Infrastructure control</span>
          <h1>Hosting</h1>
          <p>Plan limits, autoscaling, regions, runtime constraints, usage, and server drain.</p>
        </div>
      </div>
      {notice && <div className="notice error">{notice}</div>}
      <div className="hosting-selectors">
        <label>
          Studio
          <select value={studioId} onChange={(event) => setStudioId(event.target.value)}>
            {studios.map((studio) => (
              <option key={studio.id} value={studio.id}>
                {studio.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Game
          <select value={gameId} onChange={(event) => setGameId(event.target.value)}>
            <option value="">Select a game</option>
            {games
              .filter((game) => game.studioId === studioId)
              .map((game) => (
                <option key={game.id} value={game.id}>
                  {game.title}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="hosting-overview">
        <article className="panel stat-card">
          <DollarSign />
          <span>Estimated month usage</span>
          <strong>${((usage?.estimatedCents ?? 0) / 100).toFixed(2)}</strong>
          <small>limit ${(subscription?.spendingLimitCents ?? 0) / 100}</small>
        </article>
        <article className="panel stat-card">
          <Server />
          <span>Server capacity</span>
          <strong>{subscription?.maxPlatformServers ?? 1}</strong>
          <small>plan instances</small>
        </article>
        <article className="panel stat-card">
          <Gauge />
          <span>CPU millicore-seconds</span>
          <strong>{usage?.cpuMillicoreSeconds ?? 0}</strong>
          <small>traceable measurements</small>
        </article>
      </div>
      <div className="hosting-grid">
        <form className="panel form hosting-card" onSubmit={savePlan}>
          <CloudCog />
          <h2>Hosting plan</h2>
          <label>
            Plan
            <select
              key={subscription?.planId}
              name="planId"
              defaultValue={subscription?.planId ?? 'free-monthly'}
            >
              <option value="free-monthly">Free monthly</option>
              <option value="developer-monthly">Developer monthly</option>
              <option value="developer-annual">Developer annual</option>
            </select>
          </label>
          <div className="field-grid">
            <label>
              Spending limit cents
              <input
                name="spendingLimitCents"
                type="number"
                min={0}
                defaultValue={subscription?.spendingLimitCents ?? 0}
              />
            </label>
            <label>
              Alert threshold %
              <input
                name="alertThresholdPercent"
                type="number"
                min={1}
                max={100}
                defaultValue={subscription?.alertThresholdPercent ?? 80}
              />
            </label>
          </div>
          <button className="button" disabled={!studioId}>
            Save plan
          </button>
        </form>
        <form className="panel form hosting-card" onSubmit={savePolicy}>
          <Server />
          <h2>Autoscaling policy</h2>
          <div className="field-grid">
            <label>
              Minimum instances
              <input
                name="minInstances"
                type="number"
                min={0}
                max={100}
                defaultValue={0}
                required
              />
            </label>
            <label>
              Maximum instances
              <input
                name="maxInstances"
                type="number"
                min={1}
                max={100}
                defaultValue={2}
                required
              />
            </label>
          </div>
          <div className="field-grid">
            <label>
              Players per instance
              <input
                name="targetPlayersPerInstance"
                type="number"
                min={1}
                max={500}
                defaultValue={32}
                required
              />
            </label>
            <label>
              Scale-up %
              <input
                name="scaleUpThresholdPercent"
                type="number"
                min={1}
                max={100}
                defaultValue={75}
              />
            </label>
          </div>
          <div className="field-grid">
            <label>
              Idle scale-down seconds
              <input
                name="scaleDownIdleSeconds"
                type="number"
                min={60}
                max={86400}
                defaultValue={600}
              />
            </label>
            <label>
              Enabled regions
              <input name="enabledRegions" defaultValue="sea-sin-1" required />
            </label>
          </div>
          <label>
            Egress allowlist URLs
            <input name="egressAllowlist" placeholder="https://telemetry.example.com" />
          </label>
          <button className="button" disabled={!gameId}>
            Save game policy
          </button>
        </form>
      </div>
      <div className="dashboard-section-title">
        <h2>Server fleet</h2>
      </div>
      <div className="panel table-panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>Region</th>
              <th>Health</th>
              <th>Players</th>
              <th>Lifecycle</th>
              <th>Last heartbeat</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {servers.map((server) => (
              <tr key={server.id}>
                <td>{server.regionId}</td>
                <td>
                  <span className={`status ${server.healthy ? 'live' : 'pending'}`}>
                    {server.healthy ? 'healthy' : 'unavailable'}
                  </span>
                </td>
                <td>
                  {server.activePlayers}/{server.maxPlayers}
                </td>
                <td>{server.lifecycleStatus}</td>
                <td>
                  {server.lastHealthAt
                    ? new Date(server.lastHealthAt).toLocaleString()
                    : 'No heartbeat'}
                </td>
                <td>
                  {server.lifecycleStatus !== 'DRAINING' &&
                    server.lifecycleStatus !== 'STOPPED' && (
                      <button className="button secondary" onClick={() => drain(server.id)}>
                        Drain
                      </button>
                    )}
                </td>
              </tr>
            ))}
            {!servers.length && (
              <tr>
                <td className="muted" colSpan={6}>
                  Select a published game to inspect its server fleet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
