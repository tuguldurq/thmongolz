import assert from 'node:assert/strict';

const apiBase = (process.env.API_URL ?? 'http://localhost:3000/api/v1').replace(/\/$/, '');
const webBase = (process.env.WEB_URL ?? 'http://localhost:3001').replace(/\/$/, '');

async function check(url, expected = 200) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  assert.equal(response.status, expected, `${url} returned ${String(response.status)}`);
  return response;
}

const readiness = await check(`${apiBase}/health/readiness`).then((response) => response.json());
assert.equal(readiness.status, 'ready');

const launch = await check(`${apiBase}/launch/readiness`).then((response) => response.json());
assert.equal(typeof launch.ready, 'boolean');
assert.equal(Array.isArray(launch.gates), true);

await check(`${apiBase.replace('/api/v1', '')}/api/docs`);
await check(`${webBase}/api/health`);
await check(`${webBase}/`);
await check(`${webBase}/beta`);
await check(`${webBase}/catalog`);

const metrics = await check(`${apiBase.replace('/api/v1', '')}/metrics`).then((response) =>
  response.text(),
);
assert.match(metrics, /process_cpu/);

console.log(
  JSON.stringify({
    api: readiness.status,
    web: 'ready',
    launchMode: launch.mode,
    releaseReady: launch.ready,
    blockingGates: launch.blocking.length,
  }),
);
