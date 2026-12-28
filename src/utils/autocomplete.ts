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
}

const GENRE_MAP: Array<[RegExp, string]> = [
  [/dystop|utopi|handmaid|opowieść podręcznej|totalitar/i, 'Dystopia'],
  [/sci[\s-]?fi|science[\s-]?fiction|fantastyka naukowa|space opera|cyberpunk/i, 'Sci-Fi'],
  [/harry potter|fantasy|wizard|sorcer|fantastyk|baśn/i, 'Fantasy'],
  [/romance|romans|love story|miłość|komedia romantyczna/i, 'Romans'],
  [/thriller|suspense|dreszczowiec|kryminał|crime|detective|mystery|zagadk/i, 'Kryminał / Thriller'],
  [/horror|groza|ghost|supernatural/i, 'Groza'],
  [/history|historical|historycz|biography|biograf|memoir|wspomnien|reportaż/i, 'Historyczna / Literatura faktu'],
  [/classic|klasyk/i, 'Klasyka'],
  [/comedy|komedia|humo|satir|satyr/i, 'Komedia / Satyra'],
  [/drama|dramat|obyczaj|literary fiction/i, 'Obyczajowa / Dramat'],
  [/action|adventure|akcj|przygod/i, 'Przygodowa / Akcja'],
  [/animat|animacj|family|familijn|children|dzieci/i, 'Familijna / Animacja'],
  [/document|dokument/i, 'Dokument'],
  [/role[\s-]?playing|\brpg\b|fabularn/i, 'RPG'],
  [/strategy|strateg/i, 'Strategia'],
  [/platform|platformów/i, 'Platformowa'],
  [/cozy|indie|niezależn|relax|symulacj|simulation/i, 'Cozy / Niezależna'],
  [/puzzle|logiczn/i, 'Logiczna / Przygodowa'],
  [/music|muzycz/i, 'Muzyczna'],
  [/\bfiction\b/i, 'Obyczajowa / Dramat'],
];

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
  if (!first) return fallback;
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
  const m = String(text).match(/\b(19\d{2}|20\d{2})\b/);
  if (!m) return undefined;
  const y = Number(m[1]);
  return y >= 1900 && y <= 2100 ? y : undefined;
}

export function cleanWikiTitle(title: string): string {
  return title.replace(/\s*\((film|movie|video game|gra komputerowa|TV series|serial.*?|powieść|novel|book|książka)\)\s*$/i, '').trim();
}

export function parseGameExtractMetadata(extract?: string | null): {
  creator?: string;
  releaseYear?: number;
  genre?: string;
} {
  if (!extract) return {};
  const releaseYear = extractYear(extract);
  const genre = normalizeGenre([extract]);

  // Match English & Polish Wikipedia intro phrasing for game studio/developer
  const patterns = [
    /(?:developed|created)\s+by\s+([A-ZŻŹĆĄŚĘŁÓŃ][\w\s&.'’:-]{1,42}?)(?:,|\.| and | for | in | published| released|\()/i,
    /(?:stworzona|wyprodukowana|opracowana)\s+przez\s+(?:studio\s+)?([A-ZŻŹĆĄŚĘŁÓŃ][\w\s&.'’:-]{1,42}?)(?:,|\.| w | i | oraz | wydan|\()/i,
    /studio\s+([A-ZŻŹĆĄŚĘŁÓŃ][\w\s&.'’:-]{1,40}?)(?:,|\.| w | i | oraz |\()/i,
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
    /(?:directed|created)\s+by\s+([A-ZŻŹĆĄŚĘŁÓŃ][\w\s.'’:-]{2,40}?)(?:,|\.| and | starring| based|\()/i,
    /(?:w reżyserii|wyreżyserowany przez|stworzony przez)\s+([A-ZŻŹĆĄŚĘŁÓŃ][\w\s.'’:-]{2,40}?)(?:,|\.| z | na |\()/i,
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

async function searchBooks(query: string, signal?: AbortSignal): Promise<TitleSuggestion[]> {
  const suggestions: TitleSuggestion[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: TitleSuggestion) => {
    const key = `${item.title.toLowerCase()}__${item.creator.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    suggestions.push(item);
  };

  try {
    const data = await fetchJson(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=6&fields=key,title,author_name,first_publish_year,number_of_pages_median,subject,cover_i`,
      signal
    );
    if (Array.isArray(data?.docs)) {
      for (const doc of data.docs) {
        if (!doc?.title) continue;
        const creator = Array.isArray(doc.author_name) ? doc.author_name[0] : '';
        const genre = normalizeGenre(Array.isArray(doc.subject) ? doc.subject.slice(0, 8) : []);
        pushUnique({
          id: `ol_${doc.key || doc.cover_i || doc.title}`,
          title: String(doc.title).trim(),
          creator: creator || '',
          genre: genre || undefined,
          releaseYear: typeof doc.first_publish_year === 'number' ? doc.first_publish_year : undefined,
          pages: typeof doc.number_of_pages_median === 'number' && doc.number_of_pages_median > 0 ? doc.number_of_pages_median : undefined,
          coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : undefined,
          source: 'Open Library',
        });
      }
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError' && signal?.aborted) throw err;
  }

  if (suggestions.length >= 4) return suggestions.slice(0, 6);

  try {
    const gb = await fetchJson(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=6`,
      signal
    );
    if (Array.isArray(gb?.items)) {
      for (const vol of gb.items) {
        const info = vol?.volumeInfo;
        if (!info?.title) continue;
        const rawThumb: string | undefined = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail;
        const coverUrl = rawThumb
          ? rawThumb.replace(/^http:\/\//i, 'https://').replace(/zoom=1/i, 'zoom=2')
          : undefined;
        pushUnique({
          id: `gb_${vol.id}`,
          title: String(info.title).trim(),
          creator: Array.isArray(info.authors) ? info.authors[0] : '',
          genre: normalizeGenre(Array.isArray(info.categories) ? info.categories : []) || undefined,
          releaseYear: extractYear(info.publishedDate),
          pages: typeof info.pageCount === 'number' && info.pageCount > 0 ? info.pageCount : undefined,
          coverUrl,
          source: 'Google Books',
        });
      }
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError' && signal?.aborted) throw err;
  }

  return suggestions.slice(0, 6);
}

async function searchMovies(query: string, signal?: AbortSignal): Promise<TitleSuggestion[]> {
  const suggestions: TitleSuggestion[] = [];
  const seen = new Set<string>();

  try {
    const data = await fetchJson(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=movie&limit=6&country=pl`,
      signal
    );
    if (Array.isArray(data?.results)) {
      for (const r of data.results) {
        if (!r?.trackName) continue;
        const key = `${String(r.trackName).toLowerCase()}__${String(r.artistName || '').toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const dur = msToHoursMinutes(r.trackTimeMillis);
        const coverUrl =
          typeof r.artworkUrl100 === 'string'
            ? r.artworkUrl100.replace('100x100bb', '600x600bb').replace(/^http:\/\//i, 'https://')
            : undefined;
        suggestions.push({
          id: `itunes_${r.trackId}`,
          title: String(r.trackName).trim(),
          creator: String(r.artistName || '').trim(),
          genre: normalizeGenre([r.primaryGenreName]) || undefined,
          releaseYear: extractYear(r.releaseDate),
          hours: dur.hours,
          minutes: dur.minutes,
          coverUrl,
          source: 'iTunes',
        });
      }
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError' && signal?.aborted) throw err;
  }

  if (suggestions.length >= 3) return suggestions.slice(0, 6);

  const wiki = await searchWikipediaTitles(query, 'movie', signal);
  for (const w of wiki) {
    const key = w.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    suggestions.push(w);
  }
  return suggestions.slice(0, 6);
}

async function searchSeries(query: string, signal?: AbortSignal): Promise<TitleSuggestion[]> {
  const suggestions: TitleSuggestion[] = [];
  const seen = new Set<string>();

  try {
    const data = await fetchJson(
      `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`,
      signal
    );
    if (Array.isArray(data)) {
      for (const entry of data.slice(0, 6)) {
        const show = entry?.show;
        if (!show?.name) continue;
        const key = String(show.name).toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const platform = show.webChannel?.name || show.network?.name || undefined;
        const coverUrl = (show.image?.original || show.image?.medium || undefined)?.replace(/^http:\/\//i, 'https://');
        suggestions.push({
          id: `tvmaze_${show.id}`,
          tvMazeId: typeof show.id === 'number' ? show.id : undefined,
          title: String(show.name).trim(),
          creator: platform || '',
          platform: platform || undefined,
          genre: normalizeGenre(Array.isArray(show.genres) ? show.genres : []) || undefined,
          releaseYear: extractYear(show.premiered),
          coverUrl,
          source: 'TVMaze',
        });
      }
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError' && signal?.aborted) throw err;
  }

  if (suggestions.length >= 3) return suggestions.slice(0, 6);

  const wiki = await searchWikipediaTitles(query, 'series', signal);
  for (const w of wiki) {
    const key = w.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    suggestions.push(w);
  }
  return suggestions.slice(0, 6);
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
  mediaType: 'game' | 'movie' | 'series',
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
        : ' film';

  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    query + suffix
  )}&gsrlimit=4&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=640&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`;

  try {
    const data = await fetchJson(url, signal);
    const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
    const results: TitleSuggestion[] = [];
    for (const p of pages as any[]) {
      if (!p?.title) continue;
      const meta =
        mediaType === 'game'
          ? parseGameExtractMetadata(p.extract)
          : parseMovieOrSeriesExtractMetadata(p.extract);
      results.push({
        id: `wiki_${lang}_${p.pageid}`,
        title: cleanWikiTitle(String(p.title)),
        creator: meta.creator || '',
        genre: meta.genre,
        releaseYear: meta.releaseYear,
        coverUrl: p.thumbnail?.source,
        source: `Wikipedia ${lang.toUpperCase()}`,
      });
    }
    return results;
  } catch (err) {
    if ((err as Error)?.name === 'AbortError' && signal?.aborted) throw err;
    return [];
  }
}

async function searchWikipediaTitles(
  query: string,
  mediaType: 'game' | 'movie' | 'series',
  signal?: AbortSignal
): Promise<TitleSuggestion[]> {
  const [pl, en] = await Promise.all([
    searchWikipediaByLang(query, 'pl', mediaType, signal),
    searchWikipediaByLang(query, 'en', mediaType, signal),
  ]);
  const merged: TitleSuggestion[] = [];
  const seen = new Set<string>();
  for (const item of [...pl, ...en]) {
    const key = item.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }
  return merged.slice(0, 6);
}

export async function searchTitleSuggestions(
  query: string,
  category: Category,
  signal?: AbortSignal
): Promise<TitleSuggestion[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];
  if (isBookCategory(category)) return searchBooks(clean, signal);
  if (isMovieCategory(category)) return searchMovies(clean, signal);
  if (isSeriesCategory(category)) return searchSeries(clean, signal);
  return searchWikipediaTitles(clean, 'game', signal);
}
