import type { AppData } from '../types';
import { createSeedData } from '../data/seedData';

export const STORAGE_KEY = 'ogrod_opowiesci_joanny_v3';
const LEGACY_STORAGE_KEY = 'ogrod_opowiesci_joanny_v2';
const ESTIMATED_LIMIT_BYTES = 5 * 1024 * 1024; // ~5 MB typical localStorage budget

export interface SaveResult {
  ok: boolean;
  quotaExceeded?: boolean;
  message?: string;
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    const seed = createSeedData();
    if (!parsed || !Array.isArray(parsed.items)) return seed;

    const hasHpBook = parsed.items.some((i) => i.id === 'item_book_hp1');
    const hasHpMovie = parsed.items.some((i) => i.id === 'item_movie_hp1');
    const items = parsed.items.map((item) => {
      if (hasHpBook && hasHpMovie && item.id === 'item_book_hp1' && !item.linkedItemId) {
        return { ...item, linkedItemId: 'item_movie_hp1' };
      }
      if (hasHpBook && hasHpMovie && item.id === 'item_movie_hp1' && !item.linkedItemId) {
        return { ...item, linkedItemId: 'item_book_hp1' };
      }
      return item;
    });

    return {
      version: Math.max(parsed.version ?? seed.version, seed.version),
      items,
      yearBooks: parsed.yearBooks ?? seed.yearBooks,
      proposals: Array.isArray(parsed.proposals) ? parsed.proposals : seed.proposals,
      yearlyGoals: parsed.yearlyGoals ?? seed.yearlyGoals,
      availableYears:
        Array.isArray(parsed.availableYears) && parsed.availableYears.length > 0
          ? Array.from(new Set(parsed.availableYears)).sort((a, b) => a - b)
          : seed.availableYears,
      settings: {
        ...seed.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createSeedData();
  }
}

export function saveAppData(data: AppData): SaveResult {
  try {
    const serialized = JSON.stringify(data);
    localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED' || err.code === 22);
    if (isQuota) {
      return {
        ok: false,
        quotaExceeded: true,
        message:
          'Pamięć przeglądarki jest pełna! Usuń część zdjęć lub użyj przycisku „Optymalizuj miniatury” w Ustawieniach.',
      };
    }
    return {
      ok: false,
      message: 'Nie udało się zapisać danych w przeglądarce.',
    };
  }
}

export function getStorageUsage(): { usedBytes: number; usedKB: number; percent: number } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || '';
    const usedBytes = new Blob([raw]).size;
    return {
      usedBytes,
      usedKB: Math.round((usedBytes / 1024) * 10) / 10,
      percent: Math.min(100, Math.round((usedBytes / ESTIMATED_LIMIT_BYTES) * 1000) / 10),
    };
  } catch {
    return { usedBytes: 0, usedKB: 0, percent: 0 };
  }
}

export function compressImageFile(file: File, maxDimension = 360, quality = 0.68): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Nie udało się odczytać pliku obrazu.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Nieprawidłowy format obrazu.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Brak wsparcia Canvas w przeglądarce.'));
          return;
        }
        ctx.fillStyle = '#FBF6F0';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function recompressDataUrl(dataUrl: string, maxDimension = 300, quality = 0.58): Promise<string> {
  return new Promise((resolve) => {
    if (!dataUrl.startsWith('data:image/')) {
      resolve(dataUrl);
      return;
    }
    const img = new Image();
    img.onerror = () => resolve(dataUrl);
    img.onload = () => {
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.src = dataUrl;
  });
}

export function exportJsonDownload(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportCsvDownload(filename: string, data: AppData): void {
  const headers = [
    'Tytuł',
    'Autor / Twórca',
    'Kategoria',
    'Status',
    'Rok',
    'Data startu',
    'Data końca',
    'Godziny',
    'Minuty',
    'Strony',
    'Platforma',
    'Gatunek',
    'Ocena',
    'Certyfikat Kluski',
    'Perła Roku',
    'Towarzysz',
    'Tagi nastroju',
    'Cytat',
    'Recenzja',
    'Notatka',
  ];

  const escape = (v: unknown) => {
    const str = String(v ?? '').replace(/\r?\n/g, ' ');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = data.items.map((item) => [
    item.title,
    item.creator,
    item.category,
    item.status,
    item.year,
    item.startDate || '',
    item.endDate || '',
    item.hours,
    item.minutes,
    item.pages || '',
    item.platform,
    item.genre,
    item.rating,
    item.kluskaApproved ? 'Tak' : 'Nie',
    item.isFavoriteOfYear ? 'Tak' : 'Nie',
    item.companion || '',
    item.moodTags.join(', '),
    item.favoriteQuote || '',
    item.shortReview,
    item.personalComment,
  ]);

  const csvContent =
    '\uFEFF' + [headers.map(escape).join(';'), ...rows.map((r) => r.map(escape).join(';'))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
