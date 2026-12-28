import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cleanWikiTitle,
  extractYear,
  msToHoursMinutes,
  normalizeGenre,
  parseGameExtractMetadata,
  summarizeTvMazeEpisodes,
} from './autocomplete.ts';

test('normalizeGenre maps English and Polish genres to clean Polish labels', () => {
  assert.equal(normalizeGenre(['Fantasy', 'Adventure']), 'Fantasy');
  assert.equal(normalizeGenre(['Science Fiction']), 'Sci-Fi');
  assert.equal(normalizeGenre(['Science fiction', 'Fantasy', 'Magic']), 'Sci-Fi');
  assert.equal(normalizeGenre(['Crime', 'Mystery']), 'Kryminał / Thriller');
  assert.equal(normalizeGenre(['Historical fiction']), 'Historyczna / Literatura faktu');
  assert.equal(normalizeGenre(['Comedy']), 'Komedia / Satyra');
  assert.equal(normalizeGenre(['Indie']), 'Cozy / Niezależna');
  assert.equal(normalizeGenre(['Visual Essay']), 'Visual Essay');
  assert.equal(normalizeGenre([]), '');
});

test('msToHoursMinutes converts iTunes trackTimeMillis cleanly', () => {
  assert.deepEqual(msToHoursMinutes(9120000), { hours: 2, minutes: 32 });
  assert.deepEqual(msToHoursMinutes(5400000), { hours: 1, minutes: 30 });
  assert.deepEqual(msToHoursMinutes(undefined), {});
  assert.deepEqual(msToHoursMinutes(0), {});
});

test('summarizeTvMazeEpisodes counts distinct seasons and numbered episodes', () => {
  const res = summarizeTvMazeEpisodes([
    { season: 1, number: 1 },
    { season: 1, number: 2 },
    { season: 2, number: 1 },
    { season: 2, number: 2 },
    { season: 3, number: 1 },
  ]);
  assert.deepEqual(res, { totalSeasons: 3, totalEpisodes: 5 });
  assert.deepEqual(summarizeTvMazeEpisodes([]), {});
});

test('parseGameExtractMetadata extracts studio, year and genre hints from Wikipedia intros', () => {
  const en = parseGameExtractMetadata(
    'Gris is a platform-adventure game developed by Nomada Studio and published by Devolver Digital in 2018.'
  );
  assert.equal(en.creator, 'Nomada Studio');
  assert.equal(en.releaseYear, 2018);
  assert.equal(en.genre, 'Przygodowa / Akcja');

  const pl = parseGameExtractMetadata(
    'Wiedźmin 3: Dziki Gon – fabularna gra akcji stworzona przez CD Projekt Red w 2015 roku.'
  );
  assert.equal(pl.creator, 'CD Projekt Red');
  assert.equal(pl.releaseYear, 2015);
  assert.equal(pl.genre, 'Przygodowa / Akcja');
});

test('cleanWikiTitle and extractYear normalize Wikipedia titles and dates', () => {
  assert.equal(cleanWikiTitle('Dune (2021 film)'), 'Dune (2021 film)');
  assert.equal(cleanWikiTitle('Gris (video game)'), 'Gris');
  assert.equal(cleanWikiTitle('Wiedźmin (serial telewizyjny)'), 'Wiedźmin');
  assert.equal(extractYear('2001-11-16T08:00:00Z'), 2001);
  assert.equal(extractYear('brak daty'), undefined);
});
