import { useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowUpDown, BookMarked, LayoutGrid, List } from 'lucide-react';
import type { CatalogItem, Category, ItemStatus, YearFilter } from '../types';
import { filterItemsByYear, getItemTotalMinutes } from '../utils/analytics';
import {
  formatDurationShort,
  formatRatingPl,
  getCategoryLabel,
  getNameGenitive,
  getNameInstrumental,
  getStatusLabel,
  isSeriesCategory,
} from '../utils/formatters';
import { CoverArtwork } from '../components/common/CoverArtwork';
import { RoseRating } from '../components/common/RoseRating';
import { WaxSealBadge } from '../components/illustrations/FlamencoArt';

type CatalogMode = 'shelf' | 'table' | 'series';
type SortKey = 'title' | 'rating' | 'hours' | 'endDate';

export function CatalogView({
  items,
  yearFilter,
  defaultYear,
  globalSearch,
  kluskaName,
  onOpenItem,
}: {
  items: CatalogItem[];
  yearFilter: YearFilter;
  defaultYear: number;
  globalSearch: string;
  kluskaName: string;
  onOpenItem: (item: CatalogItem) => void;
}) {
  const [mode, setMode] = useState<CatalogMode>('shelf');
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ItemStatus | 'all'>('all');
  const [genreFilter, setGenreFilter] = useState('all');
  const [companionFilter, setCompanionFilter] = useState('all');
  const [onlyKluska, setOnlyKluska] = useState(false);
  const [onlyPearls, setOnlyPearls] = useState(false);
  const [onlyReplay, setOnlyReplay] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<SortKey>('endDate');
  const [sortAsc, setSortAsc] = useState(false);

  const scoped = useMemo(() => filterItemsByYear(items, yearFilter, defaultYear), [items, yearFilter, defaultYear]);
  const genres = useMemo(() => Array.from(new Set(scoped.map((i) => i.genre).filter(Boolean))).sort(), [scoped]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return scoped
      .filter((item) => {
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (genreFilter !== 'all' && item.genre !== genreFilter) return false;
        if (companionFilter !== 'all' && item.companion !== companionFilter) return false;
        if (onlyKluska && !item.kluskaApproved) return false;
        if (onlyPearls && !item.isFavoriteOfYear) return false;
        if (onlyReplay && !item.wouldReplayOrReread) return false;
        if (minRating > 0 && item.rating < minRating) return false;
        if (q) {
          const hay = [
            item.title,
            item.creator,
            item.genre,
            item.platform,
            item.seriesName || '',
            item.shortReview,
            item.personalComment,
            item.favoriteQuote || '',
            item.moodTags.join(' '),
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1;
        if (sortBy === 'title') return a.title.localeCompare(b.title, 'pl') * dir;
        if (sortBy === 'rating') return (a.rating - b.rating) * dir;
        if (sortBy === 'hours') return (getItemTotalMinutes(a) - getItemTotalMinutes(b)) * dir;
        return (a.endDate || a.startDate || '').localeCompare(b.endDate || b.startDate || '') * dir;
      });
  }, [
    scoped,
    categoryFilter,
    statusFilter,
    genreFilter,
    companionFilter,
    onlyKluska,
    onlyPearls,
    onlyReplay,
    minRating,
    globalSearch,
    sortBy,
    sortAsc,
  ]);

  const seriesGroups = useMemo(() => {
    const map = new Map<string, CatalogItem[]>();
    for (const item of filtered) {
      const key = item.seriesName?.trim() || 'Samodzielne historie';
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return Array.from(map.entries()).sort((a, b) =>
      a[0] === 'Samodzielne historie' ? 1 : b[0] === 'Samodzielne historie' ? -1 : a[0].localeCompare(b[0], 'pl')
    );
  }, [filtered]);

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) setSortAsc((v) => !v);
    else {
      setSortBy(key);
      setSortAsc(key === 'title');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            {filtered.length} z {scoped.length} pozycji
          </p>
          <h1 className="font-serif-display text-3xl font-semibold sm:text-4xl" style={{ color: 'var(--text-main)' }}>
            Katalog Opowieści
          </h1>
        </div>

        {/* View switcher */}
        <div className="inline-flex rounded-xl border p-1" style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}>
          {([
            { id: 'shelf', label: 'Biblioteczka', icon: LayoutGrid },
            { id: 'table', label: 'Dziennik', icon: List },
            { id: 'series', label: 'Serie / Sagi', icon: BookMarked },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors"
                style={{
                  backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="surface-card space-y-3 rounded-2xl p-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <select
            aria-label="Filtruj po kategorii"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as Category | 'all')}
            className="rounded-lg border px-2.5 py-2 text-xs"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            <option value="all">Wszystkie typy</option>
            <option value="book">Książka</option>
            <option value="ebook">E-book</option>
            <option value="audiobook">Audiobook</option>
            <option value="movie">Film</option>
            <option value="series">Serial</option>
            <option value="game">Gra</option>
            <option value="dlc">DLC / Dodatek</option>
          </select>

          <select
            aria-label="Filtruj po statusie"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ItemStatus | 'all')}
            className="rounded-lg border px-2.5 py-2 text-xs"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            <option value="all">Wszystkie statusy</option>
            <option value="completed">Ukończone</option>
            <option value="in_progress">W trakcie</option>
            <option value="wishlist">Lista marzeń</option>
            <option value="paused">Wstrzymane</option>
            <option value="abandoned">Porzucone</option>
          </select>

          <select
            aria-label="Filtruj po gatunku"
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            className="rounded-lg border px-2.5 py-2 text-xs"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            <option value="all">Wszystkie gatunki</option>
            {genres.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>

          <select
            aria-label="Filtruj po towarzyszu"
            value={companionFilter}
            onChange={(e) => setCompanionFilter(e.target.value)}
            className="rounded-lg border px-2.5 py-2 text-xs"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            <option value="all">Dowolny towarzysz</option>
            <option value="z Kluską">z {getNameInstrumental(kluskaName)}</option>
            <option value="z mężem">z mężem</option>
            <option value="solo">Solo</option>
            <option value="klub / znajomi">klub / znajomi</option>
          </select>

          <select
            aria-label="Minimalna ocena"
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            className="rounded-lg border px-2.5 py-2 text-xs"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            <option value={0}>Dowolna ocena</option>
            <option value={4}>Od 4 róż</option>
            <option value={4.5}>Od 4,5 róży</option>
            <option value={5}>Tylko 5 róż</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs" style={{ color: 'var(--text-main)' }}>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={onlyKluska} onChange={(e) => setOnlyKluska(e.target.checked)} />
            <span>Certyfikat {getNameGenitive(kluskaName)}</span>
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={onlyPearls} onChange={(e) => setOnlyPearls(e.target.checked)} />
            <span>Perły Roku</span>
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={onlyReplay} onChange={(e) => setOnlyReplay(e.target.checked)} />
            <span>Do powrotu</span>
          </label>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="surface-linen rounded-2xl p-12 text-center">
          <p className="font-serif-display text-2xl italic" style={{ color: 'var(--text-muted)' }}>
            Nie znaleziono żadnych opowieści dla tych filtrów.
          </p>
        </div>
      ) : mode === 'shelf' ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenItem(item)}
              className="surface-card surface-card-interactive group relative flex flex-col overflow-hidden rounded-t-[2rem] rounded-b-xl p-2.5 text-left hover:-translate-y-1"
            >
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-t-[1.55rem] rounded-b-md">
                <CoverArtwork item={item} />
                {item.isFavoriteOfYear && (
                  <div className="absolute top-2 right-2">
                    <WaxSealBadge icon="star" color="#A67B35" size="sm" label="Perła Roku" />
                  </div>
                )}
              </div>
                <div className="mt-2.5 flex flex-1 flex-col justify-between gap-1 px-1 pb-1">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--gold)' }}>
                        {getCategoryLabel(item.category)}
                      </p>
                      {item.linkedItemId && (
                        <span
                          className="inline-flex items-center gap-0.5 text-[10px] font-medium"
                          style={{ color: 'var(--accent)' }}
                          title="Powiązana książka / ekranizacja"
                        >
                          <ArrowLeftRight className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>
                    <h3 className="line-clamp-2 font-serif-display text-lg font-semibold leading-tight" style={{ color: 'var(--text-main)' }}>
                      {item.title}
                    </h3>
                    <p className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                      {item.creator}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <RoseRating value={item.rating} readOnly size={13} />
                    <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {isSeriesCategory(item.category) && item.totalEpisodes
                        ? `${item.currentEpisode ?? 0}/${item.totalEpisodes} odc.`
                        : getItemTotalMinutes(item) > 0
                          ? formatDurationShort(getItemTotalMinutes(item))
                          : getStatusLabel(item.status)}
                    </span>
                  </div>
                </div>
            </button>
          ))}
        </div>
      ) : mode === 'table' ? (
        <div className="surface-card overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border-line)', color: 'var(--text-muted)' }}>
                <th className="px-4 py-3 font-medium">
                  <button type="button" onClick={() => toggleSort('title')} className="inline-flex items-center gap-1 hover:opacity-80">
                    <span>Tytuł</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 font-medium">Typ · Status</th>
                <th className="px-4 py-3 font-medium">Gatunek</th>
                <th className="px-4 py-3 font-medium">
                  <button type="button" onClick={() => toggleSort('hours')} className="inline-flex items-center gap-1 hover:opacity-80">
                    <span>Czas</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 font-medium">
                  <button type="button" onClick={() => toggleSort('rating')} className="inline-flex items-center gap-1 hover:opacity-80">
                    <span>Ocena</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 font-medium">
                  <button type="button" onClick={() => toggleSort('endDate')} className="inline-flex items-center gap-1 hover:opacity-80">
                    <span>Rok</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-line)' }}>
              {filtered.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => onOpenItem(item)}
                  className="cursor-pointer transition-colors hover:bg-[var(--bg-linen)]/60"
                >
                  <td className="px-4 py-3">
                    <p className="font-serif-display text-base font-semibold" style={{ color: 'var(--text-main)' }}>
                      {item.title}
                    </p>
                    <p style={{ color: 'var(--text-muted)' }}>{item.creator}</p>
                  </td>
                  <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                    {getCategoryLabel(item.category)} · {getStatusLabel(item.status)}
                  </td>
                  <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                    {item.genre}
                  </td>
                  <td className="px-4 py-3 tabular-nums" style={{ color: 'var(--text-main)' }}>
                    {getItemTotalMinutes(item) > 0 ? formatDurationShort(getItemTotalMinutes(item)) : '—'}
                  </td>
                  <td className="px-4 py-3 tabular-nums" style={{ color: 'var(--accent)' }}>
                    {formatRatingPl(item.rating)}
                  </td>
                  <td className="px-4 py-3 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {item.endDate?.slice(0, 4) || item.year}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-6">
          {seriesGroups.map(([series, group]) => (
            <section key={series} className="space-y-3">
              <h3 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
                {series} <span className="text-sm font-normal" style={{ color: 'var(--text-muted)' }}>({group.length})</span>
              </h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-5">
                {group.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenItem(item)}
                    className="surface-card flex flex-col overflow-hidden rounded-t-[1.75rem] rounded-b-xl p-2 text-left transition-transform hover:-translate-y-1"
                  >
                    <div className="aspect-[2/3] w-full overflow-hidden rounded-t-[1.35rem] rounded-b-md">
                      <CoverArtwork item={item} compact />
                    </div>
                    <p className="mt-2 truncate font-serif-display text-base font-semibold" style={{ color: 'var(--text-main)' }}>
                      {item.title}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
