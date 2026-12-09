import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, isConfigured } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims text and coerces the interval', () => {
  const config = normalizeConfig({ api_key: ' k ', theatre_id: 1412, poll_frequency: '600' });
  assert.equal(config.api_key, 'k');
  assert.equal(config.theatre_id, '1412');
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back on bad values', () => {
  const config = normalizeConfig({ language: 'xx', poll_frequency: 'abc', timezone: ' ' });
  assert.equal(config.language, 'en');
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
  assert.equal(config.timezone, DEFAULT_CONFIG.timezone);
});

test('isConfigured needs the key and the theatre', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ api_key: 'k' })), false);
  assert.equal(isConfigured(normalizeConfig({ api_key: 'k', theatre_id: '1' })), true);
});
