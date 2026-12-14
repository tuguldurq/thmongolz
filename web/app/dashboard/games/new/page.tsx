'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { api, body } from '@/lib/api';
import { Game, Studio } from '@/lib/types';

interface GameCategory {
  id: string;
  name: string;
  slug: string;
}

export default function NewGamePage() {
  const router = useRouter();
  const [studios, setStudios] = useState<Studio[]>([]);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [categories, setCategories] = useState<GameCategory[]>([]);

  useEffect(() => {
    void Promise.all([api<Studio[]>('studios'), api<GameCategory[]>('catalog/categories')])
      .then(([availableStudios, availableCategories]) => {
        setStudios(availableStudios);
        setCategories(availableCategories);
      })
      .catch(() => setError('Unable to load studios'));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const { studioId, tags, ...game } = values;
    try {
      const created = await api<Game>(`studios/${String(studioId)}/games`, {
        method: 'POST',
        body: body({
          ...game,
          tags: String(tags)
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
        }),
      });
      router.push(`/dashboard/games/${created.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to register game');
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
          <span className="eyebrow">New project</span>
          <h1>Register a game</h1>
          <p>The first version can be uploaded after the game record exists.</p>
        </div>
      </div>
      <form className="panel form game-form" onSubmit={submit}>
        {error && <div className="notice error">{error}</div>}
        <label>
          Owning studio
          <select name="studioId" required defaultValue="">
            <option value="" disabled>
              Select a studio
            </option>
            {studios.map((studio) => (
              <option key={studio.id} value={studio.id}>
                {studio.name}
              </option>
            ))}
          </select>
        </label>
        {!studios.length && <p className="muted">Create a studio first from the Studios page.</p>}
        <div className="field-grid">
          <label>
            Game title
            <input
              name="title"
              minLength={2}
              maxLength={120}
              required
              placeholder="Khanfall Arena"
            />
          </label>
          <label>
            URL slug
            <input
              name="slug"
              minLength={3}
              maxLength={48}
              pattern="[a-z0-9-]+"
              required
              placeholder="khanfall-arena"
            />
          </label>
        </div>
        <label>
          Description
          <textarea
            name="description"
            minLength={20}
            maxLength={2000}
            rows={5}
            required
            placeholder="What makes this world worth entering?"
          />
        </label>
        <div className="field-grid">
          <label>
            Server mode
            <select name="serverMode" defaultValue="PLATFORM_HOSTED">
              <option value="PLATFORM_HOSTED">Platform hosted</option>
              <option value="EXTERNAL">External server</option>
            </select>
          </label>
          <label>
            Category
            <select name="category" defaultValue="" required>
              <option value="" disabled>
                Select an approved category
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.name}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Tags
          <input name="tags" maxLength={320} placeholder="real-time, arena, competitive" />
        </label>
        <div>
          <button className="button" disabled={pending || !studios.length}>
            Create game
          </button>
        </div>
      </form>
    </>
  );
}
