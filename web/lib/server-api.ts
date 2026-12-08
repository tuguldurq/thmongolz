import { normalizeApiUrl } from './api-url';
import { Game } from './types';

export const publicApiUrl = normalizeApiUrl();

export async function fetchCatalog(search = ''): Promise<{ items: Game[] }> {
  const response = await fetch(
    `${publicApiUrl}/catalog/games${search ? `?q=${encodeURIComponent(search)}` : ''}`,
    { next: { revalidate: 30 } },
  );
  if (!response.ok) {
    return { items: [] };
  }
  return (await response.json()) as { items: Game[] };
}
