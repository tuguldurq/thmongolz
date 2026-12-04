import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { validateEnvironment } from '../src/config/env';
import { parsePackageManifest } from '../src/publishing/package-manifest';
import { PackageScannerService } from '../src/publishing/package-scanner.service';

const validManifest = {
  schemaVersion: 1,
  gameId: 'a7de0d5a-06d3-4a1d-b2e0-18e18ccaf5e2',
  version: '1.2.3',
  kind: 'browser',
  engine: { name: 'Unity', version: '6000.0' },
  platforms: ['web'],
  entrypoint: 'index.html',
  artifacts: [
    {
      path: 'index.html',
      sha256: 'a'.repeat(64),
      sizeBytes: 1024,
      mediaType: 'text/html',
    },
  ],
  multiplayer: {
    mode: 'turn-based',
    serverAuthority: true,
    minPlayers: 2,
    maxPlayers: 4,
    protocol: 'websocket',
  },
  resources: {
    cpuMilli: 250,
    memoryMiB: 512,
    storageMiB: 1024,
    maxProcesses: 64,
  },
};

describe('package manifest', () => {
  it('accepts the production package contract', () => {
    expect(parsePackageManifest(JSON.stringify(validManifest))).toEqual(validManifest);
  });

  it('rejects path traversal and unknown fields', () => {
    expect(() =>
      parsePackageManifest(
        JSON.stringify({
          ...validManifest,
          entrypoint: '../secrets',
          undocumented: true,
        }),
      ),
    ).toThrow();
  });
});

describe('PackageScannerService', () => {
  const environment = validateEnvironment({
    DATABASE_URL: 'postgresql://user:secret@localhost:5432/app',
    REDIS_URL: 'redis://localhost:6379',
  });

  it('marks valid ZIP content as clean in local development preflight', async () => {
    const service = new PackageScannerService(new ConfigService(environment));

    await expect(
      service.scan(Buffer.from(`PK\x03\x04${'a'.repeat(32)}`, 'binary'), 'a'.repeat(64)),
    ).resolves.toMatchObject({ status: 'CLEAN' });
  });

  it('rejects invalid archives and traversal markers', async () => {
    const service = new PackageScannerService(new ConfigService(environment));

    await expect(service.scan(Buffer.from('not a package'), 'a'.repeat(64))).resolves.toMatchObject(
      { status: 'SUSPICIOUS' },
    );
    await expect(
      service.scan(Buffer.from('PK\x03\x04../etc/passwd'), 'a'.repeat(64)),
    ).resolves.toMatchObject({ status: 'SUSPICIOUS' });
  });
});
