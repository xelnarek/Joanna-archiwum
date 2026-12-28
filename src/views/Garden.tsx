import { Flower2, Leaf, Moon, Snowflake, Sun } from 'lucide-react';
import type { CatalogItem, GardenSeason, KluskaOutfit, YearFilter } from '../types';
import { computeAchievements, filterItemsByYear } from '../utils/analytics';
import { getNameAccusative } from '../utils/formatters';
import {
  formatBooksCount,
  formatGamesCount,
  formatMoviesCount,
  formatSeriesCount,
  isBookCategory,
  isGameCategory,
  isMovieCategory,
  isSeriesCategory,
} from '../utils/formatters';
import { BloomingGarden } from '../components/illustrations/BloomingGarden';
import { AbanicoDivider, WaxSealBadge } from '../components/illustrations/FlamencoArt';

const SEASONS: Array<{ id: GardenSeason; label: string; icon: typeof Flower2 }> = [
  { id: 'spring', label: 'Wiosna', icon: Flower2 },
  { id: 'summer', label: 'Lato', icon: Sun },
  { id: 'autumn', label: 'Jesień', icon: Leaf },
  { id: 'winter', label: 'Zima', icon: Snowflake },
];

export function GardenView({
  items,
  yearFilter,
  defaultYear,
  season,
  nightMode,
  kluskaName = 'Kluska',
  kluskaOutfit = 'flamenco',
  onChangeSeason,
  onToggleNightMode,
  onOpenItem,
}: {
  items: CatalogItem[];
  yearFilter: YearFilter;
  defaultYear: number;
  season: GardenSeason;
  nightMode: boolean;
  kluskaName?: string;
  kluskaOutfit?: KluskaOutfit;
  onChangeSeason: (season: GardenSeason) => void;
  onToggleNightMode: () => void;
  onOpenItem: (item: CatalogItem) => void;
}) {
  const scoped = filterItemsByYear(items, yearFilter, defaultYear);
  const completed = scoped.filter((i) => i.status === 'completed');
  const booksCount = completed.filter((i) => isBookCategory(i.category)).length;
  const moviesCount = completed.filter((i) => isMovieCategory(i.category)).length;
  const seriesCount = completed.filter((i) => isSeriesCategory(i.category)).length;
  const gamesCount = completed.filter((i) => isGameCategory(i.category)).length;
  const badges = computeAchievements(items, yearFilter);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const summaryParts = [
    formatBooksCount(booksCount),
    moviesCount > 0 ? formatMoviesCount(moviesCount) : null,
    seriesCount > 0 ? formatSeriesCount(seriesCount) : null,
    gamesCount > 0 || (moviesCount === 0 && seriesCount === 0) ? formatGamesCount(gamesCount) : null,
  ].filter(Boolean);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            {summaryParts.join(' · ')}
          </p>
          <h1 className="font-serif-display text-3xl font-semibold sm:text-4xl" style={{ color: 'var(--text-main)' }}>
            Ogród {yearFilter === 'all' ? 'Wszystkich Lat' : `Roku ${yearFilter}`}
          </h1>
          <p className="mt-1 max-w-2xl text-sm" style={{ color: 'var(--text-muted)' }}>
            Książki rozkwitają jako kwiaty, a filmy, seriale i gry rozpalają latarenki na patio. Perły Roku świecą złotą poświatą.
          </p>
        </div>

        {/* Season & Day/Night Controls */}
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div
            className="inline-flex max-w-full overflow-x-auto rounded-xl border p-0.5"
            style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-surface)' }}
            role="group"
            aria-label="Pora roku w ogrodzie"
          >
            {SEASONS.map(({ id, label, icon: Icon }) => {
              const active = season === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeSeason(id)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors sm:min-h-0 sm:gap-1.5"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'transparent',
                    color: active ? 'var(--accent-text)' : 'var(--text-muted)',
                  }}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleNightMode}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors sm:min-h-0"
            style={{
              borderColor: nightMode ? 'var(--gold)' : 'var(--border-line)',
              backgroundColor: nightMode ? 'var(--gold-soft)' : 'var(--bg-surface)',
              color: 'var(--text-main)',
            }}
            aria-pressed={nightMode}
          >
            {nightMode ? <Moon className="h-3.5 w-3.5" style={{ color: 'var(--gold)' }} /> : <Sun className="h-3.5 w-3.5" style={{ color: 'var(--gold)' }} />}
            <span>{nightMode ? 'Wieczór' : 'Dzień'}</span>
          </button>
        </div>
      </div>

      <BloomingGarden
        items={completed}
        onSelectItem={onOpenItem}
        season={season}
        nightMode={nightMode}
        kluskaName={kluskaName}
        kluskaOutfit={kluskaOutfit}
      />

      <div
        className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-b pb-4 text-xs"
        style={{ borderColor: 'var(--border-line)', color: 'var(--text-muted)' }}
      >
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: '#9B1F37' }} />
          Róża, piwonia, tulipan, lawenda, słonecznik i drzewko cytrusowe — książki
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: '#E8B85A' }} />
          Lampion kinowy i kula — filmy
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: '#B589E8' }} />
          Latarenka wschodnia — seriale
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: '#D95E2E' }} />
          Gwiazda andaluzyjska — gry
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: 'var(--text-main)' }}>
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: '#D49E62' }} />
          Stuknij {getNameAccusative(kluskaName)}, żeby ją pogłaskać
        </span>
      </div>

      <AbanicoDivider label={`Gablota Pieczęci Lakowych (${unlockedCount} / ${badges.length})`} />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {badges.map((badge) => (
          <div
            key={badge.id}
            className="surface-card flex flex-col items-center gap-2.5 rounded-2xl p-5 text-center"
            style={{ opacity: badge.unlocked ? 1 : 0.72 }}
          >
            <WaxSealBadge
              icon={badge.icon}
              color={badge.color}
              size="lg"
              unlocked={badge.unlocked}
              label={badge.title}
            />
            <div className="space-y-1">
              <h3 className="font-serif-display text-lg font-semibold leading-tight" style={{ color: 'var(--text-main)' }}>
                {badge.title}
              </h3>
              <p className="text-xs leading-snug" style={{ color: 'var(--text-muted)' }}>
                {badge.description}
              </p>
              <p
                className="pt-1 text-[11px] font-semibold tabular-nums"
                style={{ color: badge.unlocked ? 'var(--sage)' : 'var(--text-subtle)' }}
              >
                {badge.unlocked ? 'Zdobyta' : badge.progressText}
              </p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
