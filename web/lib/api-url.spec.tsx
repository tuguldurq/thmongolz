import { describe, expect, it } from 'vitest';
import { normalizeApiUrl } from './api-url';

describe('normalizeApiUrl', () => {
  it('preserves the canonical versioned API URL', () => {
    expect(normalizeApiUrl('http://localhost:3000/api/v1/')).toBe(
      'http://localhost:3000/api/v1',
    );
  });

  it('adds the supported API version to an unversioned base URL', () => {
    expect(normalizeApiUrl('http://localhost:3000/api')).toBe(
      'http://localhost:3000/api/v1',
    );
  });
});
