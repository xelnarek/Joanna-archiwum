import type { Category, ProceduralPalette } from '../types';
import { isBookCategory, isMovieCategory, isSeriesCategory } from './formatters';

export interface CoverSearchCandidate {
  id: string;
  title: string;
  creator: string;
  coverUrl: string;
  source: string;
}

export const PROCEDURAL_PALETTES: Record<
  ProceduralPalette,
  { label: string; bg: string; bgEnd: string; accent: string; text: string }
> = {
  crimson: { label: 'Karmazyn flamenco', bg: '#841C31', bgEnd: '#4A101C', accent: '#E8C78E', text: '#FFFBF7' },
  terracotta: { label: 'Terakota z Sewilli', bg: '#B55A40', bgEnd: '#7A3523', accent: '#F2DEC2', text: '#FFF9F2' },
  sage: { label: 'Oliwkowa szałwia', bg: '#4E634D', bgEnd: '#2F402E', accent: '#E6D4B2', text: '#F8FAF6' },
  gold: { label: 'Złoto Andaluzji', bg: '#9D773E', bgEnd: '#684B20', accent: '#FDF3DF', text: '#FFFDF8' },
  indigo: { label: 'Nocne azulejo', bg: '#2A425E', bgEnd: '#19293D', accent: '#E6C792', text: '#F4F7FA' },
  plum: { label: 'Śliwkowy aksamit', bg: '#5B3448', bgEnd: '#351B28', accent: '#E4BDAA', text: '#FAF3F6' },
  ochre: { label: 'Ciepła ochra', bg: '#9A6338', bgEnd: '#663D1F', accent: '#F6E4C8', text: '#FFF9F1' },
  velvet: { label: 'Aksamitna noc', bg: '#261C20', bgEnd: '#150F12', accent: '#D4A373', text: '#F5ECE4' },
};

async function fetchJsonWithTimeout(url: string, timeoutMs = 6500): Promise<any> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

export async function searchBookCovers(query: string): Promise<CoverSearchCandidate[]> {
  const clean = query.trim();
  if (!clean) return [];
  const results: CoverSearchCandidate[] = [];

  // Primary: OpenLibrary Search API
  try {
    const data = await fetchJsonWithTimeout(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(clean)}&limit=6`
    );
    if (Array.isArray(data?.docs)) {
      for (const doc of data.docs) {
        if (!doc.cover_i) continue;
        results.push({
          id: `ol_${doc.cover_i}`,
          title: doc.title || clean,
          creator: Array.isArray(doc.author_name) ? doc.author_name[0] : 'Nieznany autor',
          coverUrl: `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`,
          source: 'OpenLibrary',
        });
      }
    }
  } catch {
    // fall through to Google Books
  }

  if (results.length >= 4) return results.slice(0, 6);

  // Fallback: Google Books API
  try {
    const gb = await fetchJsonWithTimeout(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(clean)}&maxResults=6`
    );
    if (Array.isArray(gb?.items)) {
      for (const vol of gb.items) {
        const info = vol.volumeInfo;
        const thumb: string | undefined = info?.imageLinks?.thumbnail || info?.imageLinks?.smallThumbnail;
        if (!thumb) continue;
        results.push({
          id: `gb_${vol.id}`,
          title: info.title || clean,
          creator: Array.isArray(info.authors) ? info.authors[0] : 'Nieznany autor',
          coverUrl: thumb.replace(/^http:\/\//i, 'https://').replace(/zoom=1/i, 'zoom=2'),
          source: 'Google Books',
        });
      }
    }
  } catch {
    // return whatever we got
  }

  return results.slice(0, 6);
}

async function searchWikipediaCovers(
  query: string,
  lang: 'en' | 'pl',
  mediaType: 'game' | 'movie' | 'series'
): Promise<CoverSearchCandidate[]> {
  const candidates: CoverSearchCandidate[] = [];
  const suffix =
    mediaType === 'movie'
      ? ' film'
      : mediaType === 'series'
        ? lang === 'en'
          ? ' TV series'
          : ' serial telewizyjny'
        : lang === 'en'
          ? ' video game'
          : ' gra komputerowa';
  try {
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      query + suffix
    )}&gsrlimit=4&prop=pageimages&piprop=thumbnail&pithumbsize=640&format=json&origin=*`;
    const data = await fetchJsonWithTimeout(url);
    const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
    for (const p of pages as any[]) {
      if (p?.thumbnail?.source) {
        candidates.push({
          id: `wiki_${lang}_${p.pageid}`,
          title: p.title || query,
          creator: lang === 'pl' ? 'Wikipedia PL' : 'Wikipedia EN',
          coverUrl: p.thumbnail.source,
          source: `Wikipedia (${lang.toUpperCase()})`,
        });
      }
    }
  } catch {
    // ignore network error gracefully
  }
  return candidates;
}

export async function searchCovers(query: string, category: Category): Promise<CoverSearchCandidate[]> {
  if (isBookCategory(category)) {
    return searchBookCovers(query);
  }
  const mediaType = isMovieCategory(category) ? 'movie' : isSeriesCategory(category) ? 'series' : 'game';
  const [en, pl] = await Promise.all([
    searchWikipediaCovers(query, 'en', mediaType),
    searchWikipediaCovers(query, 'pl', mediaType),
  ]);
  return [...en, ...pl].slice(0, 6);
}
