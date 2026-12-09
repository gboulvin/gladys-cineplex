// Shared fixtures: a Cineplex answer and a fake `fetch`, so no test uses the network.
import { localNow } from '../src/cineplex.js';
import { normalizeConfig } from '../src/config.js';

export const config = normalizeConfig({ api_key: 'key', theatre_id: '1412' });

/** Answer of the showtimes API with the given movies: [{ id, name, runtime, times: ['19:30'] }]. */
export function apiBody(movies, day = localNow(config.timezone).slice(0, 10)) {
  return [
    {
      theatre: 'Cineplex Test',
      dates: [
        {
          startDate: `${day}T00:00:00`,
          movies: movies.map((m) => ({
            id: m.id,
            name: m.name,
            runtimeInMinutes: m.runtime ?? 100,
            experiences: [
              { sessions: m.times.map((t) => ({ showStartDateTime: `${day}T${t}:00` })) },
            ],
          })),
        },
      ],
    },
  ];
}

export function fakeFetch(body, status = 200) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    return { ok: status < 400, status, json: async () => body };
  };
  impl.calls = calls;
  return impl;
}
