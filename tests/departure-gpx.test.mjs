import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function loadModule(path) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  });
  const exports = {};
  vm.runInNewContext(outputText, { exports });
  return exports;
}

const departure = loadModule('../lib/departure.ts');
const gpx = loadModule('../lib/gpx.ts');

// Local-time anchor so the tests do not depend on the machine's timezone.
const noon = new Date(2026, 0, 15, 12, 0, 0, 0).getTime();

test('planDeparture returns the leave-by time for a later arrival today', () => {
  const plan = departure.planDeparture('14:00', 30 * 60, noon);
  assert.ok(plan);
  assert.equal(plan.tomorrow, false);
  assert.equal(plan.arrivalMs, new Date(2026, 0, 15, 14, 0).getTime());
  assert.equal(plan.leaveByMs, new Date(2026, 0, 15, 13, 30).getTime());
  assert.equal(plan.achievable, true);
  assert.equal(plan.lateSeconds, 0);
  assert.equal(plan.secondsUntilDeparture, 90 * 60);
});

test('planDeparture rolls a passed clock time over to tomorrow', () => {
  const plan = departure.planDeparture('08:00', 15 * 60, noon);
  assert.ok(plan);
  assert.equal(plan.tomorrow, true);
  assert.equal(plan.arrivalMs, new Date(2026, 0, 16, 8, 0).getTime());
});

test('planDeparture reports a plan that is already too late, with the shortfall', () => {
  // Arrive 12:20, travel 30 min, now is 12:00: leaving now lands at 12:30.
  const plan = departure.planDeparture('12:20', 30 * 60, noon);
  assert.ok(plan);
  assert.equal(plan.achievable, false);
  assert.equal(plan.lateSeconds, 10 * 60);
  assert.ok(plan.secondsUntilDeparture < 0);
});

test('planDeparture accepts zero travel time', () => {
  const plan = departure.planDeparture('12:30', 0, noon);
  assert.ok(plan);
  assert.equal(plan.leaveByMs, plan.arrivalMs);
  assert.equal(plan.achievable, true);
});

test('planDeparture rejects malformed clock strings', () => {
  for (const bad of ['', 'noon', '1400', '14:5', '14:60', '24:00', '9:', ':30', '14:00:00', ' 14:00']) {
    assert.equal(departure.planDeparture(bad, 600, noon), null, `expected null for "${bad}"`);
  }
});

test('planDeparture rejects missing, NaN, infinite or negative travel durations', () => {
  for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -1, undefined]) {
    assert.equal(departure.planDeparture('14:00', bad, noon), null, `expected null for ${bad}`);
  }
});

test('planDeparture rejects a non-finite reference time', () => {
  assert.equal(departure.planDeparture('14:00', 600, Number.NaN), null);
});

test('describeLeadTime and describeShortfall format readable spans', () => {
  assert.equal(departure.describeLeadTime(30), 'now');
  assert.equal(departure.describeLeadTime(12 * 60), 'in 12 min');
  assert.equal(departure.describeLeadTime(150 * 60), 'in 2h 30m');
  assert.equal(departure.describeLeadTime(3 * 3600), 'in 3h');
  assert.equal(departure.describeShortfall(22 * 60), '22 min');
  assert.equal(departure.describeShortfall(65 * 60), '1h 05m');
  assert.equal(departure.describeShortfall(1), '1 min');
});

test('gpxFileName slugs names and falls back when nothing usable remains', () => {
  assert.equal(gpx.gpxFileName('Morning Drive!'), 'morning-drive.gpx');
  assert.equal(gpx.gpxFileName('  Trip: Oslo → Bergen  '), 'trip-oslo-bergen.gpx');
  assert.equal(gpx.gpxFileName('!!!'), 'librenav.gpx');
  assert.equal(gpx.gpxFileName('', 'track'), 'track.gpx');
  assert.equal(gpx.gpxFileName('a/../b'), 'a-..-b.gpx');
});

test('buildGpx escapes markup in the track name', () => {
  const xml = gpx.buildGpx(
    [{ coordinate: { lat: 51.5, lng: -0.12 }, at: 0 }],
    'Work <&> "commute" \'x\''
  );
  assert.ok(xml.includes('<name>Work &lt;&amp;&gt; &quot;commute&quot; &apos;x&apos;</name>'));
  assert.ok(!xml.includes('<&>'));
});

test('buildGpx writes coordinates to six decimals and converts speed to m/s', () => {
  const xml = gpx.buildGpx(
    [{ coordinate: { lat: 51.5, lng: -0.12 }, at: Date.UTC(2026, 0, 15, 9), speedKmh: 36 }],
    'run'
  );
  assert.ok(xml.includes('<trkpt lat="51.500000" lon="-0.120000">'));
  assert.ok(xml.includes('<time>2026-01-15T09:00:00.000Z</time>'));
  assert.ok(xml.includes('<speed>10.00</speed>'));
});

test('buildGpx omits the speed extension for zero or missing speed', () => {
  const xml = gpx.buildGpx(
    [
      { coordinate: { lat: 1, lng: 2 }, at: 0 },
      { coordinate: { lat: 1, lng: 2 }, at: 1000, speedKmh: 0 }
    ],
    'still'
  );
  assert.equal(xml.includes('<speed>'), false);
});

test('buildGpx still produces a document for an empty track', () => {
  const xml = gpx.buildGpx([], 'empty');
  assert.ok(xml.startsWith('<?xml'));
  assert.ok(xml.includes('<trkseg>'));
  assert.equal(xml.includes('<trkpt'), false);
});

test('buildRouteGpx escapes waypoint names and writes route points as lng/lat pairs', () => {
  const xml = gpx.buildRouteGpx(
    {
      coordinates: [[-0.12, 51.5], [-0.13, 51.51]],
      summary: {},
      maneuvers: [],
      legs: [],
      alternatives: []
    },
    [{ id: 'a', name: 'Tom & Jerry <stop>', label: 'A', coordinate: { lat: 51.5, lng: -0.12 } }],
    'Route'
  );
  assert.ok(xml.includes('<name>Tom &amp; Jerry &lt;stop&gt;</name>'));
  assert.ok(xml.includes('<rtept lat="51.510000" lon="-0.130000">'));
  assert.ok(xml.includes('<rte>'));
});
