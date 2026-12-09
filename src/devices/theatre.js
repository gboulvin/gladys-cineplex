// -----------------------------------------------------------------------------
// Device type: CINEPLEX THEATRE. One device per configured theatre, refreshed
// by polling: the next session (text) and the minutes before it. It also fires
// the `new_movie` scene trigger when a movie shows up in today's programme.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { clock, fetchShowtimes, localNow, nextSession, remainingSessions } from '../cineplex.js';
import { isConfigured } from '../config.js';

const DEVICE_TYPE = 'theatre';
const logger = createLogger({ name: DEVICE_TYPE });

const FEATURE = { NEXT_MOVIE: 'next-movie', MINUTES_TO_NEXT: 'minutes-to-next' };

// Scene trigger key, as declared in the manifest. Keys are forever.
export const NEW_MOVIE_TRIGGER = 'new_movie';

// Last programme read, shared by the poll, the scene action and the widget.
const cache = { movies: null, fetchedAt: 0, theatreId: null, knownIds: null };

/** Forget everything (config change, tests). */
export function resetCache() {
  cache.movies = null;
  cache.fetchedAt = 0;
  cache.theatreId = null;
  cache.knownIds = null;
}

export function cachedProgramme() {
  return cache.movies === null ? null : { movies: cache.movies, fetchedAt: cache.fetchedAt };
}

/**
 * Read the programme, publish the device states, and (when `announce`) fire
 * `new_movie` for each movie not seen since the integration started. The first
 * read of a theatre only learns the programme: it announces nothing.
 * A scene action reads with `announce: false`: an action must never fire an
 * event as its own consequence.
 */
export async function refreshProgramme(gladys, config, { announce = true, fetchImpl } = {}) {
  const now = Date.now();
  const movies = await fetchShowtimes(config, { now, fetchImpl });
  const nowLocal = localNow(config.timezone, now);

  if (cache.theatreId !== config.theatre_id) {
    cache.theatreId = config.theatre_id;
    cache.knownIds = null;
  }
  const fresh = cache.knownIds === null ? [] : movies.filter((m) => !cache.knownIds.has(m.id));
  if (announce) {
    cache.knownIds = new Set([...(cache.knownIds ?? []), ...movies.map((m) => m.id)]);
  }
  cache.movies = movies;
  cache.fetchedAt = now;

  const ids = gladys.externalIds(DEVICE_TYPE, config.theatre_id);
  const next = nextSession(movies, nowLocal);
  await gladys.publishStates([
    {
      device_feature_external_id: ids.feature(FEATURE.NEXT_MOVIE),
      text: next ? `${next.movie.name} (${clock(next.start)})` : '',
    },
    {
      device_feature_external_id: ids.feature(FEATURE.MINUTES_TO_NEXT),
      state: next ? next.minutes : 0,
    },
  ]);

  if (announce) {
    for (const movie of fresh) {
      // Flat data: only the keys declared in the trigger `variables` are kept.
      await gladys.publishSceneEvent(NEW_MOVIE_TRIGGER, {
        title: movie.name,
        runtime: movie.runtime,
        first_session: clock(movie.sessions[0]),
        sessions: movie.sessions.length,
      });
    }
  }
  return { movies, nowLocal, remaining: remainingSessions(movies, nowLocal) };
}

export const theatre = {
  key: DEVICE_TYPE,

  sceneTriggers: [NEW_MOVIE_TRIGGER],

  deviceExternalId(gladys, config) {
    // The theatre id given by Cineplex is the platform id: never a label.
    return gladys.externalIds(DEVICE_TYPE, config.theatre_id || 'unset').device;
  },

  buildDevice(gladys, config) {
    if (!isConfigured(config)) {
      return null;
    }
    const ids = gladys.externalIds(DEVICE_TYPE, config.theatre_id);
    return {
      name: `Cineplex ${config.theatre_id}`,
      external_id: ids.device,
      // The user's own interval is applied by the poll dispatcher.
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Next session',
          external_id: ids.feature(FEATURE.NEXT_MOVIE),
          category: DEVICE_FEATURE_CATEGORIES.TEXT,
          type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
          min: 0,
          max: 0,
          read_only: true,
          has_feedback: false,
          keep_history: false,
        },
        {
          name: 'Minutes before the next session',
          external_id: ids.feature(FEATURE.MINUTES_TO_NEXT),
          category: DEVICE_FEATURE_CATEGORIES.DURATION,
          type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
          unit: DEVICE_FEATURE_UNITS.MINUTES,
          min: 0,
          max: 1440,
          read_only: true,
          has_feedback: false,
          keep_history: false,
        },
      ],
    };
  },

  actions: {
    async test_connection(gladys, { config }) {
      if (!isConfigured(config)) {
        return {
          en: 'Fill in the API key and the theatre id first.',
          fr: "Renseignez d'abord la clé d'API et l'identifiant du cinéma.",
          de: 'Tragen Sie zuerst den API-Schlüssel und die Kino-ID ein.',
          es: 'Introduzca primero la clave de API y el identificador del cine.',
        };
      }
      const { movies, remaining } = await refreshProgramme(gladys, config, { announce: false });
      return {
        en: `Cineplex OK: ${movies.length} movies, ${remaining} sessions left today.`,
        fr: `Cineplex OK : ${movies.length} films, ${remaining} séances restantes aujourd'hui.`,
        de: `Cineplex OK: ${movies.length} Filme, noch ${remaining} Vorstellungen heute.`,
        es: `Cineplex OK: ${movies.length} películas, ${remaining} sesiones restantes hoy.`,
      };
    },
  },

  async onPoll(gladys, config) {
    if (!isConfigured(config)) {
      return;
    }
    logger.info('Polling the Cineplex showtimes...');
    await refreshProgramme(gladys, config);
  },
};
