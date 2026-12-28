import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBookTowerCm,
  daysBetweenInclusive,
  formatBooksCount,
  formatDaysCount,
  formatEpisodesCount,
  formatGamesCount,
  formatHoursCount,
  formatMoviesCount,
  formatRosesCount,
  formatSeriesCount,
  getNameAccusative,
} from './formatters';

test('Polish numeral declension works accurately', () => {
  assert.equal(formatBooksCount(1), '1 książka');
  assert.equal(formatBooksCount(2), '2 książki');
  assert.equal(formatBooksCount(4), '4 książki');
  assert.equal(formatBooksCount(5), '5 książek');
  assert.equal(formatBooksCount(12), '12 książek');
  assert.equal(formatBooksCount(22), '22 książki');

  assert.equal(formatMoviesCount(1), '1 film');
  assert.equal(formatMoviesCount(2), '2 filmy');
  assert.equal(formatMoviesCount(5), '5 filmów');

  assert.equal(formatSeriesCount(1), '1 serial');
  assert.equal(formatSeriesCount(2), '2 seriale');
  assert.equal(formatSeriesCount(5), '5 seriali');

  assert.equal(formatEpisodesCount(1), '1 odcinek');
  assert.equal(formatEpisodesCount(3), '3 odcinki');
  assert.equal(formatEpisodesCount(10), '10 odcinków');

  assert.equal(formatGamesCount(1), '1 gra');
  assert.equal(formatGamesCount(3), '3 gry');
  assert.equal(formatGamesCount(5), '5 gier');

  assert.equal(formatHoursCount(1), '1 godzina');
  assert.equal(formatHoursCount(2), '2 godziny');
  assert.equal(formatHoursCount(5), '5 godzin');

  assert.equal(formatRosesCount(1), '1 róża');
  assert.equal(formatRosesCount(2), '2 róże');
  assert.equal(formatRosesCount(5), '5 róż');
  assert.equal(formatRosesCount(4.5), '4,5 róży');

  assert.equal(formatDaysCount(1), '1 dzień');
  assert.equal(formatDaysCount(2), '2 dni');
  assert.equal(formatDaysCount(7), '7 dni');
});

test('Date span and book tower calculations are exact', () => {
  assert.equal(daysBetweenInclusive('2026-01-01', '2026-01-01'), 1);
  assert.equal(daysBetweenInclusive('2026-01-01', '2026-01-07'), 7);
  assert.equal(daysBetweenInclusive('2026-02-10', '2026-02-01'), null);
  assert.equal(calculateBookTowerCm(1000), 72);
  assert.equal(getNameAccusative('Kluska'), 'Kluskę');
  assert.equal(getNameAccusative('Joanna'), 'Joannę');
  assert.equal(getNameAccusative('Luna'), 'Lunę');
  assert.equal(getNameAccusative('Karmel'), 'Karmel');
});
