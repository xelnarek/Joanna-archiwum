import type { AchievementBadge, CatalogItem, YearFilter } from '../types';
import { isBookCategory, isGameCategory, isMovieCategory, isSeriesCategory, MONTHS_PL } from './formatters';

/**
 * Effective year of an item for year filtering.
 * Completed/abandoned/paused assign to endDate's year (fallback to item.year).
 */
export function getItemEffectiveYear(item: CatalogItem): number {
  if (
    (item.status === 'completed' || item.status === 'abandoned' || item.status === 'paused') &&
    item.endDate &&
    /^\d{4}/.test(item.endDate)
  ) {
    return Number(item.endDate.slice(0, 4));
  }
  return item.year;
}

/**
 * Filter rules:
 * - wishlist: shared across years, visible always
 * - completed/abandoned/paused: assigned to year from endDate (or item.year)
 * - in_progress: visible in the current default year (or item.year) and in 'all'
 */
export function filterItemsByYear(
  items: CatalogItem[],
  yearFilter: YearFilter,
  currentYear = 2026
): CatalogItem[] {
  if (yearFilter === 'all') return items;
  return items.filter((item) => {
    if (item.status === 'wishlist') return true;
    if (item.status === 'in_progress') {
      return item.year === yearFilter || yearFilter === currentYear;
    }
    return getItemEffectiveYear(item) === yearFilter;
  });
}

export function getItemTotalMinutes(item: CatalogItem): number {
  if (item.sumFromSessions && item.sessions.length > 0) {
    return item.sessions.reduce((sum, s) => sum + Math.max(0, s.minutes || 0), 0);
  }
  return Math.max(0, (item.hours || 0) * 60 + (item.minutes || 0));
}

export function getItemPagesRead(item: CatalogItem): number {
  if (!isBookCategory(item.category)) return 0;
  if (item.status === 'completed') return item.pages || 0;
  if (item.currentPage) return item.currentPage;
  if (item.pages && item.progressPercent) return Math.round((item.pages * item.progressPercent) / 100);
  return 0;
}

export function getProgressPercent(item: CatalogItem): number {
  if (item.status === 'completed') return 100;
  if (typeof item.progressPercent === 'number' && !Number.isNaN(item.progressPercent)) {
    return Math.min(100, Math.max(0, Math.round(item.progressPercent)));
  }
  if (item.pages && item.currentPage) {
    return Math.min(100, Math.max(0, Math.round((item.currentPage / item.pages) * 100)));
  }
  if (item.totalEpisodes && item.totalEpisodes > 0 && typeof item.currentEpisode === 'number') {
    return Math.min(100, Math.max(0, Math.round((item.currentEpisode / item.totalEpisodes) * 100)));
  }
  return 0;
}

export interface YearStatsSummary {
  totalMinutes: number;
  bookMinutes: number;
  movieMinutes: number;
  seriesMinutes: number;
  gameMinutes: number;
  completedCount: number;
  completedBooksCount: number;
  completedMoviesCount: number;
  completedSeriesCount: number;
  completedGamesCount: number;
  inProgressCount: number;
  wishlistCount: number;
  totalPages: number;
  avgRating: number;
  ratedCount: number;
  kluskaApprovedCount: number;
  readingSpeedPagesPerHour: number;
  streakDays: number;
  longestAdventure: CatalogItem | null;
  fastestEvening: CatalogItem | null;
  favoriteMonthIndex: number | null;
  favoriteMonthName: string;
  monthlyData: Array<{
    month: string;
    monthIndex: number;
    booksMinutes: number;
    moviesMinutes: number;
    seriesMinutes: number;
    gamesMinutes: number;
    booksHours: number;
    moviesHours: number;
    seriesHours: number;
    gamesHours: number;
    completedCount: number;
  }>;
}

export function calculateStreakDays(items: CatalogItem[], referenceDateIso?: string): number {
  const dateSet = new Set<string>();
  for (const item of items) {
    for (const s of item.sessions) {
      if (s.minutes > 0 && /^\d{4}-\d{2}-\d{2}/.test(s.date)) {
        dateSet.add(s.date.slice(0, 10));
      }
    }
  }
  if (dateSet.size === 0) return 0;

  const sorted = Array.from(dateSet).sort().reverse();
  const ref = referenceDateIso ? new Date(referenceDateIso + 'T12:00:00') : new Date(sorted[0] + 'T12:00:00');
  const todayStr = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}-${String(ref.getDate()).padStart(2, '0')}`;

  // If latest session is within 1 day of ref, count backwards from latest
  let startCursor = new Date((dateSet.has(todayStr) ? todayStr : sorted[0]) + 'T12:00:00');
  const diffFromRef = Math.round((ref.getTime() - startCursor.getTime()) / (1000 * 60 * 60 * 24));
  if (referenceDateIso && diffFromRef > 2) return 0;

  let streak = 0;
  while (true) {
    const key = `${startCursor.getFullYear()}-${String(startCursor.getMonth() + 1).padStart(2, '0')}-${String(
      startCursor.getDate()
    ).padStart(2, '0')}`;
    if (dateSet.has(key)) {
      streak += 1;
      startCursor.setDate(startCursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function computeYearStats(
  items: CatalogItem[],
  yearFilter: YearFilter,
  currentYear = 2026
): YearStatsSummary {
  const scoped = filterItemsByYear(items, yearFilter, currentYear);
  const completed = scoped.filter((i) => i.status === 'completed');
  const inProgress = scoped.filter((i) => i.status === 'in_progress');
  const wishlist = items.filter((i) => i.status === 'wishlist');

  let bookMinutes = 0;
  let movieMinutes = 0;
  let seriesMinutes = 0;
  let gameMinutes = 0;
  let totalPages = 0;
  let bookPagesMinutes = 0;
  let bookPagesForSpeed = 0;
  let ratingSum = 0;
  let ratedCount = 0;
  let kluskaApprovedCount = 0;

  for (const item of scoped) {
    if (item.status === 'wishlist') continue;
    const mins = getItemTotalMinutes(item);
    if (isBookCategory(item.category)) {
      bookMinutes += mins;
      const pages = getItemPagesRead(item);
      totalPages += pages;
      if (pages > 0 && mins > 0) {
        bookPagesForSpeed += pages;
        bookPagesMinutes += mins;
      }
    } else if (isMovieCategory(item.category)) {
      movieMinutes += mins;
    } else if (isSeriesCategory(item.category)) {
      seriesMinutes += mins;
    } else {
      gameMinutes += mins;
    }
    if (item.rating > 0) {
      ratingSum += item.rating;
      ratedCount += 1;
    }
    if (item.kluskaApproved && item.status === 'completed') {
      kluskaApprovedCount += 1;
    }
  }

  const completedBooks = completed.filter((i) => isBookCategory(i.category));
  const completedMovies = completed.filter((i) => isMovieCategory(i.category));
  const completedSeries = completed.filter((i) => isSeriesCategory(i.category));
  const completedGames = completed.filter((i) => isGameCategory(i.category));

  const monthlyData = MONTHS_PL.map((month, idx) => ({
    month: month.slice(0, 3),
    monthIndex: idx,
    booksMinutes: 0,
    moviesMinutes: 0,
    seriesMinutes: 0,
    gamesMinutes: 0,
    booksHours: 0,
    moviesHours: 0,
    seriesHours: 0,
    gamesHours: 0,
    completedCount: 0,
  }));

  // Distribute session minutes by month (matching year if not 'all')
  const itemsWithSessionsInYear = new Set<string>();
  for (const item of items) {
    if (item.status === 'wishlist') continue;
    for (const s of item.sessions) {
      if (!/^\d{4}-\d{2}/.test(s.date)) continue;
      const sy = Number(s.date.slice(0, 4));
      if (yearFilter !== 'all' && sy !== yearFilter) continue;
      const mIdx = Number(s.date.slice(5, 7)) - 1;
      if (mIdx >= 0 && mIdx < 12) {
        itemsWithSessionsInYear.add(item.id);
        if (isBookCategory(item.category)) monthlyData[mIdx].booksMinutes += s.minutes;
        else if (isMovieCategory(item.category)) monthlyData[mIdx].moviesMinutes += s.minutes;
        else if (isSeriesCategory(item.category)) monthlyData[mIdx].seriesMinutes += s.minutes;
        else monthlyData[mIdx].gamesMinutes += s.minutes;
      }
    }
  }

  // Fallback: completed items without sessions in the target year place hours in their endDate month
  for (const item of completed) {
    if (itemsWithSessionsInYear.has(item.id)) continue;
    const mIdx = item.endDate && /^\d{4}-\d{2}/.test(item.endDate) ? Number(item.endDate.slice(5, 7)) - 1 : -1;
    const mins = getItemTotalMinutes(item);
    if (mIdx >= 0 && mIdx < 12) {
      if (isBookCategory(item.category)) monthlyData[mIdx].booksMinutes += mins;
      else if (isMovieCategory(item.category)) monthlyData[mIdx].moviesMinutes += mins;
      else if (isSeriesCategory(item.category)) monthlyData[mIdx].seriesMinutes += mins;
      else monthlyData[mIdx].gamesMinutes += mins;
    }
  }

  for (const item of completed) {
    const mIdx = item.endDate && /^\d{4}-\d{2}/.test(item.endDate) ? Number(item.endDate.slice(5, 7)) - 1 : -1;
    if (mIdx >= 0 && mIdx < 12) monthlyData[mIdx].completedCount += 1;
  }

  let favoriteMonthIndex: number | null = null;
  let maxMonthMinutes = 0;
  for (const m of monthlyData) {
    m.booksHours = Math.round((m.booksMinutes / 60) * 10) / 10;
    m.moviesHours = Math.round((m.moviesMinutes / 60) * 10) / 10;
    m.seriesHours = Math.round((m.seriesMinutes / 60) * 10) / 10;
    m.gamesHours = Math.round((m.gamesMinutes / 60) * 10) / 10;
    const sum = m.booksMinutes + m.moviesMinutes + m.seriesMinutes + m.gamesMinutes;
    if (sum > maxMonthMinutes) {
      maxMonthMinutes = sum;
      favoriteMonthIndex = m.monthIndex;
    }
  }

  let longestAdventure: CatalogItem | null = null;
  let fastestEvening: CatalogItem | null = null;
  for (const item of completed) {
    const mins = getItemTotalMinutes(item);
    if (mins <= 0) continue;
    if (!longestAdventure || mins > getItemTotalMinutes(longestAdventure)) longestAdventure = item;
    if (!fastestEvening || mins < getItemTotalMinutes(fastestEvening)) fastestEvening = item;
  }

  const readingSpeedPagesPerHour =
    bookPagesMinutes > 0 ? Math.round((bookPagesForSpeed / (bookPagesMinutes / 60)) * 10) / 10 : 0;

  return {
    totalMinutes: bookMinutes + movieMinutes + seriesMinutes + gameMinutes,
    bookMinutes,
    movieMinutes,
    seriesMinutes,
    gameMinutes,
    completedCount: completed.length,
    completedBooksCount: completedBooks.length,
    completedMoviesCount: completedMovies.length,
    completedSeriesCount: completedSeries.length,
    completedGamesCount: completedGames.length,
    inProgressCount: inProgress.length,
    wishlistCount: wishlist.length,
    totalPages,
    avgRating: ratedCount > 0 ? Math.round((ratingSum / ratedCount) * 100) / 100 : 0,
    ratedCount,
    kluskaApprovedCount,
    readingSpeedPagesPerHour,
    streakDays: calculateStreakDays(items),
    longestAdventure,
    fastestEvening,
    favoriteMonthIndex,
    favoriteMonthName: favoriteMonthIndex !== null ? MONTHS_PL[favoriteMonthIndex] : '—',
    monthlyData,
  };
}

export function computeAchievements(items: CatalogItem[], yearFilter: YearFilter = 'all'): AchievementBadge[] {
  const scoped = filterItemsByYear(items, yearFilter);
  const completed = scoped.filter((i) => i.status === 'completed');
  const totalHours = Math.floor(
    scoped.filter((i) => i.status !== 'wishlist').reduce((sum, i) => sum + getItemTotalMinutes(i), 0) / 60
  );
  const withKluska = completed.filter((i) => i.kluskaApproved || i.companion === 'z Kluską').length;
  const perfectFive = completed.filter((i) => i.rating === 5).length;
  const genres = new Set(completed.map((i) => i.genre).filter(Boolean));
  const quotes = scoped.filter((i) => i.favoriteQuote && i.favoriteQuote.trim().length > 0).length;
  const cozyItems = completed.filter((i) =>
    i.moodTags.some((t) => /przytuln|ciepł|spokojn|cozy|relaks/i.test(t))
  ).length;
  const wishlistCount = items.filter((i) => i.status === 'wishlist').length;
  const streak = calculateStreakDays(items);
  const nightSessions = items.reduce(
    (sum, i) => sum + i.sessions.filter((s) => /noc|wieczór|późn|herbat/i.test(s.note || '')).length,
    0
  );

  return [
    {
      id: 'first-rose',
      title: 'Pierwsza Róża',
      description: 'Ukończ pierwszą książkę, film lub grę w swoim ogrodzie.',
      icon: 'rose',
      unlocked: completed.length >= 1,
      progressText: `${Math.min(completed.length, 1)} / 1`,
      color: '#841C31',
    },
    {
      id: 'with-kluska',
      title: 'Z Kluską u boku',
      description: 'Przeżyj co najmniej 3 opowieści z Certyfikatem Kluski.',
      icon: 'dog',
      unlocked: withKluska >= 3,
      progressText: `${Math.min(withKluska, 3)} / 3`,
      color: '#C0654A',
    },
    {
      id: 'flamenco-five',
      title: 'Gorące Flamenco',
      description: 'Przyznaj pełne 5 róż zachwycającemu tytułowi.',
      icon: 'flame',
      unlocked: perfectFive >= 1,
      progressText: `${Math.min(perfectFive, 1)} / 1`,
      color: '#B9314F',
    },
    {
      id: 'night-reader',
      title: 'Nocna Czytelniczka',
      description: 'Zapisz 3 wieczorne lub nocne sesje z notatką.',
      icon: 'moon',
      unlocked: nightSessions >= 3,
      progressText: `${Math.min(nightSessions, 3)} / 3`,
      color: '#5C4D7D',
    },
    {
      id: 'hundred-hours',
      title: 'Sto Godzin Opowieści',
      description: 'Zbierz 100 godzin z książkami, filmami i grami.',
      icon: 'clock',
      unlocked: totalHours >= 100,
      progressText: `${Math.min(totalHours, 100)} / 100 godz.`,
      color: '#A67B35',
    },
    {
      id: 'genre-traveler',
      title: 'Podróż po Gatunkach',
      description: 'Ukończ pozycje z co najmniej 4 różnych gatunków.',
      icon: 'compass',
      unlocked: genres.size >= 4,
      progressText: `${Math.min(genres.size, 4)} / 4`,
      color: '#4F6D7A',
    },
    {
      id: 'quote-collector',
      title: 'Kolekcjonerka Cytatów',
      description: 'Zachowaj 3 ulubione cytaty w swoim katalogu.',
      icon: 'quote',
      unlocked: quotes >= 3,
      progressText: `${Math.min(quotes, 3)} / 3`,
      color: '#8E4A49',
    },
    {
      id: 'olive-calm',
      title: 'Oliwkowy Spokój',
      description: 'Ukończ 2 ciepłe, przytulne lub relaksujące pozycje.',
      icon: 'olive',
      unlocked: cozyItems >= 2,
      progressText: `${Math.min(cozyItems, 2)} / 2`,
      color: '#3D5B47',
    },
    {
      id: 'seven-streak',
      title: 'Siedem Dni Passy',
      description: 'Czytaj lub graj przez 7 kolejnych dni z rzędu.',
      icon: 'streak',
      unlocked: streak >= 7,
      progressText: `${Math.min(streak, 7)} / 7 dni`,
      color: '#C0654A',
    },
    {
      id: 'kingdom-dreams',
      title: 'Królestwo Marzeń',
      description: 'Dodaj co najmniej 2 tytuły do swojej Listy marzeń.',
      icon: 'star',
      unlocked: wishlistCount >= 2,
      progressText: `${Math.min(wishlistCount, 2)} / 2`,
      color: '#B58B4C',
    },
  ];
}
