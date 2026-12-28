import React, { useMemo, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import type { CatalogItem, SessionEntry, YearFilter } from '../types';
import {
  formatDatePl,
  formatDuration,
  generateId,
  MONTHS_PL,
  todayIso,
} from '../utils/formatters';
import { CoverArtwork } from '../components/common/CoverArtwork';

export function CalendarSessionsView({
  items,
  yearFilter,
  defaultYear,
  onAddSession,
  onOpenItem,
}: {
  items: CatalogItem[];
  yearFilter: YearFilter;
  defaultYear: number;
  onAddSession: (itemId: string, session: SessionEntry) => void;
  onOpenItem: (item: CatalogItem) => void;
}) {
  const activeYear = yearFilter === 'all' ? defaultYear : yearFilter;
  const activeItems = items.filter((i) => i.status !== 'wishlist');

  const [itemId, setItemId] = useState(activeItems[0]?.id ?? '');
  const [date, setDate] = useState(todayIso());
  const [minutes, setMinutes] = useState(45);
  const [note, setNote] = useState('');

  // Map YYYY-MM-DD -> total minutes
  const dayMinutes = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      for (const s of item.sessions) {
        if (!s.date.startsWith(String(activeYear))) continue;
        const key = s.date.slice(0, 10);
        map.set(key, (map.get(key) ?? 0) + s.minutes);
      }
    }
    return map;
  }, [items, activeYear]);

  const monthTimeline = useMemo(() => {
    return MONTHS_PL.map((name, mIdx) => {
      const monthStr = `${activeYear}-${String(mIdx + 1).padStart(2, '0')}`;
      let totalMins = 0;
      const entriesMap = new Map<string, { item: CatalogItem; mins: number }>();

      for (const item of items) {
        let mins = 0;
        for (const s of item.sessions) {
          if (s.date.startsWith(monthStr)) mins += s.minutes;
        }
        if (mins > 0) {
          totalMins += mins;
          entriesMap.set(item.id, { item, mins });
        } else if (item.status === 'completed' && item.endDate?.startsWith(monthStr)) {
          entriesMap.set(item.id, { item, mins: (item.hours || 0) * 60 + (item.minutes || 0) });
          totalMins += (item.hours || 0) * 60 + (item.minutes || 0);
        }
      }

      return { name, mIdx, totalMins, entries: Array.from(entriesMap.values()) };
    }).filter((m) => m.entries.length > 0);
  }, [items, activeYear]);

  const getHeatColor = (mins: number) => {
    if (mins <= 0) return 'var(--bg-linen)';
    if (mins < 40) return 'var(--heat-1)';
    if (mins < 85) return 'var(--heat-2)';
    if (mins < 130) return 'var(--heat-3)';
    return 'var(--heat-4)';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemId || minutes <= 0) return;
    onAddSession(itemId, {
      id: generateId('ses'),
      date,
      minutes: Math.round(minutes),
      note: note.trim() || undefined,
    });
    setNote('');
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          Dziennik aktywności
        </p>
        <h1 className="font-serif-display text-3xl font-semibold sm:text-4xl" style={{ color: 'var(--text-main)' }}>
          Kalendarz & Sesje — {activeYear}
        </h1>
      </div>

      {/* Add Session Form */}
      <form onSubmit={handleSubmit} className="surface-card grid gap-3 rounded-2xl p-5 sm:grid-cols-2 lg:grid-cols-5">
        <select
          aria-label="Wybierz pozycję"
          value={itemId}
          onChange={(e) => setItemId(e.target.value)}
          className="rounded-lg border px-3 py-2 text-xs lg:col-span-2"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
        >
          {activeItems.map((i) => (
            <option key={i.id} value={i.id}>{i.title}</option>
          ))}
        </select>
        <input
          type="date"
          aria-label="Data sesji"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border px-3 py-2 text-xs"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
        />
        <input
          type="number"
          aria-label="Minuty"
          min={1}
          value={minutes}
          onChange={(e) => setMinutes(Number(e.target.value))}
          placeholder="Minuty"
          className="rounded-lg border px-3 py-2 text-xs tabular-nums"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap hover:opacity-90"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
        >
          <CalendarPlus className="h-4 w-4" />
          <span>Zapisz sesję</span>
        </button>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Krótka notatka z sesji (np. wieczór przy herbacie…)"
          className="rounded-lg border px-3 py-2 text-xs sm:col-span-2 lg:col-span-5"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
        />
      </form>

      {/* 12-Month Heatmap */}
      <section className="surface-card space-y-4 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
            Roczna Heatmapa Czytania i Grania
          </h2>
          <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span>Mniej</span>
            {[0, 20, 60, 100, 150].map((val) => (
              <span
                key={val}
                className="h-3 w-3 rounded-[3px] border"
                style={{ backgroundColor: getHeatColor(val), borderColor: 'var(--border-line)' }}
              />
            ))}
            <span>Więcej</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {MONTHS_PL.map((mName, mIdx) => {
            const daysInMonth = new Date(activeYear, mIdx + 1, 0).getDate();
            return (
              <div key={mName} className="space-y-1.5">
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  {mName}
                </p>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: daysInMonth }, (_, dIdx) => {
                    const dayStr = `${activeYear}-${String(mIdx + 1).padStart(2, '0')}-${String(dIdx + 1).padStart(2, '0')}`;
                    const mins = dayMinutes.get(dayStr) ?? 0;
                    return (
                      <div
                        key={dayStr}
                        title={`${formatDatePl(dayStr)}: ${mins > 0 ? formatDuration(mins) : 'brak sesji'}`}
                        className="aspect-square rounded-[3px] border transition-transform hover:scale-125"
                        style={{ backgroundColor: getHeatColor(mins), borderColor: 'var(--border-line)' }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Monthly Timeline */}
      <section className="space-y-4">
        <h2 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
          Oś czasu miesięcy
        </h2>
        {monthTimeline.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Brak zapisanych sesji w {activeYear} roku.</p>
        ) : (
          <div className="space-y-4">
            {monthTimeline.map((month) => (
              <div key={month.name} className="surface-card rounded-2xl p-5">
                <div className="mb-3 flex items-baseline justify-between">
                  <h3 className="font-serif-display text-xl font-semibold" style={{ color: 'var(--text-main)' }}>
                    {month.name}
                  </h3>
                  <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
                    {formatDuration(month.totalMins)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3">
                  {month.entries.map(({ item, mins }) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onOpenItem(item)}
                      className="flex items-center gap-2.5 rounded-xl border p-2 text-left transition-colors hover:border-[var(--border-strong)]"
                      style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}
                    >
                      <div className="h-12 w-9 shrink-0 overflow-hidden rounded-t-lg rounded-b-sm shadow-xs">
                        <CoverArtwork item={item} compact iconOnly />
                      </div>
                      <div className="min-w-0 pr-2">
                        <p className="max-w-[160px] truncate text-xs font-semibold" style={{ color: 'var(--text-main)' }}>
                          {item.title}
                        </p>
                        <p className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          {formatDuration(mins)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
