import React, { useState } from 'react';
import { Calendar, Clock, X } from 'lucide-react';
import type { CatalogItem, SessionEntry } from '../../types';
import { generateId, isBookCategory, isSeriesCategory, todayIso } from '../../utils/formatters';

export function QuickSessionModal({
  item,
  defaultMinutes = 45,
  onClose,
  onSave,
}: {
  item: CatalogItem;
  defaultMinutes?: number;
  onClose: () => void;
  onSave: (itemId: string, session: SessionEntry) => void;
}) {
  const [date, setDate] = useState(todayIso());
  const [minutes, setMinutes] = useState(defaultMinutes);
  const [pagesRead, setPagesRead] = useState(isBookCategory(item.category) ? 25 : 0);
  const [episodesWatched, setEpisodesWatched] = useState(isSeriesCategory(item.category) ? 1 : 0);
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (minutes <= 0) return;
    onSave(item.id, {
      id: generateId('ses'),
      date,
      minutes: Math.max(1, Math.round(minutes)),
      pagesRead: isBookCategory(item.category) && pagesRead > 0 ? Math.round(pagesRead) : undefined,
      episodesWatched: isSeriesCategory(item.category) && episodesWatched > 0 ? Math.round(episodesWatched) : undefined,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Zapisz sesję dla ${item.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border p-6 shadow-2xl"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-line)' }}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Dziennik sesji
            </p>
            <h2 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
              {item.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno sesji"
            className="rounded-lg p-1.5 hover:opacity-70"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" /> Data sesji
              </span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-lg border px-3 py-2 text-sm"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-line)',
                  color: 'var(--text-main)',
                }}
              />
            </label>
            <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> Czas (minuty)
              </span>
              <input
                type="number"
                min={1}
                max={1440}
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
                required
                className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-line)',
                  color: 'var(--text-main)',
                }}
              />
            </label>
          </div>

          {isBookCategory(item.category) && (
            <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              <span>Przeczytane strony (opcjonalnie)</span>
              <input
                type="number"
                min={0}
                max={2000}
                value={pagesRead}
                onChange={(e) => setPagesRead(Number(e.target.value))}
                className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-line)',
                  color: 'var(--text-main)',
                }}
              />
            </label>
          )}

          {isSeriesCategory(item.category) && (
            <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              <span>Obejrzane odcinki (opcjonalnie)</span>
              <input
                type="number"
                min={0}
                max={50}
                value={episodesWatched}
                onChange={(e) => setEpisodesWatched(Number(e.target.value))}
                className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-line)',
                  color: 'var(--text-main)',
                }}
              />
            </label>
          )}

          <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>Krótka notatka z wieczoru</span>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Np. Gorąca herbata, deszcz za oknem i Kluska na kolanach…"
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-line)',
                color: 'var(--text-main)',
              }}
            />
          </label>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-4 py-2 text-sm font-medium whitespace-nowrap"
            style={{ borderColor: 'var(--border-line)', color: 'var(--text-muted)' }}
          >
            Anuluj
          </button>
          <button
            type="submit"
            className="rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            Zapisz sesję
          </button>
        </div>
      </form>
    </div>
  );
}
