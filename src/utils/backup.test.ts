import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBackupPayload, exportBackupZip, importBackupZip, validateBackupPayload } from './backup';
import { createDefaultSettings, createSeedPlants, createSeedLogs } from '../db/localStore';

test('validates schema shape strictly', () => {
  assert.equal(validateBackupPayload(null), false);
  assert.equal(validateBackupPayload({ schemaVersion: 1 }), false);
  const valid = buildBackupPayload({
    settings: createDefaultSettings(),
    myPlants: createSeedPlants('sa-riyadh'),
    wateringLogs: createSeedLogs(),
    pendingQueue: [],
  });
  assert.equal(validateBackupPayload(valid), true);
});

test('exports and re-imports full ZIP backup round-trip preserving plants and logs', async () => {
  const settings = { ...createDefaultSettings(), cityId: 'eg-cairo', useEasternNumerals: false };
  const myPlants = createSeedPlants('eg-cairo');
  const wateringLogs = createSeedLogs();
  const payload = buildBackupPayload({
    settings,
    myPlants,
    wateringLogs,
    pendingQueue: [],
  });

  const { blob, filename } = await exportBackupZip(payload);
  assert.ok(filename.endsWith('.zip'));
  assert.ok(blob.size > 0);

  const restored = await importBackupZip(blob);
  assert.equal(restored.payload.settings.cityId, 'eg-cairo');
  assert.equal(restored.payload.settings.useEasternNumerals, false);
  assert.equal(restored.payload.myPlants.length, myPlants.length);
  assert.equal(restored.payload.wateringLogs.length, wateringLogs.length);
});
