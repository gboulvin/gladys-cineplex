// -----------------------------------------------------------------------------
// Dashboard widget: today's programme of the theatre, with a refresh button.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { clock, localNow, minutesBetween } from './cineplex.js';
import { isConfigured } from './config.js';
import { cachedProgramme, refreshProgramme } from './devices/theatre.js';

const logger = createLogger({ name: 'widgets' });

export const TODAY_WIDGET = 'today_showtimes';
const REFRESH_ACTION = 'refresh';

// The widget shows at most 8 rows (budget of a `list` card-list).
const MAX_MOVIES = 8;
const STALE_MS = 5 * 60_000;

const text = (en, fr, de, es) => ({ en, fr, de, es });

export const WIDGETS = {
  [TODAY_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${TODAY_WIDGET}`);
      if (!isConfigured(config)) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: text(
                'Fill in the API key and the theatre id in the integration settings.',
                "Renseignez la clé d'API et l'identifiant du cinéma dans les réglages de l'intégration.",
                'Tragen Sie API-Schlüssel und Kino-ID in den Einstellungen der Integration ein.',
                'Introduzca la clave de API y el identificador del cine en los ajustes de la integración.',
              ),
            },
          ],
        };
      }
      let programme = cachedProgramme();
      if (programme === null || Date.now() - programme.fetchedAt > STALE_MS) {
        try {
          // Reading for display never announces: the poll owns the triggers.
          await refreshProgramme(gladys, config, { announce: false });
          programme = cachedProgramme();
        } catch (err) {
          logger.error('Widget refresh failed', err);
        }
      }
      if (programme === null) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'status',
              items: [
                {
                  label: text('Cineplex', 'Cineplex', 'Cineplex', 'Cineplex'),
                  value: text('Unavailable', 'Indisponible', 'Nicht verfügbar', 'No disponible'),
                  color: WIDGET_COLORS.DANGER,
                },
              ],
            },
          ],
        };
      }
      const nowLocal = localNow(config.timezone);
      const items = programme.movies.slice(0, MAX_MOVIES).map((movie) => {
        const upcoming = movie.sessions.filter((s) => minutesBetween(nowLocal, s) >= 0);
        return {
          title: movie.name.slice(0, 60),
          subtitle: (upcoming.length > 0 ? upcoming : movie.sessions).map(clock).join(' · '),
          ...(movie.runtime > 0
            ? { badge: { text: `${movie.runtime} min`, color: 'neutral' } }
            : {}),
        };
      });
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'text',
            variant: 'heading',
            text: text(
              "Today's sessions",
              "Séances d'aujourd'hui",
              'Heutige Vorstellungen',
              'Sesiones de hoy',
            ),
          },
          items.length > 0
            ? { type: 'card-list', display: 'list', items }
            : {
                type: 'text',
                text: text(
                  'No session today.',
                  "Pas de séance aujourd'hui.",
                  'Heute keine Vorstellung.',
                  'Hoy no hay sesiones.',
                ),
              },
          {
            type: 'button',
            label: text('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: REFRESH_ACTION },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${TODAY_WIDGET}.${actionKey}`);
      if (actionKey !== REFRESH_ACTION) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const { movies } = await refreshProgramme(gladys, config, { announce: false });
      return text(
        `${movies.length} movies today.`,
        `${movies.length} films aujourd'hui.`,
        `${movies.length} Filme heute.`,
        `${movies.length} películas hoy.`,
      );
    },
  },
};

/** Ask the core to re-pull every widget now (config change, reconnection). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
