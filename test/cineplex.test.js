import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  clock,
  fetchShowtimes,
  localNow,
  minutesBetween,
  nextSession,
  parseShowtimes,
  remainingSessions,
} from '../src/cineplex.js';
import { apiBody, config, fakeFetch } from './helpers.js';

test('localNow gives the wall clock of the time zone', () => {
  const utc = Date.UTC(2026, 0, 15, 0, 30, 0); // 19:30 the day before in Toronto (EST)
  assert.equal(localNow('America/Toronto', utc), '2026-01-14T19:30:00');
});

test('minutesBetween and clock', () => {
  assert.equal(minutesBetween('2026-01-14T19:30:00', '2026-01-14T20:15:00'), 45);
  assert.equal(clock('2026-01-14T20:15:00'), '20:15');
});

test('parseShowtimes sorts, dedups and tolerates junk', () => {
  const body = apiBody(
    [
      { id: 2, name: 'B', times: ['21:00', '21:00'] },
      { id: 1, name: 'A', times: ['19:00'] },
      { id: 3, name: 'Empty', times: [] },
    ],
    '2026-01-14',
  );
  const movies = parseShowtimes(body, '2026-01-14');
  assert.deepEqual(
    movies.map((m) => [m.name, m.sessions.length]),
    [
      ['A', 1],
      ['B', 1],
    ],
  );
  assert.deepEqual(parseShowtimes(null), []);
  assert.deepEqual(parseShowtimes(body, '2030-01-01'), []);
});

test('nextSession and remainingSessions', () => {
  const movies = parseShowtimes(
    apiBody([{ id: 1, name: 'A', times: ['10:00', '20:00'] }], '2026-01-14'),
  );
  assert.equal(nextSession(movies, '2026-01-14T12:00:00').minutes, 480);
  assert.equal(remainingSessions(movies, '2026-01-14T12:00:00'), 1);
  assert.equal(nextSession(movies, '2026-01-14T23:00:00'), null);
});

test('fetchShowtimes sends the key and the theatre, and reads the movies', async () => {
  const fetchImpl = fakeFetch(apiBody([{ id: 1, name: 'A', times: ['19:00'] }]));
  const movies = await fetchShowtimes(config, { fetchImpl });
  assert.equal(movies.length, 1);
  const [{ url, init }] = fetchImpl.calls;
  assert.match(url, /locationId=1412/);
  assert.equal(init.headers['Ocp-Apim-Subscription-Key'], 'key');
});

test('fetchShowtimes reports a refused key and HTTP errors', async () => {
  await assert.rejects(fetchShowtimes(config, { fetchImpl: fakeFetch([], 401) }), /API key/);
  await assert.rejects(fetchShowtimes(config, { fetchImpl: fakeFetch([], 500) }), /HTTP 500/);
});
