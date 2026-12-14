import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const gameId = process.argv[2] ?? process.env.GAME_ID;
if (!gameId || !uuidPattern.test(gameId)) {
  throw new Error('Pass the platform game UUID: npm run package -- <game-uuid>');
}

execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: new URL('../', import.meta.url) });
const root = new URL('../', import.meta.url);
const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const dist = new URL('../dist/', import.meta.url);
const files = [];

async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory.pathname, entry.name);
    if (entry.isDirectory()) await collect(pathToFileURL(`${path}/`));
    else files.push(path);
  }
}

await collect(dist);
files.sort();
const artifacts = await Promise.all(
  files.map(async (path) => {
    const content = await readFile(path);
    const info = await stat(path);
    return {
      path: relative(dist.pathname, path),
      sha256: createHash('sha256').update(content).digest('hex'),
      sizeBytes: info.size,
      mediaType: path.endsWith('.html')
        ? 'text/html'
        : path.endsWith('.css')
          ? 'text/css'
          : 'text/javascript',
    };
  }),
);

const manifest = {
  schemaVersion: 1,
  gameId,
  version: packageJson.version,
  kind: 'browser',
  engine: { name: 'Vanilla JavaScript', version: 'ES2022' },
  platforms: ['web'],
  entrypoint: 'index.html',
  artifacts,
  multiplayer: {
    mode: 'none',
    serverAuthority: false,
    minPlayers: 1,
    maxPlayers: 1,
    protocol: 'none',
  },
  resources: {
    cpuMilli: 100,
    memoryMiB: 128,
    storageMiB: 64,
    maxProcesses: 16,
  },
};

const output = new URL('../upload/', import.meta.url);
await mkdir(output, { recursive: true });
const zipPath = join(output.pathname, `tetris-${packageJson.version}.zip`);
execFileSync('zip', ['-qr', zipPath, '.'], { cwd: dist });
await writeFile(new URL('../upload/manifest.json', import.meta.url), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Upload package: ${zipPath}`);
console.log(`Manifest: ${new URL('../upload/manifest.json', import.meta.url).pathname}`);
