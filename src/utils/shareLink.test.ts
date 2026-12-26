import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedData } from '../data/seedData';
import { decodeSyncPayload, encodeSyncPayload, extractSyncToken, mergeAppData } from './shareLink';

test('Compact share link round-trips seed data and strips inline data URLs', async () => {
  const seed = createSeedData();
  seed.settings.kluskaPhoto = 'data:image/jpeg;base64,HUGEIMAGE';
  seed.items[0].memories = [{ id: 'm1', dataUrl: 'data:image/jpeg;base64,MEMPHOTO', caption: 'Test' }];

  const token = await encodeSyncPayload(seed, { includeMedia: false });
  assert.ok(token.startsWith('z.') || token.startsWith('r.'));

  const decoded = await decodeSyncPayload(`https://example.com/#sync=${token}`);
  assert.ok(decoded);
  assert.equal(decoded.items.length, seed.items.length);
  assert.equal(decoded.settings.kluskaPhoto, undefined);
  assert.equal(decoded.items[0].memories, undefined);
  assert.equal(decoded.items[0].linkedItemId, 'item_movie_hp1');
});

test('extractSyncToken supports full URL, hash fragment, and raw token', () => {
  assert.equal(extractSyncToken('https://app.test/#sync=z.abc123'), 'z.abc123');
  assert.equal(extractSyncToken('#sync=r.xyz789'), 'r.xyz789');
  assert.equal(extractSyncToken('z.direct'), 'z.direct');
  assert.equal(extractSyncToken('not-a-token'), null);
});

test('mergeAppData preserves local photos when compact incoming omits them and merges new items', () => {
  const local = createSeedData();
  local.settings.kluskaPhoto = 'data:image/jpeg;base64,LOCALPHOTO';
  const incoming = createSeedData();
  delete incoming.settings.kluskaPhoto;
  incoming.items = [
    ...incoming.items,
    {
      ...incoming.items[0],
      id: 'item_series_test',
      title: 'Opowieść podręcznej (Serial)',
      category: 'series',
      totalSeasons: 5,
      totalEpisodes: 56,
      currentEpisode: 12,
    },
  ];
  incoming.availableYears = [2024, 2026];

  const merged = mergeAppData(local, incoming);
  assert.equal(merged.items.length, 5);
  assert.equal(merged.settings.kluskaPhoto, 'data:image/jpeg;base64,LOCALPHOTO');
  assert.deepEqual(merged.availableYears, [2024, 2025, 2026, 2027]);
});
