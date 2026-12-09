import { test, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { TODAY_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { resetCache } from '../src/devices/theatre.js';
import { normalizeConfig } from '../src/config.js';
import { apiBody, config, fakeFetch } from './helpers.js';

const widget = WIDGETS[TODAY_WIDGET];
const get = (gladys, cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

beforeEach(() => {
  resetCache();
  mock.restoreAll();
});

test('the widget lists the movies of the day, in a valid content', async () => {
  mock.method(
    globalThis,
    'fetch',
    fakeFetch(apiBody([{ id: 1, name: 'Movie A', runtime: 120, times: ['23:30', '23:50'] }])),
  );
  const content = await get(createFakeGladys());
  assert.deepEqual(validateWidgetContent(content), []);
  const list = content.components.find((c) => c.type === 'card-list');
  assert.equal(list.items[0].title, 'Movie A');
  assert.equal(list.items[0].badge.text, '120 min');
});

test('the widget asks for the configuration when it is missing', async () => {
  const content = await get(createFakeGladys(), normalizeConfig());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the widget shows an error state when Cineplex is unreachable', async () => {
  mock.method(globalThis, 'fetch', fakeFetch([], 500));
  const content = await get(createFakeGladys());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'status');
});

test('the refresh button is handled and answers a short toast', async () => {
  mock.method(globalThis, 'fetch', fakeFetch(apiBody([{ id: 1, name: 'A', times: ['23:30'] }])));
  const gladys = createFakeGladys();
  const content = await get(gladys);
  const button = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, { actionKey: button.action.key, params: {}, config });
  assert.ok(toast.en.length <= 200);
  await assert.rejects(widget.action(gladys, { actionKey: 'x', params: {}, config }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
