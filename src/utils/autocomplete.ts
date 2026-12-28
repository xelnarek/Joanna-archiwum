import type { Category } from '../types';
import { isBookCategory, isMovieCategory, isSeriesCategory } from './formatters';

export interface TitleSuggestion {
  id: string;
  title: string;
  creator: string;
  genre?: string;
  platform?: string;
  releaseYear?: number;
  pages?: number;
  hours?: number;
  minutes?: number;
  coverUrl?: string;
  source: string;
  tvMazeId?: number;
  /** Internal ranking metadata used only during merging */
  _lang?: 'pl' | 'en' | 'multi';
  _rank?: number;
}

const GENRE_MAP: Array<[RegExp, string]> = [
  [/dystop|utopi|handmaid|opowieść podręcznej|totalitar/i, 'Dystopia'],
  [/sci[\s-]?fi|science[\s-]?fiction|fantastyka naukowa|space opera|cyberpunk/i, 'Sci-Fi'],
  [/harry potter|fantasy|wizard|sorcer|fantastyk|baśn/i, 'Fantasy'],
  [/romance|romans|love story|miłość|komedia romantyczna/i, 'Romans'],
  [/thriller|suspense|dreszczowiec|kryminał|kryminaln|crime|detective|mystery|zagadk/i, 'Kryminał / Thriller'],
  [/horror|groza|ghost|supernatural/i, 'Groza'],
  [/history|historical|historycz|biography|biograf|memoir|wspomnien|reportaż/i, 'Historyczna / Literatura faktu'],
  [/classic|klasyk/i, 'Klasyka'],
  [/comedy|komedi|humo|satir|satyr/i, 'Komedia / Satyra'],
  [/drama|dramat|obyczaj|literary fiction|społeczno-obyczaj/i, 'Obyczajowa / Dramat'],
  [/action|adventure|akcj|przygod/i, 'Przygodowa / Akcja'],
  [/animat|animacj|family|familijn|children|dzieci/i, 'Familijna / Animacja'],
  [/document|dokument/i, 'Dokument'],
  [/roguelike|roguelite/i, 'Roguelike'],
  [/metroidvania/i, 'Metroidvania'],
  [/role[\s-]?playing|\brpg\b|komputerowa gra fabularn|gra fabularn|fabularna gra/i, 'RPG'],
  [/strategy|strateg/i, 'Strategia'],
  [/platformów|platform[\s-]?game|platformer/i, 'Platformowa'],
  [/\bcozy\b|\bindie game\b|\bindie\b|gra niezależn|niezależna gra|relax|symulacj|simulation|symulator|farming/i, 'Cozy / Niezależna'],
  [/puzzle|logiczn/i, 'Logiczna / Przygodowa'],
  [/music|muzycz/i, 'Muzyczna'],
  [/survival|przetrwan/i, 'Survival'],
  [/\bfiction\b/i, 'Obyczajowa / Dramat'],
];

const POLISH_CHAR_MAP: Record<string, string> = {
  ą: 'a',
  ć: 'c',
  ę: 'e',
  ł: 'l',
  ń: 'n',
  ó: 'o',
  ś: 's',
  ź: 'z',
  ż: 'z',
};

const SUGGESTION_CACHE = new Map<string, { ts: number; items: TitleSuggestion[] }>();
const CACHE_TTL_MS = 5 * 60 * 1000;
let googleBooksCooldownUntil = 0;
const GOOGLE_BOOKS_COOLDOWN_MS = 10 * 60 * 1000;

export function normalizeSearchKey(input: string): string {
  return input
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (ch) => POLISH_CHAR_MAP[ch] ?? ch)
    .replace(/[’'`´]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeGenre(rawGenres: Array<string | undefined | null>, fallback = ''): string {
  const cleanList = rawGenres.map((g) => g?.trim() || '').filter(Boolean);
  if (cleanList.length === 0) return fallback;
  // Prioritize the primary matching genre/subject in order rather than letting secondary tags override it
  for (const entry of cleanList) {
    for (const [pattern, plLabel] of GENRE_MAP) {
      if (pattern.test(entry)) return plLabel;
    }
  }
  const first = cleanList.find((g) => g.length > 1);
  if (!first || first.length > 42 || /[.!?]/.test(first)) return fallback;
  return first.charAt(0).toUpperCase() + first.slice(1);
}

export function msToHoursMinutes(ms?: number | null): { hours?: number; minutes?: number } {
  if (!ms || !Number.isFinite(ms) || ms <= 0) return {};
  const totalMinutes = Math.round(ms / 60000);
  if (totalMinutes <= 0) return {};
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}

export function summarizeTvMazeEpisodes(
  episodes: Array<{ season?: number | null; number?: number | null }>
): { totalSeasons?: number; totalEpisodes?: number } {
  if (!Array.isArray(episodes) || episodes.length === 0) return {};
  const seasons = new Set<number>();
  let count = 0;
  for (const ep of episodes) {
    if (typeof ep?.season === 'number' && ep.season > 0) seasons.add(ep.season);
    if (typeof ep?.number === 'number' && ep.number > 0) count += 1;
  }
  const totalEpisodes = count > 0 ? count : episodes.length;
  const totalSeasons = seasons.size > 0 ? seasons.size : undefined;
  return {
    ...(totalSeasons ? { totalSeasons } : {}),
    ...(totalEpisodes > 0 ? { totalEpisodes } : {}),
  };
}

export function extractYear(text?: string | null): number | undefined {
  if (!text) return undefined;
  const m = String(text).match(/\b(1[6-9]\d{2}|20\d{2})\b/);
  if (!m) return undefined;
  const y = Number(m[1]);
  return y >= 1600 && y <= 2100 ? y : undefined;
}

export function cleanWikiTitle(title: string): string {
  return title
    .replace(
      /\s*\((film|movie|video game|gra komputerowa|gra wideo|TV series|serial.*?|powieść|novel|book|książka|dodatek)\)\s*$/i,
      ''
    )
    .trim();
}

const PL_LETTER = 'A-Za-zÀ-ÖØ-öø-ÿŻŹĆĄŚĘŁÓŃżźćąśęłóń';

export function isPersonBiographyExtract(extract?: string | null): boolean {
  if (!extract) return false;
  const head = extract.slice(0, 260);
  if (/\(\s*(ur\.|born\s+(?:[A-Za-z]+\s+\d{1,2}|\d{1,2}\s+[A-Za-z]+)|[^)]{0,80}\bborn\s+\d)/i.test(head)) {
    return true;
  }
  if (/\bborn\s+\d{1,2}\s+[A-Za-z]+\s+\d{4}\b/i.test(head)) return true;
  if (
    /(polski|polska|amerykański|amerykańska|brytyjski|brytyjska|hiszpański|francuski)\s+(aktor|aktorka|reżyser|reżyserka|pisarz|pisarka|scenarzysta|tancerka|piosenkarz|piosenkarka|prezenterka|kompozytor)/i.test(
      head
    )
  ) {
    return true;
  }
  if (
    /\b(?:is|was)\s+(?:an?|the)\s+(?:[a-z]+(?:,\s*|\s+)){0,5}(actor|actress|director|author|writer|novelist|singer|filmmaker|screenwriter|cinematographer|composer|entrepreneur|producer)\b/i.test(
      head
    )
  ) {
    return true;
  }
  if (
    /\b(postać\s+fikcyjna|fikcyjna\s+postać|fictional\s+character|bohater\s+literacki)\b/i.test(head)
  ) {
    return true;
  }
  if (
    /\b(postać\s+fikcyjna|fikcyjna\s+postać|fictional\s+character|bohater\s+literacki)\b/i.test(head)
  ) {
    return true;
  }
  return false;
}

function isNonMediaArticleExtract(extract?: string | null, title?: string): boolean {
  const combined = `${title || ''} ${extract?.slice(0, 260) || ''}`;
  // Exclude award lists, ceremonies, and corporate/studio profiles
  if (
    /\b(award(?:s)?\s+for\s+best|film\s+awards|nagroda\s+filmowa|polskie\s+nagrody\s+filmowe|festiwal\s+filmowy|ceremony|edition\s+of\s+.*awards)\b/i.test(
      combined
    )
  ) {
    return true;
  }
  if (
    /\b(producent\s+gier|wydawca\s+(?:oraz\s+producent\s+)?gier|grupa\s+kapitałowa|spółka\s+zależna|video\s+game\s+developer|video\s+game\s+publisher|video\s+game\s+company|software\s+company|holdings?\s+company)\b/i.test(
      combined
    )
  ) {
    return true;
  }
  return false;
}

export function matchesWikiMediaType(
  extract: string | undefined | null,
  mediaType: 'book' | 'game' | 'movie' | 'series'
): boolean {
  if (!extract) return true;
  if (isPersonBiographyExtract(extract)) return false;
  if (isNonMediaArticleExtract(extract)) return false;
  const head = extract.slice(0, 260);
  if (mediaType === 'game') {
    return /(gra\s|gry\s|gier\s|gra,|dodatek|expansion|\bdlc\b|video game|action game|role-playing|platform|adventure game|strategy game|simulation game|roguelike|metroidvania|indie game)/i.test(
      head
    );
  }
  if (mediaType === 'movie') {
    return /(film|movies?|kinow|obraz|dramat|komedi|thriller|horror|animowan|dokument|directed by|w reżyserii|wyreżyserowany)/i.test(
      head
    );
  }
  if (mediaType === 'series') {
    return /(serial|series|sitcom|miniseries|miniserial|telenowela|telewizyj|streaming)/i.test(head);
  }
  return /(powieść|powieści|książk|book|novel|novella|opowiadan|zbiór opowiadań|reportaż|biografi|cykl książek|literatur|dramat)/i.test(
    head
  );
}

export function extractPlatformHint(extract?: string | null): string | undefined {
  if (!extract) return undefined;
  const found: string[] = [];
  const checks: Array<[RegExp, string]> = [
    [/nintendo switch/i, 'Nintendo Switch'],
    [/playstation 5|\bps5\b/i, 'PS5'],
    [/playstation 4|\bps4\b/i, 'PS4'],
    [/xbox series/i, 'Xbox Series'],
    [/xbox one/i, 'Xbox One'],
    [/microsoft windows|\bwindows\b|\bpc\b/i, 'PC'],
  ];
  for (const [re, label] of checks) {
    if (re.test(extract)) found.push(label);
  }
  if (found.length === 0) return undefined;
  return found.slice(0, 2).join(' / ');
}

export function parseGameExtractMetadata(extract?: string | null): {
  creator?: string;
  releaseYear?: number;
  genre?: string;
  platform?: string;
} {
  if (!extract) return {};
  const releaseYear = extractYear(extract);
  const genre = normalizeGenre([extract]);
  const platform = extractPlatformHint(extract);

  // Match English & Polish Wikipedia intro phrasing for game studio/developer
  const patterns = [
    new RegExp(
      `(?:developed|created)\\s+by\\s+(?:the\\s+(?:polish|american|british|japanese|spanish|swedish|french|canadian|belgian|indie|independent)\\s+studio\\s+)?([A-ZŻŹĆĄŚĘŁÓŃ][${PL_LETTER}0-9\\s&.'’:-]{1,42}?)(?:,|\\.| and | for | in | published| released|\\()`,
      'i'
    ),
    new RegExp(
      `(?:stworzona|wyprodukowana|opracowana|zaprojektowana)\\s+przez\\s+(?:(?:polskie|amerykańskie|japońskie|brytyjskie|hiszpańskie|niezależne|belgijskie|szwedzkie|kanadyjskie|francuskie)\\s+)?(?:studio\\s+)?([A-ZŻŹĆĄŚĘŁÓŃ][${PL_LETTER}0-9\\s&.'’:-]{1,42}?)(?:,|\\.| w | i | oraz | wydan| na |\\()`,
      'i'
    ),
    new RegExp(`studio\\s+([A-ZŻŹĆĄŚĘŁÓŃ][${PL_LETTER}0-9\\s&.'’:-]{1,40}?)(?:,|\\.| w | i | oraz | na |\\()`, 'i'),
  ];
  let creator: string | undefined;
  for (const re of patterns) {
    const match = extract.match(re);
    if (match?.[1]) {
      const cleaned = match[1].trim().replace(/\s+/g, ' ');
      if (cleaned.length >= 2 && cleaned.length <= 42) {
        creator = cleaned;
        break;
      }
    }
  }

  return {
    ...(creator ? { creator } : {}),
    ...(releaseYear ? { releaseYear } : {}),
    ...(genre ? { genre } : {}),
    ...(platform ? { platform } : {}),
  };
}

export function parseMovieOrSeriesExtractMetadata(extract?: string | null): {
  creator?: string;
  releaseYear?: number;
  genre?: string;
} {
  if (!extract) return {};
  const releaseYear = extractYear(extract);
  const genre = normalizeGenre([extract]);
  const patterns = [
    new RegExp(
      `(?:directed|created)\\s+by\\s+([A-ZŻŹĆĄŚĘŁÓŃ][${PL_LETTER}\\s.'’:-]{2,40}?)(?:,|\\.| and | starring| based|\\()`,
      'i'
    ),
    new RegExp(
      `(?:w reżyserii|wyreżyserowany przez|stworzony przez|reż\\.)\\s+([A-ZŻŹĆĄŚĘŁÓŃ][${PL_LETTER}\\s.'’:-]{2,40}?)(?:,|\\.| z | na | wyprodukowan| wg |\\()`,
      'i'
    ),
  ];
  let creator: string | undefined;
  for (const re of patterns) {
    const match = extract.match(re);
    if (match?.[1]) {
      creator = match[1].trim().replace(/\s+/g, ' ');
      break;
    }
  }
  return {
    ...(creator ? { creator } : {}),
    ...(releaseYear ? { releaseYear } : {}),
    ...(genre ? { genre } : {}),
  };
}

export function parseBookExtractMetadata(extract?: string | null): {
  creator?: string;
  releaseYear?: number;
  genre?: string;
} {
  if (!extract) return {};
  const releaseYear = extractYear(extract);
  const genre = normalizeGenre([extract]);
  const patterns = [
    new RegExp(
      `(?:written|authored)\\s+by\\s+([A-ZŻŹĆĄŚĘŁÓŃ][${PL_LETTER}\\s.'’:-]{2,44}?)(?:,|\\.| and | published| first|\\()`,
      'i'
    ),
    new RegExp(
      `(?:autorstwa|napisana przez)\\s+([A-ZŻŹĆĄŚĘŁÓŃ][${PL_LETTER}\\s.'’:-]{2,44}?)(?:,|\\.| wydan| z | opublikowan|\\()`,
      'i'
    ),
    new RegExp(
      `powieść(?:\\s+[${PL_LETTER}-]+){0,2}\\s+(?:(?:polskiego|polskiej|amerykańskiego|amerykańskiej|brytyjskiego|brytyjskiej|hiszpańskiego|francuskiego|niemieckiego|kanadyjskiego|kanadyjskiej|rosyjskiego)\\s+)?(?:pisarza|pisarki|autora|autorki)\\s+([A-ZŻŹĆĄŚĘŁÓŃ][${PL_LETTER}\\s.'’:-]{2,44}?)(?:,|\\.| wydan| z | opublikowan| która| który|\\()`,
      'i'
    ),
  ];
  let creator: string | undefined;
  for (const re of patterns) {
    const match = extract.match(re);
    if (match?.[1]) {
      creator = match[1].trim().replace(/\s+/g, ' ');
      break;
    }
  }
  return {
    ...(creator ? { creator } : {}),
    ...(releaseYear ? { releaseYear } : {}),
    ...(genre ? { genre } : {}),
  };
}

export function scoreSuggestion(item: TitleSuggestion, query: string): number {
  const qNorm = normalizeSearchKey(query);
  const tNorm = normalizeSearchKey(item.title);
  const qTokens = qNorm.split(' ').filter((tok) => tok.length > 0);
  const hasPolishDiacritics = /[ąćęłńóśźż]/i.test(query);

  let score = 0;

  if (tNorm === qNorm) score += 120;
  else if (tNorm.startsWith(qNorm)) score += 85;
  else if (qNorm.length >= 3 && tNorm.includes(qNorm)) score += 55;

  if (qTokens.length > 0) {
    const matched = qTokens.filter((tok) => tNorm.includes(tok)).length;
    score += Math.round((matched / qTokens.length) * 35);
    if (matched === qTokens.length && tNorm.length - qNorm.length <= 24) {
      score += 18;
    }
  }

  // Slight penalty for franchise/series overview pages when searching specific titles
  if (/\((seria|cykl|franchise|series)\)/i.test(item.title)) score -= 18;

  // Reward completeness of metadata
  if (item.coverUrl) score += 18;
  if (item.creator) score += 14;
  if (item.releaseYear) score += 8;
  if (item.genre) score += 8;
  if (item.pages) score += 8;
  if (item.hours !== undefined || item.minutes !== undefined) score += 10;
  if (item.platform) score += 6;

  // Respect original search rank when available
  if (typeof item._rank === 'number') {
    score += Math.max(0, 14 - item._rank * 3);
  }

  // Mild preference for Polish entries when the query uses Polish characters
  if (hasPolishDiacritics && item._lang === 'pl') score += 12;
  else if (item._lang === 'pl') score += 5;

  return score;
}

function pickBetterCreator(a: TitleSuggestion, b: TitleSuggestion): string {
  const aIsWikiPl = a.source === 'Wikipedia PL';
  const bIsWikiPl = b.source === 'Wikipedia PL';
  if (a.creator && !b.creator) return a.creator;
  if (b.creator && !a.creator) return b.creator;
  // Prefer nominative creator names from structured APIs / EN sources over Polish genitive text
  if (aIsWikiPl && !bIsWikiPl && b.creator) return b.creator;
  if (bIsWikiPl && !aIsWikiPl && a.creator) return a.creator;
  return a.creator || b.creator || '';
}

export function mergeAndRankSuggestions(
  items: TitleSuggestion[],
  query: string,
  limit = 7
): TitleSuggestion[] {
  const map = new Map<string, TitleSuggestion>();

  for (const item of items) {
    const key = normalizeSearchKey(cleanWikiTitle(item.title));
    if (!key) continue;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { ...item });
      continue;
    }

    const existingIsPrimary =
      existing.source === 'Open Library' ||
      existing.source === 'iTunes' ||
      existing.source === 'TVMaze';
    const incomingIsPrimary =
      item.source === 'Open Library' ||
      item.source === 'iTunes' ||
      item.source === 'TVMaze';

    const preferredTitle =
      existing._lang === 'pl' && item._lang !== 'pl'
        ? existing.title
        : item._lang === 'pl' && existing._lang !== 'pl'
          ? item.title
          : existingIsPrimary
            ? existing.title
            : incomingIsPrimary
              ? item.title
              : existing.title;

    map.set(key, {
      ...existing,
      id: existingIsPrimary ? existing.id : item.id,
      title: preferredTitle,
      creator: pickBetterCreator(existing, item),
      genre: existing.genre || item.genre,
      platform: existing.platform || item.platform,
      releaseYear: existing.releaseYear || item.releaseYear,
      pages: existing.pages || item.pages,
      hours: existing.hours !== undefined ? existing.hours : item.hours,
      minutes: existing.minutes !== undefined ? existing.minutes : item.minutes,
      coverUrl: existing.coverUrl || item.coverUrl,
      source: existingIsPrimary ? existing.source : incomingIsPrimary ? item.source : existing.source,
      tvMazeId: existing.tvMazeId || item.tvMazeId,
      _lang: existing._lang === 'pl' || item._lang === 'pl' ? 'pl' : existing._lang || item._lang,
      _rank: Math.min(existing._rank ?? 99, item._rank ?? 99),
    });
  }

  return Array.from(map.values())
    .sort((a, b) => scoreSuggestion(b, query) - scoreSuggestion(a, query))
    .slice(0, limit)
    .map(({ _lang: _ignoredLang, _rank: _ignoredRank, ...clean }) => clean);
}

async function fetchJson(url: string, signal?: AbortSignal, timeoutMs = 5500): Promise<any> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    globalThis.clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

async function searchOpenLibrary(query: string, signal?: AbortSignal): Promise<TitleSuggestion[]> {
  try {
    const data = await fetchJson(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=8&fields=key,title,author_name,first_publish_year,number_of_pages_median,subject,cover_i,language`,
      signal
    );
    if (!Array.isArray(data?.docs)) return [];
    const results: TitleSuggestion[] = [];
    for (let i = 0; i < data.docs.length; i += 1) {
      const doc = data.docs[i];
      if (!doc?.title) continue;
      const hasPol = Array.isArray(doc.language) && doc.language.includes('pol');
      const creator = Array.isArray(doc.author_name) ? doc.author_name[0] : '';
      const genre = normalizeGenre(Array.isArray(doc.subject) ? doc.subject.slice(0, 10) : []);
      results.push({
        id: `ol_${doc.key || doc.cover_i || doc.title}`,
        title: String(doc.title).trim(),
        creator: creator || '',
        genre: genre || undefined,
        releaseYear: typeof doc.first_publish_year === 'number' ? doc.first_publish_year : undefined,
        pages:
          typeof doc.number_of_pages_median === 'number' && doc.number_of_pages_median > 0
            ? doc.number_of_pages_median
            : undefined,
        coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : undefined,
        source: 'Open Library',
        _lang: hasPol ? 'pl' : 'multi',
        _rank: i + 1,
      });
    }
    return results;
  } catch (err) {
    if ((err as Error)?.name === 'AbortError' && signal?.aborted) throw err;
    return [];
  }
}

async function searchGoogleBooks(query: string, signal?: AbortSignal): Promise<TitleSuggestion[]> {
  if (Date.now() < googleBooksCooldownUntil) return [];
  try {
    const gb = await fetchJson(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=6&langRestrict=pl`,
      signal,
      4000
    );
    if (!Array.isArray(gb?.items)) return [];
    const results: TitleSuggestion[] = [];
    for (let i = 0; i < gb.items.length; i += 1) {
      const vol = gb.items[i];
      const info = vol?.volumeInfo;
      if (!info?.title) continue;
      const rawThumb: string | undefined = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail;
      const coverUrl = rawThumb
        ? rawThumb.replace(/^http:\/\//i, 'https://').replace(/zoom=1/i, 'zoom=2')
        : undefined;
      results.push({
        id: `gb_${vol.id}`,
        title: String(info.title).trim(),
        creator: Array.isArray(info.authors) ? info.authors[0] : '',
        genre: normalizeGenre(Array.isArray(info.categories) ? info.categories : []) || undefined,
        releaseYear: extractYear(info.publishedDate),
        pages: typeof info.pageCount === 'number' && info.pageCount > 0 ? info.pageCount : undefined,
        coverUrl,
        source: 'Google Books',
        _lang: info.language === 'pl' ? 'pl' : 'multi',
        _rank: i + 1,
      });
    }
    return results;
  } catch (err) {
    // Google Books frequently returns HTTP 429 on shared IPs — fail softly and cool down
    if ((err as Error)?.message?.includes('HTTP 429')) {
      googleBooksCooldownUntil = Date.now() + GOOGLE_BOOKS_COOLDOWN_MS;
    }
    if ((err as Error)?.name === 'AbortError' && signal?.aborted) throw err;
    return [];
  }
}

async function searchBooks(query: string, signal?: AbortSignal): Promise<TitleSuggestion[]> {
  const [ol, gb, wikiPl] = await Promise.all([
    searchOpenLibrary(query, signal),
    searchGoogleBooks(query, signal),
    searchWikipediaByLang(query, 'pl', 'book', signal),
  ]);
  return mergeAndRankSuggestions([...ol, ...gb, ...wikiPl], query, 7);
}

async function searchItunesMovies(
  query: string,
  country: 'pl' | 'us',
  signal?: AbortSignal
): Promise<TitleSuggestion[]> {
  try {
    const data = await fetchJson(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=movie&limit=6&country=${country}`,
      signal
    );
    if (!Array.isArray(data?.results)) return [];
    const results: TitleSuggestion[] = [];
    for (let i = 0; i < data.results.length; i += 1) {
      const r = data.results[i];
      if (!r?.trackName) continue;
      const dur = msToHoursMinutes(r.trackTimeMillis);
      const coverUrl =
        typeof r.artworkUrl100 === 'string'
          ? r.artworkUrl100.replace('100x100bb', '600x600bb').replace(/^http:\/\//i, 'https://')
          : undefined;
      results.push({
        id: `itunes_${country}_${r.trackId}`,
        title: String(r.trackName).trim(),
        creator: String(r.artistName || '').trim(),
        genre: normalizeGenre([r.primaryGenreName]) || undefined,
        releaseYear: extractYear(r.releaseDate),
        hours: dur.hours,
        minutes: dur.minutes,
        coverUrl,
        source: 'iTunes',
        _lang: country === 'pl' ? 'pl' : 'en',
        _rank: i + 1,
      });
    }
    return results;
  } catch (err) {
    if ((err as Error)?.name === 'AbortError' && signal?.aborted) throw err;
    return [];
  }
}

async function searchMovies(query: string, signal?: AbortSignal): Promise<TitleSuggestion[]> {
  const [itunesPl, wikiPl, wikiEn] = await Promise.all([
    searchItunesMovies(query, 'pl', signal),
    searchWikipediaByLang(query, 'pl', 'movie', signal),
    searchWikipediaByLang(query, 'en', 'movie', signal),
  ]);

  let combined = [...itunesPl, ...wikiPl, ...wikiEn];
  if (itunesPl.length === 0) {
    const itunesUs = await searchItunesMovies(query, 'us', signal);
    combined = [...combined, ...itunesUs];
  }

  return mergeAndRankSuggestions(combined, query, 7);
}

async function searchSeries(query: string, signal?: AbortSignal): Promise<TitleSuggestion[]> {
  const tvMazePromise = (async (): Promise<TitleSuggestion[]> => {
    try {
      const data = await fetchJson(
        `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`,
        signal
      );
      if (!Array.isArray(data)) return [];
      const results: TitleSuggestion[] = [];
      for (let i = 0; i < Math.min(6, data.length); i += 1) {
        const show = data[i]?.show;
        if (!show?.name) continue;
        const platform = show.webChannel?.name || show.network?.name || undefined;
        const coverUrl = (show.image?.original || show.image?.medium || undefined)?.replace(/^http:\/\//i, 'https://');
        results.push({
          id: `tvmaze_${show.id}`,
          tvMazeId: typeof show.id === 'number' ? show.id : undefined,
          title: String(show.name).trim(),
          creator: platform || '',
          platform: platform || undefined,
          genre: normalizeGenre(Array.isArray(show.genres) ? show.genres : []) || undefined,
          releaseYear: extractYear(show.premiered),
          coverUrl,
          source: 'TVMaze',
          _lang: 'en',
          _rank: i + 1,
        });
      }
      return results;
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' && signal?.aborted) throw err;
      return [];
    }
  })();

  const [tvmaze, wikiPl] = await Promise.all([
    tvMazePromise,
    searchWikipediaByLang(query, 'pl', 'series', signal),
  ]);
  return mergeAndRankSuggestions([...tvmaze, ...wikiPl], query, 7);
}

export async function fetchTvMazeSeriesDetails(
  tvMazeId: number,
  signal?: AbortSignal
): Promise<{ totalSeasons?: number; totalEpisodes?: number }> {
  try {
    const episodes = await fetchJson(`https://api.tvmaze.com/shows/${tvMazeId}/episodes`, signal, 4500);
    return summarizeTvMazeEpisodes(episodes);
  } catch {
    return {};
  }
}

async function searchWikipediaByLang(
  query: string,
  lang: 'pl' | 'en',
  mediaType: 'book' | 'game' | 'movie' | 'series',
  signal?: AbortSignal
): Promise<TitleSuggestion[]> {
  const suffix =
    mediaType === 'game'
      ? lang === 'pl'
        ? ' gra komputerowa'
        : ' video game'
      : mediaType === 'series'
        ? lang === 'pl'
          ? ' serial'
          : ' TV series'
        : mediaType === 'book'
          ? lang === 'pl'
            ? ' powieść'
            : ' novel'
          : ' film';

  const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    query + suffix
  )}&gsrlimit=6&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=640&exintro=1&explaintext=1&exsentences=3&format=json&origin=*`;

  // Polish CirrusSearch is diacritic-strict when combined with a suffix; prefixsearch resolves ASCII Polish titles (e.g., "dzien swira" -> "Dzień świra")
  const prefixUrl =
    lang === 'pl'
      ? `https://pl.wikipedia.org/w/api.php?action=query&generator=prefixsearch&gpssearch=${encodeURIComponent(
          query
        )}&gpslimit=5&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=640&exintro=1&explaintext=1&exsentences=3&format=json&origin=*`
      : null;

  try {
    const [searchData, prefixData] = await Promise.all([
      fetchJson(searchUrl, signal).catch((err) => {
        if ((err as Error)?.name === 'AbortError' && signal?.aborted) throw err;
        return null;
      }),
      prefixUrl
        ? fetchJson(prefixUrl, signal).catch((err) => {
            if ((err as Error)?.name === 'AbortError' && signal?.aborted) throw err;
            return null;
          })
        : Promise.resolve(null),
    ]);

    const seenPageIds = new Set<number>();
    const pages: any[] = [];
    for (const src of [prefixData, searchData]) {
      const list = (src?.query?.pages ? Object.values(src.query.pages) : []) as any[];
      list.sort((a, b) => (a?.index ?? 99) - (b?.index ?? 99));
      for (const p of list) {
        if (!p?.title || seenPageIds.has(p.pageid)) continue;
        seenPageIds.add(p.pageid);
        pages.push(p);
      }
    }

    const results: TitleSuggestion[] = [];
    for (let i = 0; i < pages.length; i += 1) {
      const p = pages[i];
      if (!p?.title) continue;
      const rawTitle = String(p.title);
      if (/\((postać|character|fikcyjna postać|fictional character|opera)\)\s*$/i.test(rawTitle)) continue;
      if (isNonMediaArticleExtract(p.extract, rawTitle)) continue;
      if (!matchesWikiMediaType(p.extract, mediaType)) continue;
      const meta =
        mediaType === 'game'
          ? parseGameExtractMetadata(p.extract)
          : mediaType === 'book'
            ? parseBookExtractMetadata(p.extract)
            : parseMovieOrSeriesExtractMetadata(p.extract);
      const platform = 'platform' in meta && typeof meta.platform === 'string' ? meta.platform : undefined;
      results.push({
        id: `wiki_${lang}_${p.pageid}`,
        title: cleanWikiTitle(rawTitle),
        creator: meta.creator || '',
        genre: meta.genre,
        platform,
        releaseYear: meta.releaseYear,
        coverUrl: p.thumbnail?.source,
        source: `Wikipedia ${lang.toUpperCase()}`,
        _lang: lang,
        _rank: i + 1,
      });
    }
    return results;
  } catch (err) {
    if ((err as Error)?.name === 'AbortError' && signal?.aborted) throw err;
    return [];
  }
}

async function searchGames(query: string, signal?: AbortSignal): Promise<TitleSuggestion[]> {
  const [pl, en] = await Promise.all([
    searchWikipediaByLang(query, 'pl', 'game', signal),
    searchWikipediaByLang(query, 'en', 'game', signal),
  ]);
  return mergeAndRankSuggestions([...pl, ...en], query, 7);
}

export async function searchTitleSuggestions(
  query: string,
  category: Category,
  signal?: AbortSignal
): Promise<TitleSuggestion[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const bucket = isBookCategory(category)
    ? 'book'
    : isMovieCategory(category)
      ? 'movie'
      : isSeriesCategory(category)
        ? 'series'
        : 'game';
  const cacheKey = `${bucket}::${normalizeSearchKey(clean)}`;
  const cached = SUGGESTION_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.items;
  }

  let results: TitleSuggestion[];
  if (bucket === 'book') results = await searchBooks(clean, signal);
  else if (bucket === 'movie') results = await searchMovies(clean, signal);
  else if (bucket === 'series') results = await searchSeries(clean, signal);
  else results = await searchGames(clean, signal);

  if (results.length > 0 && !signal?.aborted) {
    SUGGESTION_CACHE.set(cacheKey, { ts: Date.now(), items: results });
  }
  return results;
}
