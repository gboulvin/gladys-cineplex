// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and handled here by
// key. The scene trigger (`new_movie`) is fired by the theatre device.
// A scene action never fires a scene event itself (it would loop).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { refreshProgramme } from './devices/theatre.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the showtimes now and tell the scene what is left today.
  async refresh_showtimes(gladys, { config }) {
    logger.info('Scene action refresh_showtimes');
    if (!isConfigured(config)) {
      throw new Error('The API key and the theatre id are not configured');
    }
    const { movies, remaining } = await refreshProgramme(gladys, config, { announce: false });
    return { movies: movies.length, sessions: remaining };
  },
};
