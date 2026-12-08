const DEFAULT_API_URL = 'http://api:3000/api/v1';

export function normalizeApiUrl(value: string | undefined = process.env.API_URL): string {
  const baseUrl = (value ?? DEFAULT_API_URL).trim().replace(/\/+$/, '');
  return baseUrl.endsWith('/api') ? `${baseUrl}/v1` : baseUrl;
}
