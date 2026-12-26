import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedData } from '../data/seedData';
import {
  computeAchievements,
  computeYearStats,
  filterItemsByYear,
  getItemTotalMinutes,
} from './analytics';

test('Year filtering returns the 4 curated seed items (2 books + 2 movies) in 2026', () => {
  const seed = createSeedData();
  assert.equal(seed.items.length, 4);
  assert.equal(seed.proposals.length, 0);

  const y2025 = filterItemsByYear(seed.items, 2025, 2026);
  const y2026 = filterItemsByYear(seed.items, 2026, 2026);

  assert.equal(y2025.filter((i) => i.status === 'completed').length, 0);
  assert.equal(y2026.filter((i) => i.status === 'completed').length, 4);
});

test('Seed data stats compute accurately for 2 books and 2 movies', () => {
  const seed = createSeedData();
  const stats2026 = computeYearStats(seed.items, 2026, 2026);
  assert.equal(stats2026.completedBooksCount, 2);
  assert.equal(stats2026.completedMoviesCount, 2);
  assert.equal(stats2026.completedGamesCount, 0);
  assert.equal(stats2026.totalPages, 696);
  assert.ok(stats2026.movieMinutes > 200);
  assert.ok(stats2026.avgRating >= 4.5);

  const badges = computeAchievements(seed.items, 2026);
  assert.equal(badges.length, 10);
  assert.ok(badges.find((b) => b.id === 'first-rose')?.unlocked);
  assert.ok(badges.find((b) => b.id === 'flamenco-five')?.unlocked);
  assert.ok(badges.find((b) => b.id === 'quote-collector')?.unlocked);
});

test('sumFromSessions overrides manual hours only when toggled on', () => {
  const seed = createSeedData();
  const sample = {
    ...seed.items[0],
    hours: 10,
    minutes: 0,
    sumFromSessions: false,
    sessions: [{ id: 'x', date: '2026-01-01', minutes: 45 }],
  };
  assert.equal(getItemTotalMinutes(sample), 600);
  assert.equal(getItemTotalMinutes({ ...sample, sumFromSessions: true }), 45);
});

test('Seed Harry Potter book and movie are bidirectionally linked', () => {
  const seed = createSeedData();
  const book = seed.items.find((i) => i.id === 'item_book_hp1');
  const movie = seed.items.find((i) => i.id === 'item_movie_hp1');
  assert.ok(book && movie);
  assert.equal(book.linkedItemId, movie.id);
  assert.equal(movie.linkedItemId, book.id);
});

