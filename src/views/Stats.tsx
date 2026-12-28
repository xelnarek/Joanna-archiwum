import { useMemo } from 'react';
import { BookOpen } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CatalogItem, ViewId, YearFilter } from '../types';
import { computeYearStats, filterItemsByYear, getItemTotalMinutes } from '../utils/analytics';
import { formatDuration } from '../utils/formatters';

const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
];

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--bg-surface)',
  borderColor: 'var(--border-strong)',
  borderRadius: '12px',
  fontSize: '12px',
  color: 'var(--text-main)',
  boxShadow: 'var(--shadow-card-hover)',
};

export function StatsView({
  items,
  yearFilter,
  defaultYear,
  onNavigate,
}: {
  items: CatalogItem[];
  yearFilter: YearFilter;
  defaultYear: number;
  onNavigate: (view: ViewId) => void;
}) {
  const scoped = useMemo(() => filterItemsByYear(items, yearFilter, defaultYear), [items, yearFilter, defaultYear]);
  const active = scoped.filter((i) => i.status !== 'wishlist');
  const stats = useMemo(() => computeYearStats(items, yearFilter, defaultYear), [items, yearFilter, defaultYear]);

  const countBy = (fn: (i: CatalogItem) => string[]) => {
    const map = new Map<string, number>();
    for (const item of active) {
      for (const k of fn(item)) {
        if (!k) continue;
        map.set(k, (map.get(k) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  };

  const genreData = useMemo(() => countBy((i) => [i.genre]), [active]);
  const platformData = useMemo(() => countBy((i) => [i.platform]), [active]);
  const moodData = useMemo(() => countBy((i) => i.moodTags), [active]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Analiza & rekordy
          </p>
          <h1 className="font-serif-display text-3xl font-semibold sm:text-4xl" style={{ color: 'var(--text-main)' }}>
            Statystyki {yearFilter === 'all' ? 'Wszystkich Lat' : yearFilter}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('yearbook')}
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap hover:opacity-90"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
        >
          <BookOpen className="h-4 w-4" />
          <span>Pocztówka PNG w Księdze Roku</span>
        </button>
      </div>

      {/* Records Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card rounded-2xl p-5">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Najdłuższa przygoda</p>
          <p className="mt-1 font-serif-display text-xl font-semibold" style={{ color: 'var(--text-main)' }}>
            {stats.longestAdventure?.title || '—'}
          </p>
          <p className="text-xs tabular-nums" style={{ color: 'var(--accent)' }}>
            {stats.longestAdventure ? formatDuration(getItemTotalMinutes(stats.longestAdventure)) : '—'}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Najszybszy wieczór</p>
          <p className="mt-1 font-serif-display text-xl font-semibold" style={{ color: 'var(--text-main)' }}>
            {stats.fastestEvening?.title || '—'}
          </p>
          <p className="text-xs tabular-nums" style={{ color: 'var(--sage)' }}>
            {stats.fastestEvening ? formatDuration(getItemTotalMinutes(stats.fastestEvening)) : '—'}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Ulubiony miesiąc</p>
          <p className="mt-1 font-serif-display text-xl font-semibold" style={{ color: 'var(--text-main)' }}>
            {stats.favoriteMonthName}
          </p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Najwięcej czasu z opowieścią</p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Tempo czytania</p>
          <p className="mt-1 font-serif-display text-2xl font-bold tabular-nums" style={{ color: 'var(--gold)' }}>
            {stats.readingSpeedPagesPerHour > 0
              ? `${String(stats.readingSpeedPagesPerHour).replace('.', ',')} str./h`
              : '—'}
          </p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Średnia ze stron i godzin</p>
        </div>
      </div>

      {/* Stacked monthly bar chart */}
      <section className="surface-card rounded-2xl p-6">
        <h2 className="mb-4 font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
          Czas w miesiącach — Książki, Filmy, Seriale i Gry
        </h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.monthlyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'var(--bg-linen)', opacity: 0.55 }}
                contentStyle={TOOLTIP_STYLE}
                itemStyle={{ color: 'var(--text-main)' }}
                labelStyle={{ color: 'var(--text-muted)', fontWeight: 600 }}
              />
              <Bar dataKey="booksHours" name="Książki (godz.)" stackId="a" fill="var(--chart-1)" />
              <Bar dataKey="moviesHours" name="Filmy (godz.)" stackId="a" fill="var(--chart-3)" />
              <Bar dataKey="seriesHours" name="Seriale (godz.)" stackId="a" fill="var(--chart-5)" />
              <Bar dataKey="gamesHours" name="Gry (godz.)" stackId="a" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Donuts + Horizontal Mood Bars */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="surface-card rounded-2xl p-6">
          <h3 className="mb-3 font-serif-display text-xl font-semibold" style={{ color: 'var(--text-main)' }}>
            Gatunki
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={genreData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2}>
                  {genreData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: 'var(--text-main)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 space-y-1 text-xs">
            {genreData.map((g, i) => (
              <li key={g.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2" style={{ color: 'var(--text-main)' }}>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                  {g.name}
                </span>
                <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>{g.value}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="surface-card rounded-2xl p-6">
          <h3 className="mb-3 font-serif-display text-xl font-semibold" style={{ color: 'var(--text-main)' }}>
            Platformy i wydania
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={platformData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2}>
                  {platformData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[(i + 2) % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: 'var(--text-main)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 space-y-1 text-xs">
            {platformData.map((g, i) => (
              <li key={g.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2" style={{ color: 'var(--text-main)' }}>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[(i + 2) % CHART_COLORS.length] }} />
                  {g.name}
                </span>
                <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>{g.value}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="surface-card rounded-2xl p-6">
          <h3 className="mb-3 font-serif-display text-xl font-semibold" style={{ color: 'var(--text-main)' }}>
            Najczęstsze nastroje
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={moodData} layout="vertical" margin={{ top: 4, right: 16, left: 12, bottom: 4 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={88} tick={{ fontSize: 12, fill: 'var(--text-main)' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'var(--bg-linen)', opacity: 0.55 }}
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: 'var(--text-main)' }}
                  labelStyle={{ color: 'var(--text-muted)', fontWeight: 600 }}
                />
                <Bar dataKey="value" name="Liczba pozycji" fill="var(--chart-4)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
