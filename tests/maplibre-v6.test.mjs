import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('MapLibre and its vector-tile parser resolve to patched major versions', async () => {
  const manifest = JSON.parse(await read('package.json'));
  const lock = JSON.parse(await read('package-lock.json'));
  assert.ok(manifest.dependencies['maplibre-gl'].startsWith('^6.'));
  assert.match(lock.packages['node_modules/maplibre-gl'].version, /^6\./);
  const [pbfMajor, pbfMinor, pbfPatch] = lock.packages['node_modules/pbf'].version.split('.').map(Number);
  assert.equal(pbfMajor, 5);
  assert.ok(pbfMinor > 1 || (pbfMinor === 1 && pbfPatch >= 2), 'pbf must stay at or above the patched 5.1.2 release');
  assert.ok(lock.packages['node_modules/maplibre-gl'].dependencies.pbf.startsWith('^5.'));
});

test('MapLibre v6 uses its ESM namespace rather than the removed default export', async () => {
  const source = await read('components/NavMap.tsx');
  assert.ok(source.includes("import * as maplibregl from 'maplibre-gl'"));
  assert.ok(!source.includes("import maplibregl,"));
});

test('MapLibre v6 map event callbacks retain explicit event types', async () => {
  const source = await read('components/NavMap.tsx');
  assert.ok(source.includes("map.on('sourcedata', (event: MapSourceDataEvent)"));
  assert.ok(source.includes("map.on('touchstart', (event: MapTouchEvent)"));
  assert.ok(source.includes("map.on('contextmenu', (event: MapMouseEvent)"));
  assert.ok(source.includes('zoomLevelsToOverscale: undefined'));
});

test('user marker ref is narrowed before its DOM element is accessed', async () => {
  const source = await read('components/NavMap.tsx');
  assert.ok(source.includes('const userMarker = userMarkerRef.current;'));
  assert.ok(source.includes('if (!userMarker) return;'));
  assert.ok(source.includes("userMarker.getElement().querySelector<HTMLElement>('.nav-user-cone')"));
});

test('MapLibre v6 worker is explicitly bundled for Next.js before map creation', async () => {
  const source = await read('components/NavMap.tsx');
  const workerSetup = source.indexOf("maplibregl.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString())");
  const mapCreation = source.indexOf('new maplibregl.Map(');
  assert.ok(workerSetup >= 0, 'MapLibre v6 worker URL must be configured');
  assert.ok(mapCreation > workerSetup, 'worker must be configured before the first map instance');
});
