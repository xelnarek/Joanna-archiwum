import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Copy,
  Eye,
  EyeOff,
  Flower2,
  Image as ImageIcon,
  Pencil,
  Play,
  Plus,
  Quote,
  Search,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import type { CatalogItem, CoverStyle } from '../../types';
import {
  daysBetweenInclusive,
  formatDatePl,
  formatDuration,
  formatDurationShort,
  formatEpisodesCount,
  formatRatingPl,
  getCategoryLabel,
  getNameGenitive,
  getStatusLabel,
  isBookCategory,
  isSeriesCategory,
} from '../../utils/formatters';
import { getItemTotalMinutes, getProgressPercent } from '../../utils/analytics';
import { searchCovers } from '../../utils/covers';
import { CoverArtwork } from '../common/CoverArtwork';
import { RoseRating } from '../common/RoseRating';
import { AbanicoDivider, WaxSealBadge } from '../illustrations/FlamencoArt';

export function ItemDetailDrawer({
  item,
  allItems,
  kluskaName,
  onClose,
  onEdit,
  onDelete,
  onDuplicate,
  onStartTimer,
  onOpenSessionModal,
  onOpenLinkedItem,
  onToggleCoverStyle,
  onSetCoverUrl,
  onIncrementEpisode,
}: {
  item: CatalogItem | null;
  allItems: CatalogItem[];
  kluskaName: string;
  onClose: () => void;
  onEdit: (item: CatalogItem) => void;
  onDelete: (id: string) => void;
  onDuplicate: (item: CatalogItem) => void;
  onStartTimer: (id: string) => void;
  onOpenSessionModal: (item: CatalogItem) => void;
  onOpenLinkedItem: (item: CatalogItem) => void;
  onToggleCoverStyle: (id: string, style: CoverStyle) => void;
  onSetCoverUrl: (id: string, coverUrl: string) => void;
  onIncrementEpisode: (id: string) => void;
}) {
  const [revealSpoiler, setRevealSpoiler] = useState(false);
  const [findingCover, setFindingCover] = useState(false);
  const [coverNotice, setCoverNotice] = useState('');

  if (!item) return null;

  const totalMinutes = getItemTotalMinutes(item);
  const progress = getProgressPercent(item);
  const spanDays = daysBetweenInclusive(item.startDate, item.endDate);
  const linkedItem = item.linkedItemId
    ? allItems.find((other) => other.id === item.linkedItemId && other.id !== item.id) || null
    : null;
  const activeCoverStyle: CoverStyle =
    item.coverStyle === 'botanical' || !item.coverUrl ? 'botanical' : 'poster';

  const handleQuickFindCover = async () => {
    setFindingCover(true);
    setCoverNotice('');
    try {
      const results = await searchCovers(item.title, item.category);
      if (results.length > 0) {
        onSetCoverUrl(item.id, results[0].coverUrl);
        setCoverNotice('Ustawiono znaleziony plakat.');
      } else {
        setCoverNotice('Brak wyników online — użyj edycji.');
      }
    } catch {
      setCoverNotice('Błąd połączenia z wyszukiwarką.');
    } finally {
      setFindingCover(false);
    }
  };

  const getComparisonVerdict = (a: CatalogItem, b: CatalogItem): string => {
    const aBook = isBookCategory(a.category);
    const bBook = isBookCategory(b.category);
    if (a.rating <= 0 || b.rating <= 0) return 'Dodaj obie oceny różami, aby porównać wrażenia.';
    if (a.rating === b.rating) return 'Remis w różach — obie wersje równie zachwycają!';
    const winner = a.rating > b.rating ? a : b;
    const diff = Math.abs(a.rating - b.rating).toFixed(1).replace('.', ',');
    if (aBook !== bBook) {
      return isBookCategory(winner.category)
        ? `Książka wygrywa o ${diff} róży.`
        : `Ekranizacja wygrywa o ${diff} róży.`;
    }
    return `${winner.title} wygrywa o ${diff} róży.`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Szczegóły: ${item.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l p-5 shadow-2xl sm:p-8"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-line)',
          paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        }}
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>{getCategoryLabel(item.category)}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{getStatusLabel(item.status)}</span>
            {item.seriesName && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>
                  {item.seriesName}
                  {item.seriesNumber ? ` #${item.seriesNumber}` : ''}
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij szczegóły"
            className="rounded-lg p-1.5 transition-colors hover:opacity-75"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Hero row */}
        <div className="flex flex-col gap-5 sm:flex-row">
          <div className="mx-auto flex w-36 shrink-0 flex-col gap-2 sm:mx-0">
            <div
              className="h-52 w-36 overflow-hidden rounded-t-[2rem] rounded-b-xl border shadow-md"
              style={{ borderColor: 'var(--border-line)' }}
            >
              <CoverArtwork item={item} />
            </div>
            <div
              className="grid grid-cols-2 overflow-hidden rounded-lg border text-[11px] font-medium"
              style={{ borderColor: 'var(--border-line)' }}
            >
              <button
                type="button"
                onClick={() => {
                  if (item.coverUrl) onToggleCoverStyle(item.id, 'poster');
                  else handleQuickFindCover();
                }}
                disabled={findingCover}
                className="inline-flex items-center justify-center gap-1 py-1.5 transition-colors"
                style={{
                  backgroundColor: activeCoverStyle === 'poster' ? 'var(--accent)' : 'var(--bg-linen)',
                  color: activeCoverStyle === 'poster' ? 'var(--accent-text)' : 'var(--text-muted)',
                }}
                title={item.coverUrl ? 'Pokaż plakat lub okładkę' : 'Znajdź okładkę online'}
              >
                {item.coverUrl ? <ImageIcon className="h-3 w-3" /> : <Search className="h-3 w-3" />}
                <span>{findingCover ? '…' : 'Plakat'}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleCoverStyle(item.id, 'botanical')}
                className="inline-flex items-center justify-center gap-1 border-l py-1.5 transition-colors"
                style={{
                  borderColor: 'var(--border-line)',
                  backgroundColor: activeCoverStyle === 'botanical' ? 'var(--accent)' : 'var(--bg-linen)',
                  color: activeCoverStyle === 'botanical' ? 'var(--accent-text)' : 'var(--text-muted)',
                }}
                title="Pokaż botaniczną okładkę SVG"
              >
                <Flower2 className="h-3 w-3" />
                <span>SVG</span>
              </button>
            </div>
            {coverNotice && (
              <p className="text-center text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {coverNotice}
              </p>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2.5">
            <h2 className="font-serif-display text-3xl font-semibold leading-tight text-balance" style={{ color: 'var(--text-main)' }}>
              {item.title}
            </h2>
            <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
              {item.creator}
            </p>
            <RoseRating value={item.rating} readOnly showLabel size={20} />

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>{item.genre}</span>
              <span aria-hidden="true">·</span>
              <span>{item.platform}</span>
              {item.companion && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{item.companion}</span>
                </>
              )}
              {item.source && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{item.source}</span>
                </>
              )}
            </div>

            {(item.kluskaApproved || item.isFavoriteOfYear || item.wouldReplayOrReread) && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {item.isFavoriteOfYear && (
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--gold)' }}>
                    <WaxSealBadge icon="star" color="#A67B35" size="sm" />
                    <span>Perła Roku</span>
                  </div>
                )}
                {item.kluskaApproved && (
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--terracotta)' }}>
                    <WaxSealBadge icon="kluska" color="#C0654A" size="sm" />
                    <span>Certyfikat {getNameGenitive(kluskaName)}</span>
                  </div>
                )}
                {item.wouldReplayOrReread && (
                  <span className="text-xs font-medium" style={{ color: 'var(--sage)' }}>
                    Chętnie wrócę
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(item)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edytuj</span>
          </button>
          <button
            type="button"
            onClick={() => onStartTimer(item.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap hover:opacity-80"
            style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            <Play className="h-3.5 w-3.5" />
            <span>Start timera</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenSessionModal(item)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap hover:opacity-80"
            style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Dodaj sesję</span>
          </button>
          <button
            type="button"
            onClick={() => onDuplicate(item)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap hover:opacity-80"
            style={{ borderColor: 'var(--border-line)', color: 'var(--text-muted)' }}
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Duplikuj</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onDelete(item.id);
              onClose();
            }}
            aria-label={`Usuń ${item.title}`}
            className="ml-auto inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap hover:opacity-80"
            style={{ borderColor: 'var(--border-line)', color: '#9E2A3B' }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Usuń</span>
          </button>
        </div>

        <AbanicoDivider />

        {/* Key metrics */}
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs" style={{ color: 'var(--text-muted)' }}>Czas</dt>
            <dd className="font-semibold tabular-nums" style={{ color: 'var(--text-main)' }}>
              {totalMinutes > 0 ? formatDuration(totalMinutes) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs" style={{ color: 'var(--text-muted)' }}>Postęp</dt>
            <dd className="font-semibold tabular-nums" style={{ color: 'var(--text-main)' }}>
              {isSeriesCategory(item.category) && item.totalEpisodes
                ? `${item.currentEpisode ?? 0} / ${item.totalEpisodes} odc.`
                : item.pages
                  ? `${item.currentPage ?? (item.status === 'completed' ? item.pages : 0)} / ${item.pages} str.`
                  : `${progress}%`}
            </dd>
          </div>
          <div>
            <dt className="text-xs" style={{ color: 'var(--text-muted)' }}>Daty</dt>
            <dd className="font-medium tabular-nums" style={{ color: 'var(--text-main)' }}>
              {spanDays ? `${spanDays} dni` : formatDatePl(item.startDate || item.endDate)}
            </dd>
          </div>
        </dl>

        {/* Series Episode Quick Control */}
        {isSeriesCategory(item.category) && (
          <div
            className="mt-5 rounded-xl border p-4"
            style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-main)' }}>
                  <Tv className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  <span>
                    Postęp serialu
                    {item.totalSeasons ? ` · Sezon ${item.currentSeason ?? 1} z ${item.totalSeasons}` : ''}
                  </span>
                </p>
                <p className="mt-0.5 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {item.totalEpisodes
                    ? `Obejrzano ${item.currentEpisode ?? 0} z ${formatEpisodesCount(item.totalEpisodes)} (${progress}%)`
                    : `Obejrzano ${formatEpisodesCount(item.currentEpisode ?? 0)}`}
                </p>
              </div>
              {(!item.totalEpisodes || (item.currentEpisode ?? 0) < item.totalEpisodes) && (
                <button
                  type="button"
                  onClick={() => onIncrementEpisode(item.id)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>+1 odcinek</span>
                </button>
              )}
            </div>
            {item.totalEpisodes && item.totalEpisodes > 0 && (
              <div
                className="mt-3 h-2 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--border-line)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${progress}%`, backgroundColor: 'var(--accent)' }}
                />
              </div>
            )}
          </div>
        )}

        {/* Linked Book vs Movie/Series Comparison Card */}
        {linkedItem && (
          <div
            className="mt-5 rounded-xl border p-4"
            style={{ borderColor: 'var(--gold)', backgroundColor: 'var(--gold-soft)' }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-main)' }}>
                <ArrowLeftRight className="h-3.5 w-3.5" style={{ color: 'var(--gold)' }} />
                <span>Porównanie: {getCategoryLabel(item.category)} ↔ {getCategoryLabel(linkedItem.category)}</span>
              </p>
              <button
                type="button"
                onClick={() => onOpenLinkedItem(linkedItem)}
                className="text-xs font-semibold underline-offset-2 hover:underline"
                style={{ color: 'var(--accent)' }}
              >
                Przejdź →
              </button>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              {[item, linkedItem].map((entry, idx) => (
                <React.Fragment key={entry.id}>
                  {idx === 1 && (
                    <span className="font-serif-display text-sm italic font-semibold" style={{ color: 'var(--gold)' }}>
                      vs
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => idx === 1 && onOpenLinkedItem(entry)}
                    className={`flex items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors ${
                      idx === 1 ? 'hover:bg-black/5 cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <div
                      className="h-14 w-10 shrink-0 overflow-hidden rounded-t-lg rounded-b-sm border"
                      style={{ borderColor: 'var(--border-line)' }}
                    >
                      <CoverArtwork item={entry} iconOnly />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                        {getCategoryLabel(entry.category)}
                      </p>
                      <p className="truncate text-xs font-semibold tabular-nums" style={{ color: 'var(--text-main)' }}>
                        {entry.rating > 0 ? `${formatRatingPl(entry.rating)} / 5 róż` : 'Brak oceny'}
                      </p>
                      <p className="truncate text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {getItemTotalMinutes(entry) > 0 ? formatDurationShort(getItemTotalMinutes(entry)) : '—'}
                      </p>
                    </div>
                  </button>
                </React.Fragment>
              ))}
            </div>
            <p className="mt-2.5 text-center font-serif-display text-sm italic" style={{ color: 'var(--text-main)' }}>
              {getComparisonVerdict(item, linkedItem)}
            </p>
          </div>
        )}

        {/* Sub-ratings */}
        {item.subRatings && (item.subRatings.story || item.subRatings.atmosphere || item.subRatings.emotions || item.subRatings.artOrStyle) && (
          <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border p-4" style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}>
            {item.subRatings.story !== undefined && (
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Fabuła</span>
                <RoseRating value={item.subRatings.story} readOnly size={14} />
              </div>
            )}
            {item.subRatings.atmosphere !== undefined && (
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Klimat</span>
                <RoseRating value={item.subRatings.atmosphere} readOnly size={14} />
              </div>
            )}
            {item.subRatings.emotions !== undefined && (
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Emocje</span>
                <RoseRating value={item.subRatings.emotions} readOnly size={14} />
              </div>
            )}
            {item.subRatings.artOrStyle !== undefined && (
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Styl / Grafika</span>
                <RoseRating value={item.subRatings.artOrStyle} readOnly size={14} />
              </div>
            )}
          </div>
        )}

        {/* Quote */}
        {item.favoriteQuote && (
          <blockquote
            className="mt-5 border-y py-4 text-center font-serif-display text-xl italic leading-relaxed"
            style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            <Quote className="mx-auto mb-1.5 h-4 w-4 opacity-50" style={{ color: 'var(--gold)' }} />
            „{item.favoriteQuote}”
          </blockquote>
        )}

        {/* Review with optional spoiler guard */}
        {item.shortReview && (
          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Recenzja
              </h3>
              {item.hasSpoilers && (
                <button
                  type="button"
                  onClick={() => setRevealSpoiler((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium"
                  style={{ color: 'var(--accent)' }}
                >
                  {revealSpoiler ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{revealSpoiler ? 'Ukryj spojler' : 'Pokaż spojler'}</span>
                </button>
              )}
            </div>
            <p
              className={`text-sm leading-relaxed transition-all ${
                item.hasSpoilers && !revealSpoiler ? 'select-none blur-sm' : ''
              }`}
              style={{ color: 'var(--text-main)' }}
            >
              {item.shortReview}
            </p>
          </div>
        )}

        {/* Handwritten personal comment */}
        {item.personalComment && (
          <div
            className="mt-5 rounded-xl border p-4"
            style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-paper)' }}
          >
            <p className="mb-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Notatka na marginesie
            </p>
            <p className="font-handwriting text-2xl leading-snug" style={{ color: 'var(--accent)' }}>
              {item.personalComment}
            </p>
          </div>
        )}

        {/* Mood tags as clean unboxed text */}
        {item.moodTags.length > 0 && (
          <p className="mt-4 text-xs" style={{ color: 'var(--text-muted)' }}>
            Nastrój: {item.moodTags.join(' · ')}
          </p>
        )}

        {/* Memory gallery */}
        {item.memories && item.memories.length > 0 && (
          <div className="mt-6 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Wspomnienia
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {item.memories.map((m) => (
                <figure key={m.id} className="space-y-1">
                  <img
                    src={m.dataUrl}
                    alt={m.caption || 'Wspomnienie'}
                    className="h-24 w-full rounded-lg border object-cover"
                    style={{ borderColor: 'var(--border-line)' }}
                  />
                  {m.caption && (
                    <figcaption className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {m.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        )}

        {/* Session history */}
        <div className="mt-6 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Historia sesji ({item.sessions.length})
          </h3>
          {item.sessions.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Brak zapisanych sesji dla tego tytułu.
            </p>
          ) : (
            <ul className="divide-y rounded-xl border" style={{ borderColor: 'var(--border-line)' }}>
              {item.sessions
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((s) => (
                  <li key={s.id} className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs">
                    <div>
                      <span className="font-medium tabular-nums" style={{ color: 'var(--text-main)' }}>
                        {formatDatePl(s.date)}
                      </span>
                      {s.note && (
                        <p className="mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          {s.note}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
                      {s.minutes} min
                      {s.pagesRead ? ` · ${s.pagesRead} str.` : ''}
                      {s.episodesWatched ? ` · ${s.episodesWatched} odc.` : ''}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
