import { cp, mkdir, rm } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await Promise.all([
  cp(new URL('../index.html', import.meta.url), new URL('../dist/index.html', import.meta.url)),
  cp(new URL('../styles.css', import.meta.url), new URL('../dist/styles.css', import.meta.url)),
  cp(new URL('../game.js', import.meta.url), new URL('../dist/game.js', import.meta.url)),
  cp(new URL('../src/', import.meta.url), new URL('../dist/src/', import.meta.url), {
    recursive: true,
  }),
]);
console.log(`Built independent Tetris package at ${dist.pathname.replace(root.pathname, '')}`);
