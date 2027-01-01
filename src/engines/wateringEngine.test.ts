import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateNextWatering,
  getClimateFactor,
  getOptimalTimingRecommendation,
  buildWateringDigest,
} from './wateringEngine';
import { findCityById } from '../data/countries';
import type { MyPlantRecord } from '../types';

test('climate factor shortens interval in hot dry weather and extends in cool weather', () => {
  const riyadh = findCityById('sa-riyadh');
  const hot = getClimateFactor(riyadh, 40);
  const cool = getClimateFactor(findCityById('jo-amman'), 12);
  assert.ok(hot < 0.8, `Expected hot factor < 0.8, got ${hot}`);
  assert.ok(cool > 1.1, `Expected cool factor > 1.1, got ${cool}`);
});

test('dry soil check triggers immediate watering today', () => {
  const riyadh = findCityById('sa-riyadh');
  const res = calculateNextWatering({
    baseDays: 7,
    status: 'healthy',
    climate: riyadh,
    effectiveTempC: 32,
    locationZone: 'indoor_ac',
    hasAC: true,
    hasDirectSun: false,
    lastWateredAt: new Date().toISOString(),
    isSoilDry: true,
  });
  assert.equal(res.intervalDays, 0);
  assert.ok(res.reasonSummaryAr.includes('جافة'));
});

test('moist soil check extends watering interval beyond base healthy interval', () => {
  const amman = findCityById('jo-amman');
  const base = calculateNextWatering({
    baseDays: 7,
    status: 'healthy',
    climate: amman,
    effectiveTempC: 22,
    locationZone: 'indoor_window',
    hasAC: false,
    hasDirectSun: false,
    lastWateredAt: new Date().toISOString(),
    isSoilDry: null,
  });
  const moist = calculateNextWatering({
    baseDays: 7,
    status: 'healthy',
    climate: amman,
    effectiveTempC: 22,
    locationZone: 'indoor_window',
    hasAC: false,
    hasDirectSun: false,
    lastWateredAt: new Date().toISOString(),
    isSoilDry: false,
  });
  assert.ok(moist.intervalDays > base.intervalDays);
});

test('dormant plants wait significantly longer than thirsty plants', () => {
  const cairo = findCityById('eg-cairo');
  const dormant = calculateNextWatering({
    baseDays: 7,
    status: 'dormant',
    climate: cairo,
    effectiveTempC: 22,
    locationZone: 'indoor_window',
    hasAC: false,
    hasDirectSun: false,
    lastWateredAt: new Date().toISOString(),
  });
  const thirsty = calculateNextWatering({
    baseDays: 7,
    status: 'thirsty',
    climate: cairo,
    effectiveTempC: 22,
    locationZone: 'indoor_window',
    hasAC: false,
    hasDirectSun: false,
    lastWateredAt: new Date().toISOString(),
  });
  assert.ok(dormant.intervalDays > thirsty.intervalDays * 1.8);
});

test('timing recommendation avoids peak heat when temperature >= 30', () => {
  const rec = getOptimalTimingRecommendation('sunset', 36);
  assert.equal(rec.avoidsPeakHeat, true);
  assert.ok(rec.labelAr.includes('الغروب'));
});

test('buildWateringDigest groups overdue, dueToday, upcomingSoon, and stable accurately', () => {
  const now = new Date('2026-06-15T10:00:00.000Z').getTime();
  const make = (id: string, dueIso: string): MyPlantRecord => ({
    id,
    nameAr: id,
    scientificName: 'Test',
    nicknameAr: id,
    locationZone: 'indoor_ac',
    locationLabelAr: 'صالة',
    hasAC: true,
    hasDirectSun: false,
    status: 'healthy',
    baseWaterDays: 5,
    preferredMethod: 'drench_drain',
    preferredTiming: 'early_morning',
    wateringGuideAr: '',
    lastWateredAt: new Date(now - 5 * 86400000).toISOString(),
    nextWaterDueAt: dueIso,
    illustrationKey: 'monstera',
    accentHex: '#278057',
    toxicity: { humans: 'safe', cats: 'safe', dogs: 'safe' },
    edibility: 'not_edible',
    notesAr: '',
    timeline: [],
    createdAt: new Date(now).toISOString(),
  });

  const digest = buildWateringDigest(
    [
      make('late', '2026-06-13T10:00:00.000Z'),
      make('today', '2026-06-15T09:00:00.000Z'),
      make('soon', '2026-06-17T09:00:00.000Z'),
      make('later', '2026-06-22T09:00:00.000Z'),
    ],
    now
  );

  assert.equal(digest.overdue.length, 1);
  assert.equal(digest.dueToday.length, 1);
  assert.equal(digest.upcomingSoon.length, 1);
  assert.equal(digest.stable.length, 1);
});
