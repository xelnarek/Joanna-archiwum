import React, { useState } from 'react';
import { Check, Copy, Download, HardDrive, ImagePlus, Link2, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { AppData, AppSettings, HandwritingFont, KluskaOutfit, ThemeId, YearlyGoal } from '../types';
import { buildShareUrl, decodeSyncPayload, encodeSyncPayload, mergeAppData } from '../utils/shareLink';
import {
  compressImageFile,
  exportCsvDownload,
  exportJsonDownload,
  getStorageUsage,
  recompressDataUrl,
} from '../utils/storage';
import { KluskaMascot } from '../components/illustrations/KluskaMascot';
import { PWAInstallButton } from '../components/common/PWAInstallButton';
import { getNameGenitive } from '../utils/formatters';

const OUTFITS: Array<{ id: KluskaOutfit; label: string }> = [
  { id: 'flamenco', label: 'Flamenco z różą' },
  { id: 'reading', label: 'Czytelniczka' },
  { id: 'gaming', label: 'Graczka' },
  { id: 'sleeping', label: 'Przy herbatce' },
  { id: 'cheering', label: 'Kibicująca' },
];

export function SettingsView({
  data,
  currentYear,
  onUpdateSettings,
  onUpdateGoal,
  onReplaceData,
  onMergeData,
  onClearToEmpty,
  onRestoreSeed,
  onNotify,
}: {
  data: AppData;
  currentYear: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateGoal: (year: number, goal: YearlyGoal) => void;
  onReplaceData: (next: AppData) => void;
  onMergeData: (incoming: Partial<AppData>) => void;
  onClearToEmpty: () => void;
  onRestoreSeed: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}) {
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [optimizing, setOptimizing] = useState(false);
  const [shareCompact, setShareCompact] = useState(true);
  const [generatedLink, setGeneratedLink] = useState('');
  const [generatingLink, setGeneratingLink] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [pasteLink, setPasteLink] = useState('');
  const usage = getStorageUsage();
  const goal = data.yearlyGoals[currentYear] ?? { books: 12, games: 8, hours: 180, pages: 4200 };

  const handleGenerateShareLink = async () => {
    setGeneratingLink(true);
    setCopiedLink(false);
    try {
      const token = await encodeSyncPayload(data, { includeMedia: !shareCompact });
      const url = buildShareUrl(token);
      setGeneratedLink(url);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url).catch(() => {});
        setCopiedLink(true);
        onNotify(`Skopiowano krótki link (${url.length} znaków).`, 'success');
      } else {
        onNotify('Wygenerowano krótki link — możesz go skopiować poniżej.', 'success');
      }
    } catch {
      onNotify('Nie udało się wygenerować linku.', 'error');
    } finally {
      setGeneratingLink(false);
    }
  };

  const handleImportFromLink = async () => {
    const decoded = await decodeSyncPayload(pasteLink);
    if (!decoded) {
      onNotify('Nieprawidłowy link lub kod synchronizacji.', 'error');
      return;
    }
    if (importMode === 'replace') {
      onReplaceData(decoded);
      onNotify(`Zastąpiono dane (${decoded.items.length} pozycji).`, 'success');
    } else {
      onReplaceData(mergeAppData(data, decoded));
      onNotify(`Połączono dane z linku (${decoded.items.length} pozycji).`, 'success');
    }
    setPasteLink('');
  };

  const handleKluskaPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 320, 0.72);
      onUpdateSettings({ kluskaPhoto: compressed });
      onNotify(`Zapisano zdjęcie ${getNameGenitive(data.settings.kluskaName)}!`, 'success');
    } catch {
      onNotify('Nie udało się wgrać zdjęcia.', 'error');
    }
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppData;
        if (!parsed || !Array.isArray(parsed.items)) throw new Error('Nieprawidłowy plik kopii.');
        if (importMode === 'replace') onReplaceData(parsed);
        else onMergeData(parsed);
        onNotify(importMode === 'replace' ? 'Przywrócono pełną kopię danych.' : 'Scalono nowe wpisy z kopii.', 'success');
      } catch {
        onNotify('Nie udało się wczytać pliku JSON.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleOptimizeThumbnails = async () => {
    setOptimizing(true);
    try {
      const nextItems = await Promise.all(
        data.items.map(async (item) => ({
          ...item,
          coverUrl: item.coverUrl?.startsWith('data:')
            ? await recompressDataUrl(item.coverUrl, 300, 0.58)
            : item.coverUrl,
          memories: item.memories
            ? await Promise.all(
                item.memories.map(async (m) => ({
                  ...m,
                  dataUrl: await recompressDataUrl(m.dataUrl, 300, 0.55),
                }))
              )
            : undefined,
        }))
      );
      const nextPhoto = data.settings.kluskaPhoto
        ? await recompressDataUrl(data.settings.kluskaPhoto, 260, 0.62)
        : undefined;
      onReplaceData({
        ...data,
        items: nextItems,
        settings: { ...data.settings, kluskaPhoto: nextPhoto },
      });
      onNotify('Zoptymalizowano miniatury i zwolniono miejsce.', 'success');
    } finally {
      setOptimizing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          Personalizacja i bezpieczeństwo danych
        </p>
        <h1 className="font-serif-display text-3xl font-semibold sm:text-4xl" style={{ color: 'var(--text-main)' }}>
          Ustawienia & Kopia
        </h1>
      </div>

      <PWAInstallButton variant="card" />

      {/* Appearance & Names */}
      <section className="surface-card space-y-5 rounded-2xl p-6">
        <h2 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
          Wygląd i personalizacja
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>Twoje imię</span>
            <input
              type="text"
              value={data.settings.userName}
              onChange={(e) => onUpdateSettings({ userName: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
            />
          </label>
          <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>Imię pieska</span>
            <input
              type="text"
              value={data.settings.kluskaName}
              onChange={(e) => onUpdateSettings({ kluskaName: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
            />
          </label>
          <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>Motyw kolorystyczny</span>
            <select
              value={data.settings.theme}
              onChange={(e) => onUpdateSettings({ theme: e.target.value as ThemeId })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
            >
              <option value="seville">Noc w Sewilli (domyślny)</option>
              <option value="olive">Ogród Oliwny</option>
              <option value="velvet">Wieczór Flamenco (ciemny)</option>
            </select>
          </label>
          <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>Czcionka pisma odręcznego</span>
            <select
              value={data.settings.handwritingFont}
              onChange={(e) => onUpdateSettings({ handwritingFont: e.target.value as HandwritingFont })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
            >
              <option value="caveat">Caveat (naturalny charakter)</option>
              <option value="patrick">Patrick Hand (bardziej równomierne)</option>
            </select>
          </label>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-main)' }}>
          <input
            type="checkbox"
            checked={data.settings.paperSoundEnabled}
            onChange={(e) => onUpdateSettings({ paperSoundEnabled: e.target.checked })}
          />
          <span>Włącz delikatny szelest kartek w Księdze Roku (Web Audio API)</span>
        </label>
      </section>

      {/* Kluska Corner */}
      <section className="surface-card space-y-4 rounded-2xl p-6">
        <h2 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
          Portret {getNameGenitive(data.settings.kluskaName)}
        </h2>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <KluskaMascot
            outfit={data.settings.kluskaOutfit}
            photoUrl={data.settings.kluskaPhoto}
            size={96}
            name={data.settings.kluskaName}
          />
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {OUTFITS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onUpdateSettings({ kluskaOutfit: o.id })}
                  className="rounded-lg border px-3 py-1.5 text-xs font-medium"
                  style={{
                    backgroundColor: data.settings.kluskaOutfit === o.id ? 'var(--accent-soft)' : 'transparent',
                    borderColor: data.settings.kluskaOutfit === o.id ? 'var(--accent)' : 'var(--border-line)',
                    color: data.settings.kluskaOutfit === o.id ? 'var(--accent)' : 'var(--text-main)',
                  }}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium" style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}>
                <ImagePlus className="h-3.5 w-3.5" />
                <span>Wgraj prawdziwe zdjęcie</span>
                <input type="file" accept="image/*" onChange={handleKluskaPhoto} className="hidden" />
              </label>
              {data.settings.kluskaPhoto && (
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ kluskaPhoto: undefined })}
                  className="text-xs font-medium hover:underline"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Wróć do ilustracji SVG
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Yearly goals */}
      <section className="surface-card space-y-4 rounded-2xl p-6">
        <h2 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
          Cele na rok {currentYear}
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {([
            { key: 'books', label: 'Książki' },
            { key: 'games', label: 'Filmy, seriale i gry' },
            { key: 'hours', label: 'Godziny' },
            { key: 'pages', label: 'Strony' },
          ] as const).map((field) => (
            <label key={field.key} className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              <span>{field.label}</span>
              <input
                type="number"
                min={1}
                value={goal[field.key]}
                onChange={(e) => onUpdateGoal(currentYear, { ...goal, [field.key]: Math.max(1, Number(e.target.value)) })}
                className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
              />
            </label>
          ))}
        </div>
      </section>

      {/* 1-Click Short Link Sync */}
      <section className="surface-card space-y-4 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link2 className="h-5 w-5" style={{ color: 'var(--accent)' }} />
            <h2 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
              Synchronizacja jednym kliknięciem (krótki link)
            </h2>
          </div>
          {generatedLink && (
            <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
              Długość: {generatedLink.length} znaków
            </span>
          )}
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Przenieś cały katalog i Księgę Roku na telefon lub inny komputer bez konta i serwera. Dane są kompresowane
          bezpośrednio w linku.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={generatingLink}
            onClick={handleGenerateShareLink}
            className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{generatingLink ? 'Pakuję…' : copiedLink ? 'Skopiowano link!' : 'Kopiuj krótki link'}</span>
          </button>

          <label className="inline-flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-main)' }}>
            <input
              type="checkbox"
              checked={shareCompact}
              onChange={(e) => setShareCompact(e.target.checked)}
            />
            <span>Bez wgranych zdjęć (najkrótszy link)</span>
          </label>
        </div>

        {generatedLink && (
          <input
            type="text"
            readOnly
            aria-label="Wygenerowany link synchronizacji"
            value={generatedLink}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-lg border px-3 py-2 text-xs font-mono"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-muted)' }}
          />
        )}

        <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center" style={{ borderColor: 'var(--border-line)' }}>
          <input
            type="text"
            value={pasteLink}
            onChange={(e) => setPasteLink(e.target.value)}
            placeholder="Wklej link synchronizacji lub kod (z. / r.)…"
            className="flex-1 rounded-lg border px-3 py-2 text-xs"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          />
          <button
            type="button"
            disabled={!pasteLink.trim()}
            onClick={handleImportFromLink}
            className="rounded-lg border px-4 py-2 text-xs font-medium whitespace-nowrap disabled:opacity-50"
            style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
          >
            Wczytaj dane z linku
          </button>
        </div>
      </section>

      {/* Storage & Backup */}
      <section className="surface-card space-y-5 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" style={{ color: 'var(--gold)' }} />
            <h2 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
              Kopia zapasowa i pamięć przeglądarki
            </h2>
          </div>
          <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
            Zajęte: {usage.usedKB} KB ({usage.percent}%)
          </span>
        </div>

        <div className="h-2.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-linen)' }}>
          <div className="h-full rounded-full" style={{ width: `${Math.max(2, usage.percent)}%`, backgroundColor: usage.percent > 80 ? '#9E2A3B' : 'var(--sage)' }} />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              exportJsonDownload(`ogrod-opowiesci-kopia-${currentYear}.json`, data);
              onNotify('Pobrano pełną kopię JSON.', 'success');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <Download className="h-4 w-4" />
            <span>Eksport JSON</span>
          </button>

          <button
            type="button"
            onClick={() => {
              exportCsvDownload(`ogrod-opowiesci-${currentYear}.csv`, data);
              onNotify('Pobrano arkusz CSV (UTF-8 pod polski Excel).', 'success');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium whitespace-nowrap"
            style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            <Download className="h-4 w-4" />
            <span>Eksport CSV</span>
          </button>

          <button
            type="button"
            disabled={optimizing}
            onClick={handleOptimizeThumbnails}
            className="rounded-lg border px-3.5 py-2 text-xs font-medium whitespace-nowrap"
            style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            {optimizing ? 'Optymalizuję…' : 'Optymalizuj miniatury'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t pt-4" style={{ borderColor: 'var(--border-line)' }}>
          <select
            aria-label="Tryb importu JSON"
            value={importMode}
            onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
            className="rounded-lg border px-3 py-1.5 text-xs"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            <option value="merge">Scal z istniejącymi</option>
            <option value="replace">Zastąp wszystko</option>
          </select>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-medium" style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}>
            <Upload className="h-3.5 w-3.5" />
            <span>Importuj JSON</span>
            <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t pt-4" style={{ borderColor: 'var(--border-line)' }}>
          <button
            type="button"
            onClick={onRestoreSeed}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium"
            style={{ borderColor: 'var(--border-line)', color: 'var(--sage)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Przywróć dane przykładowe</span>
          </button>
          <button
            type="button"
            onClick={onClearToEmpty}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium"
            style={{ borderColor: 'var(--border-line)', color: '#9E2A3B' }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Wyczyść dane przykładowe</span>
          </button>
        </div>
      </section>
    </div>
  );
}
