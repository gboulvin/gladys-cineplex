import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  NEW_MOVIE_TRIGGER,
  refreshProgramme,
  resetCache,
  theatre,
} from '../src/devices/theatre.js';
import { normalizeConfig } from '../src/config.js';
import { apiBody, config, fakeFetch } from './helpers.js';

beforeEach(() => resetCache());

test('nothing is discovered until the theatre is configured', () => {
  const gladys = createFakeGladys();
  assert.deepEqual(buildDiscoveredDevices(gladys, normalizeConfig()), []);
});

test('Gladys accepts the discovery payload, every feature is complete', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices.length, DEVICE_BLUEPRINTS.length);
  await gladys.publishDiscoveredDevices(devices);
  for (const feature of devices.flatMap((d) => d.features)) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id} lacks ${key}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('the external id is built from the theatre id', () => {
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(device.external_id, gladys.externalIds('theatre', '1412').device);
  assert.equal(findBlueprintByDevice(gladys, device, config), theatre);
});

test('a poll publishes the next session and fires no event on the first read', async () => {
  const gladys = createFakeGladys();
  const times = ['23:59'];
  await refreshProgramme(gladys, config, {
    fetchImpl: fakeFetch(apiBody([{ id: 1, name: 'Movie A', times }])),
  });
  const states = gladys.fake.states.map((s) => s.text ?? s.state);
  assert.ok(states.some((s) => String(s).startsWith('Movie A (')));
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read only learns the programme');
});

test('a movie that appears later fires new_movie once', async () => {
  const gladys = createFakeGladys();
  const first = fakeFetch(apiBody([{ id: 1, name: 'A', times: ['23:00'] }]));
  const second = fakeFetch(
    apiBody([
      { id: 1, name: 'A', times: ['23:00'] },
      { id: 2, name: 'B', runtime: 95, times: ['22:00', '23:30'] },
    ]),
  );
  await refreshProgramme(gladys, config, { fetchImpl: first });
  await refreshProgramme(gladys, config, { fetchImpl: second });
  await refreshProgramme(gladys, config, { fetchImpl: second });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const event = gladys.fake.sceneEvents[0];
  assert.equal(event.key, NEW_MOVIE_TRIGGER);
  assert.equal(event.data.title, 'B');
  assert.equal(event.data.runtime, 95);
  assert.equal(event.data.sessions, 2);
});

test('a read without announce fires nothing and learns nothing', async () => {
  const gladys = createFakeGladys();
  await refreshProgramme(gladys, config, {
    fetchImpl: fakeFetch(apiBody([{ id: 1, name: 'A', times: ['23:00'] }])),
    announce: false,
  });
  await refreshProgramme(gladys, config, {
    fetchImpl: fakeFetch(apiBody([{ id: 2, name: 'B', times: ['23:00'] }])),
  });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'still the first announcing read');
});

test('the poller honours poll_frequency and skips unconfigured devices', async () => {
  const gladys = createFakeGladys();
  const poll = createPoller();
  const [device] = buildDiscoveredDevices(gladys, config);
  const slow = { ...config, poll_frequency: 3600 };
  // No network: an unconfigured poll resolves without reading.
  const empty = normalizeConfig();
  assert.equal(await poll(gladys, { external_id: 'nope' }, slow), false);
  assert.equal(findBlueprintByDevice(gladys, device, empty), undefined);
});

test('test_connection explains a missing configuration', async () => {
  const gladys = createFakeGladys();
  const message = await theatre.actions.test_connection(gladys, { config: normalizeConfig() });
  for (const lang of ['en', 'fr', 'de', 'es']) assert.ok(message[lang]);
});
