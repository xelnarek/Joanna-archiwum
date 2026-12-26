import { useMemo, useState } from 'react';
import { BookOpen, Check, Clock, Mail, Play, Plus, Quote, RefreshCw } from 'lucide-react';
import type { CatalogItem, ViewId, YearFilter, YearlyGoal } from '../types';
import { computeYearStats, filterItemsByYear, getItemTotalMinutes, getProgressPercent } from '../utils/analytics';
import {
  calculateBookTowerCm,
  formatBooksCount,
  formatDaysCount,
  formatDuration,
  formatGamesCount,
  formatMoviesCount,
  formatRatingPl,
  formatSeriesCount,
  formatTowerComparison,
  getCategoryLabel,
  getNameGenitive,
  isSeriesCategory,
} from '../utils/formatters';
import { CoverArtwork } from '../components/common/CoverArtwork';
import { RoseRating } from '../components/common/RoseRating';
import { AbanicoDivider, ArcoFrame, AzulejoCorner } from '../components/illustrations/FlamencoArt';
import { getKluskaMessage, KluskaMascot } from '../components/illustrations/KluskaMascot';

export function DashboardView({
  items,
  yearFilter,
  defaultYear,
  goal,
  userName,
  kluskaName,
  kluskaPhoto,
  kluskaOutfit,
  pendingProposalsCount,
  onNavigate,
  onOpenItem,
  onQuickAddMinutes,
  onIncrementEpisode,
  onMarkCompleted,
  onStartTimer,
  onOpenSessionModal,
  onUpdateGoal,
}: {
  items: CatalogItem[];
  yearFilter: YearFilter;
  defaultYear: number;
  goal: YearlyGoal;
  userName: string;
  kluskaName: string;
  kluskaPhoto?: string;
  kluskaOutfit: 'reading' | 'gaming' | 'flamenco' | 'sleeping' | 'cheering';
  pendingProposalsCount: number;
  onNavigate: (view: ViewId) => void;
  onOpenItem: (item: CatalogItem) => void;
  onQuickAddMinutes: (itemId: string, minutes: number) => void;
  onIncrementEpisode: (itemId: string) => void;
  onMarkCompleted: (itemId: string) => void;
  onStartTimer: (itemId: string) => void;
  onOpenSessionModal: (item: CatalogItem) => void;
  onUpdateGoal: (goal: YearlyGoal) => void;
}) {
  const [quoteOffset, setQuoteOffset] = useState(0);
  const [editingGoal, setEditingGoal] = useState(false);

  const scoped = useMemo(() => filterItemsByYear(items, yearFilter, defaultYear), [items, yearFilter, defaultYear]);
  const stats = useMemo(() => computeYearStats(items, yearFilter, defaultYear), [items, yearFilter, defaultYear]);

  const inProgress = scoped.filter((i) => i.status === 'in_progress');
  const recentPearls = scoped
    .filter((i) => i.status === 'completed')
    .sort((a, b) => (b.endDate || '').localeCompare(a.endDate || ''))
    .slice(0, 4);

  const allQuotes = items.filter((i) => i.favoriteQuote && i.favoriteQuote.trim());
  const featuredQuote = allQuotes.length > 0 ? allQuotes[quoteOffset % allQuotes.length] : null;

  const towerCm = calculateBookTowerCm(stats.totalPages);
  const kluskaText = getKluskaMessage({
    completedCount: stats.completedCount,
    inProgressCount: inProgress.length,
    pendingProposals: pendingProposalsCount,
    streakDays: stats.streakDays,
    kluskaName,
  });

  const goalItems = [
    { label: 'Książki', current: stats.completedBooksCount, target: goal.books, color: 'var(--accent)', unit: '' },
    {
      label:
        stats.completedMoviesCount > 0 && stats.completedSeriesCount === 0 && stats.completedGamesCount === 0
          ? 'Filmy'
          : 'Filmy, seriale i gry',
      current: stats.completedMoviesCount + stats.completedSeriesCount + stats.completedGamesCount,
      target: goal.games,
      color: 'var(--gold)',
      unit: '',
    },
    { label: 'Godziny', current: Math.round(stats.totalMinutes / 60), target: goal.hours, color: 'var(--terracotta)', unit: 'h' },
    { label: 'Strony', current: stats.totalPages, target: goal.pages, color: 'var(--sage)', unit: '' },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Banner in ArcoFrame */}
      <ArcoFrame style="semicircle" className="p-6 sm:p-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-3 max-w-2xl">
            <p className="font-serif-display text-sm italic" style={{ color: 'var(--gold)' }}>
              Libros, Cine, Series y {kluskaName} · {yearFilter === 'all' ? 'Wszystkie lata' : `Rok ${yearFilter}`}
            </p>
            <h1
              className="font-serif-display text-4xl font-semibold leading-tight text-balance sm:text-5xl"
              style={{ color: 'var(--text-main)' }}
            >
              ¡Hola, {userName}!
            </h1>
            <p className="max-w-xl text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Twoje spokojne miejsce na książki, filmy, seriale, gry, cytaty i wieczory pod kocem. Zbieraj chwile, a{' '}
              Księga Roku sama ułoży je w pamiątkowy album.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('yearbook')}
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                <BookOpen className="h-4 w-4" />
                <span>Otwórz moją Księgę Roku</span>
              </button>
              {pendingProposalsCount > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('proposals')}
                  className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors hover:opacity-85"
                  style={{
                    borderColor: 'var(--gold)',
                    backgroundColor: 'var(--gold-soft)',
                    color: 'var(--text-main)',
                  }}
                >
                  <Mail className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                  <span>Czeka koperta od męża ({pendingProposalsCount})</span>
                </button>
              )}
            </div>
          </div>

          {/* Large Kluska Corner */}
          <div
            className="flex w-full max-w-sm items-center gap-4 rounded-2xl border p-4 md:w-auto"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-line)' }}
          >
            <KluskaMascot outfit={kluskaOutfit} photoUrl={kluskaPhoto} size={82} name={kluskaName} />
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                Kącik {getNameGenitive(kluskaName)}
              </p>
              <p className="font-handwriting text-xl leading-snug" style={{ color: 'var(--text-main)' }}>
                {kluskaText}
              </p>
            </div>
          </div>
        </div>
      </ArcoFrame>

      {/* Bento Grid — 5 KPI cards with AzulejoCorner */}
      <section aria-label="Podsumowanie statystyk" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          {
            label: 'Łączny czas',
            value: `${Math.round(stats.totalMinutes / 60)}h`,
            sub: [
              `Książki ${Math.round(stats.bookMinutes / 60)}h`,
              stats.movieMinutes > 0 ? `Filmy ${Math.round(stats.movieMinutes / 60)}h` : null,
              stats.seriesMinutes > 0 ? `Seriale ${Math.round(stats.seriesMinutes / 60)}h` : null,
              stats.gameMinutes > 0 || (stats.movieMinutes === 0 && stats.seriesMinutes === 0)
                ? `Gry ${Math.round(stats.gameMinutes / 60)}h`
                : null,
            ]
              .filter(Boolean)
              .join(' · '),
            accent: 'var(--accent)',
          },
          {
            label: 'Ukończone tytuły',
            value: String(stats.completedCount),
            sub: [
              formatBooksCount(stats.completedBooksCount),
              stats.completedMoviesCount > 0 ? formatMoviesCount(stats.completedMoviesCount) : null,
              stats.completedSeriesCount > 0 ? formatSeriesCount(stats.completedSeriesCount) : null,
              stats.completedGamesCount > 0 || (stats.completedMoviesCount === 0 && stats.completedSeriesCount === 0)
                ? formatGamesCount(stats.completedGamesCount)
                : null,
            ]
              .filter(Boolean)
              .join(' · '),
            accent: 'var(--sage)',
          },
          {
            label: 'Przeczytane strony',
            value: stats.totalPages.toLocaleString('pl-PL'),
            sub: formatTowerComparison(towerCm, kluskaName),
            accent: 'var(--terracotta)',
          },
          {
            label: 'Średnia ocena',
            value: formatRatingPl(stats.avgRating),
            sub: `${stats.kluskaApprovedCount} z Certyfikatem ${getNameGenitive(kluskaName)}`,
            accent: 'var(--gold)',
          },
          {
            label: 'Aktualna passa',
            value: formatDaysCount(stats.streakDays),
            sub: stats.streakDays > 0 ? 'Kolejne dni z opowieścią' : 'Czas na mały rozdział',
            accent: 'var(--accent)',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="surface-card surface-card-interactive relative overflow-hidden rounded-2xl p-5">
            <AzulejoCorner className="pointer-events-none absolute top-1.5 right-1.5 h-6 w-6 opacity-65" position="tr" />
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {kpi.label}
            </p>
            <p
              className="mt-2 font-serif-display text-4xl font-bold leading-none tabular-nums"
              style={{ color: kpi.accent }}
            >
              {kpi.value}
            </p>
            <p className="mt-2 text-xs leading-snug" style={{ color: 'var(--text-muted)' }}>
              {kpi.sub}
            </p>
          </div>
        ))}
      </section>

      {/* Yearly Goals */}
      <section className="surface-card rounded-2xl p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
              Cele na {yearFilter === 'all' ? defaultYear : yearFilter} rok
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Rozkwitają z każdą ukończoną historią i zapisaną sesją.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditingGoal((v) => !v)}
            className="rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:opacity-80"
            style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            {editingGoal ? 'Gotowe' : 'Edytuj cele'}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {goalItems.map((g, idx) => {
            const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
            const fieldKey = (['books', 'games', 'hours', 'pages'] as const)[idx];
            return (
              <div key={g.label} className="space-y-2">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium" style={{ color: 'var(--text-main)' }}>{g.label}</span>
                  {editingGoal ? (
                    <input
                      type="number"
                      min={1}
                      aria-label={`Cel: ${g.label}`}
                      value={g.target}
                      onChange={(e) =>
                        onUpdateGoal({ ...goal, [fieldKey]: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-20 rounded border px-1.5 py-0.5 text-right text-xs tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-line)',
                        color: 'var(--text-main)',
                      }}
                    />
                  ) : (
                    <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {g.current}{g.unit} / {g.target}{g.unit} ({pct}%)
                    </span>
                  )}
                </div>
                <div className="h-2.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-linen)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: g.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Currently Experiencing */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif-display text-3xl font-semibold" style={{ color: 'var(--text-main)' }}>
            Aktualnie przeżywam
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="text-xs font-medium hover:underline"
            style={{ color: 'var(--accent)' }}
          >
            Zobacz cały katalog
          </button>
        </div>

        {inProgress.length === 0 ? (
          <div className="surface-linen rounded-2xl p-8 text-center">
            <p className="font-serif-display text-xl italic" style={{ color: 'var(--text-muted)' }}>
              Wszystkie bieżące historie ukończone — może zajrzysz na Listę marzeń?
            </p>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {inProgress.map((item) => {
              const progress = getProgressPercent(item);
              const totalMins = getItemTotalMinutes(item);
              return (
                <article key={item.id} className="surface-card flex flex-col gap-4 rounded-2xl p-5 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => onOpenItem(item)}
                    className="h-44 w-30 shrink-0 self-center overflow-hidden rounded-t-[1.75rem] rounded-b-lg border shadow-sm transition-transform hover:scale-105 sm:self-start"
                    style={{ borderColor: 'var(--border-line)' }}
                  >
                    <CoverArtwork item={item} />
                  </button>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {getCategoryLabel(item.category)} · {item.platform}
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenItem(item)}
                        className="text-left font-serif-display text-2xl font-semibold leading-tight hover:underline"
                        style={{ color: 'var(--text-main)' }}
                      >
                        {item.title}
                      </button>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {item.creator} · {formatDuration(totalMins)}
                      </p>
                      {item.currentCheckpoint && (
                        <p className="pt-1 font-handwriting text-lg" style={{ color: 'var(--accent)' }}>
                          Zakładka: {item.currentCheckpoint}
                        </p>
                      )}
                      <div className="pt-2">
                        <div className="mb-1 flex justify-between text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          <span>Postęp</span>
                          <span>{progress}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-linen)' }}>
                          <div className="h-full rounded-full" style={{ width: `${progress}%`, backgroundColor: 'var(--accent)' }} />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => onStartTimer(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap hover:opacity-90"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Timer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickAddMinutes(item.id, 30)}
                        className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap hover:opacity-80"
                        style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
                      >
                        <Clock className="h-3 w-3" />
                        <span>+30 min</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickAddMinutes(item.id, 60)}
                        className="rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap hover:opacity-80"
                        style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
                      >
                        +1 godz.
                      </button>
                      {isSeriesCategory(item.category) && (
                        <button
                          type="button"
                          onClick={() => onIncrementEpisode(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap hover:opacity-90"
                          style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>+1 odc.</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenSessionModal(item)}
                        className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap hover:opacity-80"
                        style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Sesja</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkCompleted(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap hover:opacity-90"
                        style={{ borderColor: 'var(--sage)', color: 'var(--sage)', backgroundColor: 'var(--bg-canvas)' }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Ukończyłam!</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <AbanicoDivider label="Perły & Cytat dnia" />

      {/* Quote of the day + 4 recent pearls */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface-linen flex flex-col justify-between rounded-2xl p-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium" style={{ color: 'var(--gold)' }}>
                Cytat dnia
              </span>
              {allQuotes.length > 1 && (
                <button
                  type="button"
                  onClick={() => setQuoteOffset((v) => v + 1)}
                  aria-label="Losuj kolejny cytat"
                  className="inline-flex items-center gap-1 text-xs hover:underline"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Inny</span>
                </button>
              )}
            </div>
            {featuredQuote ? (
              <blockquote className="space-y-3">
                <Quote className="h-5 w-5 opacity-55" style={{ color: 'var(--gold)' }} />
                <p className="font-serif-display text-2xl italic leading-snug" style={{ color: 'var(--text-main)' }}>
                  „{featuredQuote.favoriteQuote}”
                </p>
                <footer className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  — {featuredQuote.title}, {featuredQuote.creator}
                </footer>
              </blockquote>
            ) : (
              <p className="font-serif-display text-lg italic" style={{ color: 'var(--text-muted)' }}>
                Zapisz ulubiony cytat przy książce lub grze, aby pojawiał się właśnie tutaj.
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-3">
          <h3 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
            Ostatnie ukończone perły
          </h3>
          {recentPearls.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Brak ukończonych wpisów w wybranym roku.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {recentPearls.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className="surface-card surface-card-interactive group flex flex-col overflow-hidden rounded-t-[1.75rem] rounded-b-xl p-2 text-left hover:-translate-y-1"
                >
                  <div className="aspect-[2/3] w-full overflow-hidden rounded-t-[1.35rem] rounded-b-md">
                    <CoverArtwork item={item} compact />
                  </div>
                  <div className="mt-2 space-y-0.5 px-1 pb-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--gold)' }}>
                      {getCategoryLabel(item.category)}
                    </p>
                    <p className="truncate font-serif-display text-base font-semibold" style={{ color: 'var(--text-main)' }}>
                      {item.title}
                    </p>
                    <RoseRating value={item.rating} readOnly size={12} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
