// -----------------------------------------------------------------------------
// Device registry. Each blueprint exposes:
//   - key, deviceExternalId(gladys, config)
//   - buildDevice(gladys, config): the discovery payload (every feature carries
//     name, min, max, read_only and has_feedback)
//   - onPoll(gladys, config): periodic read
//   - actions: manifest action handlers, keyed by the action `key`
//   - sceneTriggers: keys of the manifest `scene_triggers` the device fires
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { theatre } from './theatre.js';

export const DEVICE_BLUEPRINTS = [theatre];

export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

/** Discovery payload for Gladys. Nothing to discover until a theatre is set. */
export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config)).filter(Boolean);
}

/** Owner blueprint of a device, from its external_id. */
export function findBlueprintByDevice(gladys, device, config) {
  return DEVICE_BLUEPRINTS.find((bp) => bp.deviceExternalId(gladys, config) === device.external_id);
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 30 min interval does not slip to 31.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher, honouring the user's `poll_frequency`
 * (seconds) by skipping the minute-by-minute polls of Gladys in between.
 * Resolves `true` when the device was read, `false` when skipped. A read that
 * throws is retried at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const blueprint = findBlueprintByDevice(gladys, device, config);
    if (!blueprint || typeof blueprint.onPoll !== 'function') {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await blueprint.onPoll(gladys, config);
    lastReads.set(device.external_id, now);
    return true;
  };
}
