import type { Category, ItemStatus, WishlistPriority } from '../types';

/**
 * Correct Polish numeral declension (odmiana liczebników).
 * Example: pluralizePl(1, 'książka', 'książki', 'książek') -> '1 książka'
 */
export function pluralizePl(count: number, singular: string, paucal: string, plural: string): string {
  const n = Math.abs(Math.floor(count));
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  if (n === 1) return `${count} ${singular}`;
  if (lastDigit >= 2 && lastDigit <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) {
    return `${count} ${paucal}`;
  }
  return `${count} ${plural}`;
}

export function pluralWordPl(count: number, singular: string, paucal: string, plural: string): string {
  const n = Math.abs(Math.floor(count));
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  if (n === 1) return singular;
  if (lastDigit >= 2 && lastDigit <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) {
    return paucal;
  }
  return plural;
}

export const formatBooksCount = (n: number) => pluralizePl(n, 'książka', 'książki', 'książek');
export const formatMoviesCount = (n: number) => pluralizePl(n, 'film', 'filmy', 'filmów');
export const formatSeriesCount = (n: number) => pluralizePl(n, 'serial', 'seriale', 'seriali');
export const formatEpisodesCount = (n: number) => pluralizePl(n, 'odcinek', 'odcinki', 'odcinków');
export const formatGamesCount = (n: number) => pluralizePl(n, 'gra', 'gry', 'gier');
export const formatHoursCount = (n: number) => pluralizePl(n, 'godzina', 'godziny', 'godzin');
export const formatMinutesCount = (n: number) => pluralizePl(n, 'minuta', 'minuty', 'minut');
export const formatRosesCount = (n: number) => {
  if (!Number.isInteger(n)) return `${n.toFixed(1).replace('.', ',')} róży`;
  return pluralizePl(n, 'róża', 'róże', 'róż');
};
export const formatDaysCount = (n: number) => pluralizePl(n, 'dzień', 'dni', 'dni');
export const formatPagesCount = (n: number) => pluralizePl(n, 'strona', 'strony', 'stron');
export const formatTitlesCount = (n: number) => pluralizePl(n, 'tytuł', 'tytuły', 'tytułów');
export const formatSessionsCount = (n: number) => pluralizePl(n, 'sesja', 'sesje', 'sesji');
export const formatProposalsCount = (n: number) => pluralizePl(n, 'propozycja', 'propozycje', 'propozycji');

export function formatDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} godz.`;
  return `${h} godz. ${m} min`;
}

export function formatDurationShort(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatRatingPl(rating: number): string {
  if (rating <= 0) return 'Bez oceny';
  return rating.toFixed(rating % 1 === 0 ? 0 : 1).replace('.', ',');
}

export const MONTHS_PL = [
  'Styczeń',
  'Luty',
  'Marzec',
  'Kwiecień',
  'Maj',
  'Czerwiec',
  'Lipiec',
  'Sierpień',
  'Wrzesień',
  'Październik',
  'Listopad',
  'Grudzień',
];

export const MONTHS_PL_GENITIVE = [
  'stycznia',
  'lutego',
  'marca',
  'kwietnia',
  'maja',
  'czerwca',
  'lipca',
  'sierpnia',
  'września',
  'października',
  'listopada',
  'grudnia',
];

export const MONTHS_PL_SHORT = ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'];

export function formatDatePl(iso?: string): string {
  if (!iso) return '—';
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return iso;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11) return iso;
  return `${day} ${MONTHS_PL_GENITIVE[month]} ${year}`;
}

export function daysBetweenInclusive(startDate?: string, endDate?: string): number | null {
  if (!startDate || !endDate) return null;
  const s = new Date(startDate + 'T12:00:00');
  const e = new Date(endDate + 'T12:00:00');
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return null;
  const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
  if (diff < 0) return null;
  return diff + 1;
}

export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCategoryLabel(category: Category): string {
  switch (category) {
    case 'book':
      return 'Książka';
    case 'ebook':
      return 'E-book';
    case 'audiobook':
      return 'Audiobook';
    case 'movie':
      return 'Film';
    case 'series':
      return 'Serial';
    case 'game':
      return 'Gra';
    case 'dlc':
      return 'DLC / Dodatek';
  }
}

export function getStatusLabel(status: ItemStatus): string {
  switch (status) {
    case 'completed':
      return 'Ukończona';
    case 'in_progress':
      return 'W trakcie';
    case 'wishlist':
      return 'Lista marzeń';
    case 'paused':
      return 'Wstrzymana';
    case 'abandoned':
      return 'Porzucona';
  }
}

export function getPriorityLabel(priority?: WishlistPriority): string {
  switch (priority) {
    case 'high':
      return 'Koniecznie wkrótce';
    case 'medium':
      return 'Kiedyś';
    case 'low':
      return 'Pomysł na prezent';
    default:
      return 'Kiedyś';
  }
}

export function isBookCategory(category: Category): boolean {
  return category === 'book' || category === 'ebook' || category === 'audiobook';
}

export function isMovieCategory(category: Category): boolean {
  return category === 'movie';
}

export function isSeriesCategory(category: Category): boolean {
  return category === 'series';
}

export function isGameCategory(category: Category): boolean {
  return category === 'game' || category === 'dlc';
}

/**
 * Formats height of a book stack assuming ~0.072mm per page (avg 2.2cm per 300 pages).
 */
export function calculateBookTowerCm(totalPages: number): number {
  return Math.round(totalPages * 0.072 * 10) / 10;
}

export function getNameGenitive(name: string): string {
  const n = name.trim();
  if (!n) return 'Kluski';
  if (/^kluska$/i.test(n)) return 'Kluski';
  if (/^joanna$/i.test(n)) return 'Joanny';
  if (/ka$/i.test(n)) return n.slice(0, -1) + 'i';
  if (/a$/i.test(n)) return n.slice(0, -1) + 'y';
  return n;
}

export function getNameDative(name: string): string {
  const n = name.trim();
  if (!n) return 'Klusce';
  if (/^kluska$/i.test(n)) return 'Klusce';
  if (/^joanna$/i.test(n)) return 'Joannie';
  return n;
}

export function getNameInstrumental(name: string): string {
  const n = name.trim();
  if (!n) return 'Kluską';
  if (/^kluska$/i.test(n)) return 'Kluską';
  if (/^joanna$/i.test(n)) return 'Joanną';
  if (/a$/i.test(n)) return n.slice(0, -1) + 'ą';
  return n;
}

export function getNameAccusative(name: string): string {
  const n = name.trim();
  if (!n) return 'Kluskę';
  if (/^kluska$/i.test(n)) return 'Kluskę';
  if (/^joanna$/i.test(n)) return 'Joannę';
  if (/a$/i.test(n)) return n.slice(0, -1) + 'ę';
  return n;
}

export function formatTowerComparison(cm: number, kluskaName = 'Kluska'): string {
  if (cm <= 0) return 'Wieża dopiero czeka na pierwszą książkę.';
  const kluskaGen = getNameGenitive(kluskaName);
  const kluskaHeight = 28; // average cozy small dog height in cm
  if (cm < 12) return `Około ${cm.toFixed(1).replace('.', ',')} cm — tyle co gruby album z Sewilli.`;
  const ratio = cm / kluskaHeight;
  if (ratio < 0.9) return `${cm.toFixed(1).replace('.', ',')} cm — już prawie po łapki ${kluskaGen}!`;
  if (ratio < 1.3) return `${cm.toFixed(1).replace('.', ',')} cm — niemal tyle, co wzrost ${kluskaGen}!`;
  return `${cm.toFixed(1).replace('.', ',')} cm — czyli ${ratio.toFixed(1).replace('.', ',')}× wzrost ${kluskaGen}!`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
