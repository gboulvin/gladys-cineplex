// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the
// received object so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  api_key: '',
  theatre_id: '',
  language: 'en', // 'en' | 'fr' : language of the titles served by Cineplex
  // Cineplex lists the showtimes in the theatre's local time, without offset.
  timezone: 'America/Toronto',
  // Seconds between two reads of the showtimes. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 1800,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const text = (key) => String(raw[key] ?? DEFAULT_CONFIG[key]).trim();
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    api_key: text('api_key'),
    theatre_id: text('theatre_id'),
    language: raw.language === 'fr' ? 'fr' : 'en',
    timezone: text('timezone') || DEFAULT_CONFIG.timezone,
    poll_frequency: Number.isFinite(frequency) ? frequency : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the user filled in what is needed to query Cineplex. */
export function isConfigured(config) {
  return config.api_key !== '' && config.theatre_id !== '';
}
