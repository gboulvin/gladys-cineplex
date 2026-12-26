// -----------------------------------------------------------------------------
// Cineplex client (cloud). Reads the showtimes of ONE theatre for one day from
// the Cineplex theatrical API, authenticated by a subscription key the user
// provides. Network access is isolated here (and injectable) so the tests
// never touch the network.
//
// Cineplex times carry no UTC offset: they are the theatre's wall clock. We
// therefore compare them to the wall clock of the configured time zone, as
// naive "YYYY-MM-DDTHH:mm:ss" strings, never to the container's clock.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'cineplex' });

export const SHOWTIMES_URL = 'https://apis.cineplex.com/prod/cpx/theatrical/api/v1/showtimes';

// One formatter per time zone, built once and reused: each holds native memory
// the garbage collector does not see, so one per call grows the container's
// memory.
const wallClockFormatters = new Map();

/**
 * Wall clock of a time zone as a naive ISO string ("2026-12-09T19:30:00").
 * @param {string} timezone IANA name
 * @param {number} [now] epoch ms
 */
export function localNow(timezone, now = Date.now()) {
  let formatter = wallClockFormatters.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    wallClockFormatters.set(timezone, formatter);
  }
  const parts = formatter.formatToParts(now);
  const p = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}

/** Whole minutes from naive time `from` to naive time `to`. */
export function minutesBetween(from, to) {
  return Math.round((Date.parse(`${to}Z`) - Date.parse(`${from}Z`)) / 60_000);
}

/** "19:30" out of a naive ISO time. */
export function clock(naive) {
  return naive.slice(11, 16);
}

/**
 * Turn the API answer into a list of movies with their sessions of the day.
 * Parsed defensively: unknown or missing parts are skipped, never thrown on.
 * @returns {{ id: string, name: string, runtime: number, sessions: string[] }[]}
 */
export function parseShowtimes(body, day) {
  const theatres = Array.isArray(body) ? body : [];
  const movies = new Map();
  for (const theatre of theatres) {
    for (const date of theatre?.dates ?? []) {
      if (day && !String(date?.startDate ?? '').startsWith(day)) {
        continue;
      }
      for (const movie of date?.movies ?? []) {
        const id = String(movie?.id ?? movie?.name ?? '');
        if (id === '' || !movie?.name) {
          continue;
        }
        const entry = movies.get(id) ?? {
          id,
          name: String(movie.name),
          runtime: Number(movie.runtimeInMinutes ?? movie.runtime) || 0,
          sessions: [],
        };
        for (const experience of movie.experiences ?? []) {
          for (const session of experience?.sessions ?? []) {
            if (typeof session?.showStartDateTime === 'string') {
              entry.sessions.push(session.showStartDateTime.slice(0, 19));
            }
          }
        }
        movies.set(id, entry);
      }
    }
  }
  return [...movies.values()]
    .map((movie) => ({ ...movie, sessions: [...new Set(movie.sessions)].sort() }))
    .filter((movie) => movie.sessions.length > 0)
    .sort((a, b) => a.sessions[0].localeCompare(b.sessions[0]));
}

/**
 * Fetch today's showtimes of the configured theatre.
 * @param {object} config normalized config
 * @param {{ now?: number, fetchImpl?: typeof fetch }} [options]
 */
export async function fetchShowtimes(config, { now = Date.now(), fetchImpl = fetch } = {}) {
  const today = localNow(config.timezone, now).slice(0, 10);
  const [year, month, day] = today.split('-');
  const query = new URLSearchParams({
    language: config.language === 'fr' ? 'fr' : 'en',
    locationId: config.theatre_id,
    date: `${month}/${day}/${year}`,
  });
  logger.debug(`Showtimes request for theatre ${config.theatre_id}, ${today}`);
  const response = await fetchImpl(`${SHOWTIMES_URL}?${query}`, {
    headers: { 'Ocp-Apim-Subscription-Key': config.api_key },
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error(`Cineplex refused the API key (HTTP ${response.status})`);
  }
  if (!response.ok) {
    throw new Error(`Cineplex HTTP ${response.status}`);
  }
  return parseShowtimes(await response.json(), today);
}

/**
 * First session still to come (or started less than `graceMinutes` ago).
 * @returns {{ movie: object, start: string, minutes: number } | null}
 */
export function nextSession(movies, nowLocal) {
  let best = null;
  for (const movie of movies) {
    for (const start of movie.sessions) {
      const minutes = minutesBetween(nowLocal, start);
      if (minutes >= 0 && (best === null || minutes < best.minutes)) {
        best = { movie, start, minutes };
      }
    }
  }
  return best;
}

/** Sessions still to come today. */
export function remainingSessions(movies, nowLocal) {
  return movies.reduce(
    (total, movie) => total + movie.sessions.filter((s) => minutesBetween(nowLocal, s) >= 0).length,
    0,
  );
}
