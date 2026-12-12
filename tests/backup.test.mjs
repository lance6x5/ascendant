// Tests for the progress backup format (new/assets/js/backup.js). Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyStore, normalizeStore, serializeBackup, parseBackup } from '../new/assets/js/backup.js';

const sample = {
  practiced: { 'vis-line-to-repeat': '2026-12-01T10:00:00.000Z' },
  saved: { 'cu-bluf': true },
  solved: { 'vis-sc-1': true },
  badges: { 'first-step': '2026-12-01T10:00:00.000Z' },
  notes: { 'vis-line-to-repeat': { text: 'Used it in standup.', updated: '2026-12-02T09:00:00.000Z' } },
  konami: false,
  lastSeenVersion: '1.38.0',
};

test('a backup round-trips to the same progress', () => {
  const text = serializeBackup(sample, { version: '1.39.0', now: new Date('2026-12-11T12:00:00Z') });
  const data = JSON.parse(text);
  assert.equal(data.app, 'ascendant');
  assert.equal(data.format, 1);
  assert.equal(data.version, '1.39.0');
  assert.equal(data.exported, '2026-12-11T12:00:00.000Z');
  const { store, counts } = parseBackup(text);
  assert.deepEqual(store, sample);
  assert.deepEqual(counts, { practiced: 1, saved: 1, notes: 1 });
});

test('progress saved by older versions (no notes) still loads', () => {
  const old = { practiced: { a: '2026-12-01T10:00:00.000Z' }, saved: {}, solved: {}, badges: {}, konami: true, lastSeenVersion: '1.20.0' };
  const store = normalizeStore(old);
  assert.deepEqual(store.notes, {});
  assert.equal(store.konami, true);
  assert.deepEqual(parseBackup(JSON.stringify(old)).store.practiced, old.practiced);
});

test('missing or broken stored data falls back to an empty record', () => {
  assert.deepEqual(normalizeStore(null), emptyStore());
  assert.deepEqual(normalizeStore([1, 2]), emptyStore());
  assert.deepEqual(normalizeStore({ practiced: 'oops' }).practiced, {});
});

test('files that are not backups are refused with a helpful message', () => {
  assert.throws(() => parseBackup('not json'), /could not be read as JSON/);
  assert.throws(() => parseBackup('[]'), /not a progress backup/);
  assert.throws(() => parseBackup(JSON.stringify({ app: 'other', progress: sample })), /different app/);
  assert.throws(() => parseBackup(JSON.stringify({ app: 'ascendant', format: 99, progress: sample })), /newer version/);
  assert.throws(() => parseBackup(JSON.stringify({ hello: 'world' })), /nothing to load/);
});
