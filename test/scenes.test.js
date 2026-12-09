import { test, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { resetCache } from '../src/devices/theatre.js';
import { normalizeConfig } from '../src/config.js';
import { apiBody, config, fakeFetch } from './helpers.js';

beforeEach(() => resetCache());

test('refresh_showtimes returns the declared outputs and fires no event', async () => {
  const gladys = createFakeGladys();
  mock.method(
    globalThis,
    'fetch',
    fakeFetch(
      apiBody([
        { id: 1, name: 'A', times: ['23:58', '23:59'] },
        { id: 2, name: 'B', times: ['23:57'] },
      ]),
    ),
  );
  try {
    const out = await SCENE_ACTIONS.refresh_showtimes(gladys, { fields: {}, config });
    assert.equal(out.movies, 2);
    assert.ok(out.sessions >= 0 && out.sessions <= 3);
    assert.equal(gladys.fake.sceneEvents.length, 0);
  } finally {
    mock.restoreAll();
  }
});

test('refresh_showtimes fails when not configured', async () => {
  await assert.rejects(
    SCENE_ACTIONS.refresh_showtimes(createFakeGladys(), { fields: {}, config: normalizeConfig() }),
    /not configured/,
  );
});
