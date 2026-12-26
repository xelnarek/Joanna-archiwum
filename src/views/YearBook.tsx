import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  Printer,
  Quote,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { BookCoverColor, CatalogItem, YearBookRecord } from '../types';
import { computeAchievements, computeYearStats, getItemTotalMinutes } from '../utils/analytics';
import {
  calculateBookTowerCm,
  formatBooksCount,
  formatDatePl,
  formatDuration,
  formatGamesCount,
  formatMoviesCount,
  formatRatingPl,
  formatSeriesCount,
  formatTowerComparison,
  getNameGenitive,
  getNameInstrumental,
  isBookCategory,
  isGameCategory,
  isMovieCategory,
  isSeriesCategory,
  todayIso,
} from '../utils/formatters';
import { playPaperFlipSound } from '../utils/paperSound';
import { downloadDataUrl, generateWrappedPng, type WrappedFormat } from '../utils/wrappedCanvas';
import { CoverArtwork } from '../components/common/CoverArtwork';
import { DictationButton } from '../components/common/DictationButton';
import { RoseRating } from '../components/common/RoseRating';
import { SignaturePad } from '../components/common/SignaturePad';
import { BloomingGarden } from '../components/illustrations/BloomingGarden';
import { AbanicoDivider, AzulejoCorner, BotanicalMotifSvg, WaxSealBadge } from '../components/illustrations/FlamencoArt';

const COVER_THEME: Record<
  BookCoverColor,
  { label: string; bg: string; spine: string; foil: string; edge: string }
> = {
  burgundy: { label: 'Karmazyn', bg: 'linear-gradient(155deg, #6E1926 0%, #440F17 100%)', spine: '#4B1019', foil: '#E2BD7F', edge: '#8C2736' },
  olive: { label: 'Szałwia', bg: 'linear-gradient(155deg, #3E5743 0%, #243628 100%)', spine: '#283B2C', foil: '#DFC58E', edge: '#526E57' },
  velvet: { label: 'Aksamit', bg: 'linear-gradient(155deg, #271B20 0%, #140D10 100%)', spine: '#171013', foil: '#D8A97C', edge: '#412F36' },
  terracotta: { label: 'Terakota', bg: 'linear-gradient(155deg, #9C4E38 0%, #632D1E 100%)', spine: '#6A3222', foil: '#F1D4A6', edge: '#B7634B' },
};

interface BookPage {
  id: string;
  section: string;
  title: string;
  render: (forPrint?: boolean) => React.ReactNode;
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export function YearBookView({
  availableYears,
  selectedYear,
  onSelectYear,
  items,
  yearBooks,
  onUpdateYearBook,
  userName,
  kluskaName,
  paperSoundEnabled,
  onTogglePaperSound,
  onOpenItem,
  onCelebrate,
}: {
  availableYears: number[];
  selectedYear: number;
  onSelectYear: (year: number) => void;
  items: CatalogItem[];
  yearBooks: Record<number, YearBookRecord>;
  onUpdateYearBook: (year: number, patch: Partial<YearBookRecord>) => void;
  userName: string;
  kluskaName: string;
  paperSoundEnabled: boolean;
  onTogglePaperSound: () => void;
  onOpenItem: (item: CatalogItem) => void;
  onCelebrate: (msg: string) => void;
}) {
  const [pageIndex, setPageIndex] = useState(0);
  const [flipDir, setFlipDir] = useState<'next' | 'prev'>('next');
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 768 : false));
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [wrappedFormat, setWrappedFormat] = useState<WrappedFormat>('story');
  const [wrappedPreview, setWrappedPreview] = useState<string>('');
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setPageIndex(0);
  }, [selectedYear]);

  const record: YearBookRecord = yearBooks[selectedYear] ?? {
    coverColor: 'burgundy',
    createdDate: `${selectedYear}-01-01`,
    isSealed: false,
  };

  const coverTheme = COVER_THEME[record.coverColor] ?? COVER_THEME.burgundy;

  const yearItems = useMemo(
    () =>
      items.filter((i) => {
        if (i.status !== 'completed') return false;
        const effYear = i.endDate && /^\d{4}/.test(i.endDate) ? Number(i.endDate.slice(0, 4)) : i.year;
        return effYear === selectedYear;
      }),
    [items, selectedYear]
  );

  const stats = useMemo(() => computeYearStats(items, selectedYear, selectedYear), [items, selectedYear]);
  const badges = useMemo(() => computeAchievements(items, selectedYear), [items, selectedYear]);
  const unlockedBadges = badges.filter((b) => b.unlocked);
  const completedBooks = yearItems.filter((i) => isBookCategory(i.category));
  const completedMovies = yearItems.filter((i) => isMovieCategory(i.category));
  const completedSeries = yearItems.filter((i) => isSeriesCategory(i.category));
  const completedGames = yearItems.filter((i) => isGameCategory(i.category));
  const completedVisuals = [...completedMovies, ...completedSeries, ...completedGames];
  const visualTabLabel =
    completedSeries.length > 0
      ? 'Ekran / Gry'
      : completedMovies.length > 0 && completedGames.length === 0
        ? 'Filmy'
        : completedMovies.length > 0
          ? 'Filmy / Gry'
          : 'Gry';
  const visualHeading =
    completedSeries.length > 0
      ? 'Filmy, Seriale i Gry'
      : completedMovies.length > 0 && completedGames.length === 0
        ? 'Filmy Ukończone'
        : completedMovies.length > 0
          ? 'Filmy i Gry'
          : 'Gry Ukończone';
  const topPearls = yearItems
    .slice()
    .sort((a, b) => (Number(b.isFavoriteOfYear) - Number(a.isFavoriteOfYear)) || b.rating - a.rating)
    .slice(0, 3);
  const quotes = yearItems.filter((i) => i.favoriteQuote && i.favoriteQuote.trim());

  const pages: BookPage[] = useMemo(() => {
    const list: BookPage[] = [];

    // 1. Hard Cover
    list.push({
      id: 'cover',
      section: 'Okładka',
      title: `Księga Opowieści ${selectedYear}`,
      render: () => (
        <div
          className="relative flex h-full min-h-[470px] flex-col items-center justify-between overflow-hidden rounded-l-xl p-8 text-center"
          style={{
            background: coverTheme.bg,
            color: coverTheme.foil,
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)',
          }}
        >
          <div
            className="pointer-events-none absolute inset-3.5 rounded-t-[26%] rounded-b-lg border"
            style={{ borderColor: coverTheme.foil, opacity: 0.42 }}
          />
          <div className="relative z-10 pt-3 text-[11px] font-medium uppercase tracking-[0.24em] opacity-85">
            Tom {selectedYear} · Ogród Opowieści
          </div>
          <div className="relative z-10 flex flex-col items-center gap-4">
            <BotanicalMotifSvg motif="rose" color={coverTheme.foil} className="h-16 w-16" />
            <h2 className="font-serif-display text-3xl font-semibold italic leading-tight sm:text-4xl">
              {record.customTitle || `Księga Opowieści ${userName === 'Joanna' ? 'Joanny' : userName}`}
            </h2>
            <p className="font-serif-display text-2xl tracking-[0.14em] tabular-nums">{selectedYear}</p>
            <p className="text-xs opacity-80">Libros, Cine, Series y {kluskaName}</p>
          </div>
          <div className="relative z-10 flex flex-col items-center gap-2">
            <WaxSealBadge
              icon={record.isSealed ? 'seal' : 'kluska'}
              color={record.isSealed ? '#841C31' : '#A67B35'}
              size="md"
              label={record.isSealed ? 'Tom zapieczętowany' : `Pieczęć ${getNameGenitive(kluskaName)}`}
            />
            {record.isSealed && (
              <span className="text-[11px] tracking-wider opacity-85">
                Zapieczętowano {formatDatePl(record.sealedDate)}
              </span>
            )}
          </div>
        </div>
      ),
    });

    // 2. Ex Libris
    list.push({
      id: 'exlibris',
      section: 'Okładka',
      title: 'Ex Libris',
      render: () => (
        <div className="relative flex h-full min-h-[470px] flex-col justify-between p-6 sm:p-8">
          <AzulejoCorner className="absolute top-3 left-3 h-7 w-7" position="tl" />
          <AzulejoCorner className="absolute top-3 right-3 h-7 w-7" position="tr" />
          <div className="text-center pt-4">
            <p className="text-xs uppercase tracking-[0.22em]" style={{ color: 'var(--gold)' }}>
              Ex Libris
            </p>
            <h3 className="mt-2 font-serif-display text-3xl font-semibold italic" style={{ color: 'var(--text-main)' }}>
              Ten rocznik należy do {userName === 'Joanna' ? 'Joanny' : userName}
            </h3>
            <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              Data założenia tomu: {formatDatePl(record.createdDate || `${selectedYear}-01-01`)}
            </p>
          </div>
          <div className="my-4">
            <AbanicoDivider label={`Rok ${selectedYear}`} />
          </div>
          <div className="space-y-3">
            <SignaturePad
              label={`Twój podpis w Księdze ${selectedYear}`}
              value={record.signatureDataUrl}
              onChange={(sig) => onUpdateYearBook(selectedYear, { signatureDataUrl: sig })}
              compact
            />
            <p className="text-center font-serif-display text-sm italic" style={{ color: 'var(--text-muted)' }}>
              {[
                formatBooksCount(completedBooks.length),
                completedMovies.length > 0 ? formatMoviesCount(completedMovies.length) : null,
                completedSeries.length > 0 ? formatSeriesCount(completedSeries.length) : null,
                completedGames.length > 0 || (completedMovies.length === 0 && completedSeries.length === 0)
                  ? formatGamesCount(completedGames.length)
                  : null,
                formatDuration(stats.totalMinutes),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>
      ),
    });

    // 3. Preface Left — Husband dedication
    list.push({
      id: 'preface-husband',
      section: 'Przedmowa',
      title: 'Słowo od Męża',
      render: () => (
        <div className="flex h-full min-h-[470px] flex-col justify-between p-6 sm:p-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: 'var(--gold)' }}>
              Dedykacja
            </p>
            <h3 className="mt-1 font-serif-display text-3xl font-semibold italic" style={{ color: 'var(--accent)' }}>
              Słowo od Męża
            </h3>
            <textarea
              rows={6}
              value={record.husbandDedication || ''}
              onChange={(e) => onUpdateYearBook(selectedYear, { husbandDedication: e.target.value })}
              placeholder="Wpisz ciepłą dedykację na początek tego rocznika…"
              className="mt-4 w-full resize-none rounded-xl border border-dashed bg-transparent p-3 font-handwriting text-2xl leading-snug"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-main)' }}
            />
          </div>
          <div className="mt-4">
            <SignaturePad
              label="Podpis dedykacji"
              value={record.husbandSignatureDataUrl}
              onChange={(sig) => onUpdateYearBook(selectedYear, { husbandSignatureDataUrl: sig })}
              compact
            />
          </div>
        </div>
      ),
    });

    // 4. Preface Right — Joanna's preface
    list.push({
      id: 'preface-joanna',
      section: 'Przedmowa',
      title: `Przedmowa ${userName === 'Joanna' ? 'Joanny' : userName}`,
      render: () => (
        <div className="flex h-full min-h-[470px] flex-col justify-between p-6 sm:p-8">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-[0.2em]" style={{ color: 'var(--gold)' }}>
                  Wstęp
                </p>
                <h3 className="mt-1 font-serif-display text-3xl font-semibold italic" style={{ color: 'var(--text-main)' }}>
                  Przedmowa {userName === 'Joanna' ? 'Joanny' : userName}
                </h3>
              </div>
              <DictationButton
                onTranscript={(t) =>
                  onUpdateYearBook(selectedYear, { preface: record.preface ? `${record.preface} ${t}` : t })
                }
              />
            </div>
            <textarea
              rows={9}
              value={record.preface || ''}
              onChange={(e) => onUpdateYearBook(selectedYear, { preface: e.target.value })}
              placeholder={`Z czym wchodzisz w rok ${selectedYear}? Jakie historie czekają na półce?`}
              className="w-full resize-none rounded-xl border border-dashed bg-transparent p-3 font-handwriting text-2xl leading-snug"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-main)' }}
            />
          </div>
          <p className="text-right font-serif-display text-sm italic" style={{ color: 'var(--text-muted)' }}>
            Zaczynamy kolejny rozdział…
          </p>
        </div>
      ),
    });

    // 5. Chapter I — Year in Numbers
    const towerCm = calculateBookTowerCm(stats.totalPages);
    list.push({
      id: 'stats',
      section: 'Statystyki',
      title: 'Rozdział I — Rok w liczbach',
      render: (forPrint) => (
        <div className="flex h-full min-h-[470px] flex-col justify-between p-6 sm:p-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: 'var(--gold)' }}>
              Rozdział I
            </p>
            <h3 className="mt-1 font-serif-display text-3xl font-semibold" style={{ color: 'var(--text-main)' }}>
              Rok {selectedYear} w liczbach
            </h3>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <div className="border-b pb-3" style={{ borderColor: 'var(--border-line)' }}>
                <p className="font-serif-display text-4xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                  {Math.round(stats.totalMinutes / 60)}h
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {[
                    `Książki: ${Math.round(stats.bookMinutes / 60)}h`,
                    stats.movieMinutes > 0 ? `Filmy: ${Math.round(stats.movieMinutes / 60)}h` : null,
                    stats.seriesMinutes > 0 ? `Seriale: ${Math.round(stats.seriesMinutes / 60)}h` : null,
                    stats.gameMinutes > 0 || (stats.movieMinutes === 0 && stats.seriesMinutes === 0)
                      ? `Gry: ${Math.round(stats.gameMinutes / 60)}h`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className="border-b pb-3" style={{ borderColor: 'var(--border-line)' }}>
                <p className="font-serif-display text-4xl font-bold tabular-nums" style={{ color: 'var(--sage)' }}>
                  {stats.completedCount}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {[
                    formatBooksCount(completedBooks.length),
                    completedMovies.length > 0 ? formatMoviesCount(completedMovies.length) : null,
                    completedSeries.length > 0 ? formatSeriesCount(completedSeries.length) : null,
                    completedGames.length > 0 || (completedMovies.length === 0 && completedSeries.length === 0)
                      ? formatGamesCount(completedGames.length)
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className="border-b pb-3" style={{ borderColor: 'var(--border-line)' }}>
                <p className="font-serif-display text-4xl font-bold tabular-nums" style={{ color: 'var(--terracotta)' }}>
                  {formatRatingPl(stats.avgRating)}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Średnia ocena róż</p>
              </div>
              <div className="border-b pb-3" style={{ borderColor: 'var(--border-line)' }}>
                <p className="font-serif-display text-4xl font-bold tabular-nums" style={{ color: 'var(--gold)' }}>
                  {stats.totalPages}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Przeczytane strony</p>
              </div>
            </div>
            <p className="mt-4 font-serif-display text-sm italic" style={{ color: 'var(--text-muted)' }}>
              Wieża z książek: {formatTowerComparison(towerCm, kluskaName)}
            </p>
          </div>
          <div className="mt-4 h-36 w-full">
            {forPrint ? (
              <div className="flex h-full items-end gap-1.5 border-b pb-1" style={{ borderColor: 'var(--border-line)' }}>
                {stats.monthlyData.map((m) => {
                  const total = m.booksHours + m.moviesHours + m.seriesHours + m.gamesHours;
                  const maxH = Math.max(
                    1,
                    ...stats.monthlyData.map((x) => x.booksHours + x.moviesHours + x.seriesHours + x.gamesHours)
                  );
                  const pct = Math.max(total > 0 ? 8 : 0, Math.round((total / maxH) * 100));
                  return (
                    <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                      <div className="w-full rounded-t" style={{ height: `${pct}%`, backgroundColor: '#841C31' }} />
                      <span className="text-[9px]">{m.month}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={180} minHeight={120}>
                <BarChart data={stats.monthlyData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-line)',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="booksHours" name="Książki (h)" stackId="a" fill="#841C31" />
                  <Bar dataKey="moviesHours" name="Filmy (h)" stackId="a" fill="#3D5B47" />
                  <Bar dataKey="seriesHours" name="Seriale (h)" stackId="a" fill="#6E4B8A" />
                  <Bar dataKey="gamesHours" name="Gry (h)" stackId="a" fill="#A67B35" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      ),
    });

    // 6. Chapter II — Garden of the Year
    list.push({
      id: 'garden',
      section: 'Ogród',
      title: 'Rozdział II — Ogród Roku',
      render: () => (
        <div className="flex h-full min-h-[470px] flex-col justify-between p-6 sm:p-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: 'var(--gold)' }}>
              Rozdział II
            </p>
            <h3 className="mt-1 font-serif-display text-3xl font-semibold" style={{ color: 'var(--text-main)' }}>
              Ogród {selectedYear}
            </h3>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Każda książka rozkwita jako kwiat, a filmy, seriale i gry zapalają ciepłe latarenki.
            </p>
          </div>
          <div className="my-4">
            <BloomingGarden items={yearItems} onSelectItem={onOpenItem} compact />
          </div>
          <p className="text-center font-serif-display text-sm italic" style={{ color: 'var(--text-muted)' }}>
            {completedBooks.length > 0 || completedVisuals.length > 0
              ? `W tym roku zakwitło ${formatBooksCount(completedBooks.length)} i zaświeciło ${[
                  completedMovies.length > 0 ? formatMoviesCount(completedMovies.length) : null,
                  completedSeries.length > 0 ? formatSeriesCount(completedSeries.length) : null,
                  completedGames.length > 0 || (completedMovies.length === 0 && completedSeries.length === 0)
                    ? formatGamesCount(completedGames.length)
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}.`
              : 'Posadź pierwszą historię w tym roku, aby zobaczyć kwitnące patio.'}
          </p>
        </div>
      ),
    });

    // 7. Chapter III — Books Read (2 per page)
    const bookChunks = chunkArray(completedBooks, 2);
    if (bookChunks.length === 0) {
      list.push({
        id: 'books-empty',
        section: 'Książki',
        title: 'Rozdział III — Księgi',
        render: () => (
          <div className="flex h-full min-h-[470px] flex-col items-center justify-center p-8 text-center">
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: 'var(--gold)' }}>Rozdział III</p>
            <h3 className="mt-2 font-serif-display text-3xl font-semibold" style={{ color: 'var(--text-main)' }}>Księgi Przeczytane</h3>
            <p className="mt-3 max-w-xs font-serif-display text-base italic" style={{ color: 'var(--text-muted)' }}>
              Jeszcze puste karty w roku {selectedYear}. Gdy ukończysz książkę, automatycznie zagości właśnie tutaj.
            </p>
          </div>
        ),
      });
    } else {
      bookChunks.forEach((chunk, cIdx) => {
        list.push({
          id: `books-${cIdx}`,
          section: 'Książki',
          title: `Księgi (${cIdx + 1}/${bookChunks.length})`,
          render: () => (
            <div className="flex h-full min-h-[470px] flex-col p-6 sm:p-7">
              <div className="mb-3 flex items-baseline justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--gold)' }}>Rozdział III</p>
                  <h3 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>Księgi Przeczytane</h3>
                </div>
                <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>{cIdx + 1}/{bookChunks.length}</span>
              </div>
              <div className="flex flex-1 flex-col gap-4">
                {chunk.map((book) => (
                  <article
                    key={book.id}
                    className="flex gap-3.5 border-b pb-4 last:border-b-0"
                    style={{ borderColor: 'var(--border-line)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenItem(book)}
                      className="h-28 w-20 shrink-0 overflow-hidden rounded-t-2xl rounded-b-md border shadow-xs transition-transform hover:scale-105"
                      style={{ borderColor: 'var(--border-line)' }}
                    >
                      <CoverArtwork item={book} compact />
                    </button>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h4 className="font-serif-display text-xl font-semibold leading-tight" style={{ color: 'var(--text-main)' }}>
                        {book.title}
                      </h4>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {book.creator} · {formatDuration(getItemTotalMinutes(book))}
                      </p>
                      <RoseRating value={book.rating} readOnly size={14} showLabel />
                      {book.shortReview && (
                        <p className="line-clamp-2 text-xs leading-relaxed" style={{ color: 'var(--text-main)' }}>
                          {book.shortReview}
                        </p>
                      )}
                      {book.personalComment && (
                        <p className="line-clamp-1 font-handwriting text-lg" style={{ color: 'var(--accent)' }}>
                          {book.personalComment}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ),
        });
      });
    }

    // 8. Chapter IV — Movies & Games Completed (2 per page)
    const visualChunks = chunkArray(completedVisuals, 2);
    if (visualChunks.length === 0) {
      list.push({
        id: 'games-empty',
        section: visualTabLabel,
        title: `Rozdział IV — ${visualHeading}`,
        render: () => (
          <div className="flex h-full min-h-[470px] flex-col items-center justify-center p-8 text-center">
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: 'var(--gold)' }}>Rozdział IV</p>
            <h3 className="mt-2 font-serif-display text-3xl font-semibold" style={{ color: 'var(--text-main)' }}>{visualHeading}</h3>
            <p className="mt-3 max-w-xs font-serif-display text-base italic" style={{ color: 'var(--text-muted)' }}>
              Czeka na pierwszy ukończony seans lub przygodę w {selectedYear} roku.
            </p>
          </div>
        ),
      });
    } else {
      visualChunks.forEach((chunk, cIdx) => {
        list.push({
          id: `games-${cIdx}`,
          section: visualTabLabel,
          title: `${visualTabLabel} (${cIdx + 1}/${visualChunks.length})`,
          render: () => (
            <div className="flex h-full min-h-[470px] flex-col p-6 sm:p-7">
              <div className="mb-3 flex items-baseline justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--gold)' }}>Rozdział IV</p>
                  <h3 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>{visualHeading}</h3>
                </div>
                <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>{cIdx + 1}/{visualChunks.length}</span>
              </div>
              <div className="flex flex-1 flex-col gap-4">
                {chunk.map((game) => (
                  <article
                    key={game.id}
                    className="flex gap-3.5 border-b pb-4 last:border-b-0"
                    style={{ borderColor: 'var(--border-line)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenItem(game)}
                      className="h-28 w-20 shrink-0 overflow-hidden rounded-t-2xl rounded-b-md border shadow-xs transition-transform hover:scale-105"
                      style={{ borderColor: 'var(--border-line)' }}
                    >
                      <CoverArtwork item={game} compact />
                    </button>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-serif-display text-xl font-semibold leading-tight" style={{ color: 'var(--text-main)' }}>
                          {game.title}
                        </h4>
                        {game.kluskaApproved && <WaxSealBadge icon="kluska" color="#C0654A" size="sm" label={`Certyfikat ${getNameGenitive(kluskaName)}`} />}
                      </div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {game.platform} · {formatDuration(getItemTotalMinutes(game))}
                      </p>
                      <RoseRating value={game.rating} readOnly size={14} showLabel />
                      {game.shortReview && (
                        <p className="line-clamp-2 text-xs leading-relaxed" style={{ color: 'var(--text-main)' }}>
                          {game.shortReview}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ),
        });
      });
    }

    // 9. Chapter V — Pearls, Quotes & Seals
    list.push({
      id: 'pearls',
      section: 'Perły',
      title: 'Rozdział V — Perły Roku',
      render: () => (
        <div className="flex h-full min-h-[470px] flex-col justify-between p-6 sm:p-8">
          <div className="space-y-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--gold)' }}>Rozdział V</p>
              <h3 className="font-serif-display text-3xl font-semibold" style={{ color: 'var(--text-main)' }}>
                Perły & Rekordy Roku
              </h3>
            </div>
            <div className="space-y-2.5">
              {topPearls.length === 0 ? (
                <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>Brak pereł w tym roku.</p>
              ) : (
                topPearls.map((p, idx) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 border-b pb-2 text-sm" style={{ borderColor: 'var(--border-line)' }}>
                    <div className="min-w-0">
                      <span className="mr-2 font-serif-display italic font-semibold" style={{ color: 'var(--gold)' }}>0{idx + 1}.</span>
                      <span className="font-serif-display text-lg font-semibold" style={{ color: 'var(--text-main)' }}>{p.title}</span>
                    </div>
                    <RoseRating value={p.rating} readOnly size={13} />
                  </div>
                ))
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="block" style={{ color: 'var(--text-muted)' }}>Najdłuższa przygoda</span>
                <span className="font-semibold" style={{ color: 'var(--text-main)' }}>
                  {stats.longestAdventure ? `${stats.longestAdventure.title} (${formatDuration(getItemTotalMinutes(stats.longestAdventure))})` : '—'}
                </span>
              </div>
              <div>
                <span className="block" style={{ color: 'var(--text-muted)' }}>Ulubiony miesiąc</span>
                <span className="font-semibold" style={{ color: 'var(--text-main)' }}>{stats.favoriteMonthName}</span>
              </div>
            </div>
            {quotes[0]?.favoriteQuote && (
              <blockquote className="border-y py-3 text-center font-serif-display text-lg italic" style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}>
                <Quote className="mx-auto mb-1 h-3.5 w-3.5 opacity-55" style={{ color: 'var(--gold)' }} />
                „{quotes[0].favoriteQuote}”
              </blockquote>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-3">
            {unlockedBadges.slice(0, 6).map((b) => (
              <div key={b.id} title={b.title}>
                <WaxSealBadge icon={b.icon} color={b.color} size="sm" label={b.title} />
              </div>
            ))}
          </div>
        </div>
      ),
    });

    // 10. Chapter VI — Afterword & Time Capsule
    list.push({
      id: 'afterword',
      section: 'Posłowie',
      title: 'Rozdział VI — Posłowie',
      render: () => (
        <div className="flex h-full min-h-[470px] flex-col justify-between p-6 sm:p-8">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--gold)' }}>Rozdział VI</p>
                <h3 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
                  Posłowie & Kapsuła Czasu
                </h3>
              </div>
              <DictationButton
                onTranscript={(t) =>
                  onUpdateYearBook(selectedYear, { afterword: record.afterword ? `${record.afterword} ${t}` : t })
                }
              />
            </div>
            <label className="block space-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>Przemyślenia o roku {selectedYear}</span>
              <textarea
                rows={3}
                value={record.afterword || ''}
                onChange={(e) => onUpdateYearBook(selectedYear, { afterword: e.target.value })}
                className="w-full resize-none rounded-lg border border-dashed bg-transparent p-2 font-handwriting text-xl leading-snug"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-main)' }}
              />
            </label>
            <label className="block space-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>Najmilszy wieczór z {getNameInstrumental(kluskaName)}</span>
              <textarea
                rows={2}
                value={record.favoriteEveningWithKluska || ''}
                onChange={(e) => onUpdateYearBook(selectedYear, { favoriteEveningWithKluska: e.target.value })}
                className="w-full resize-none rounded-lg border border-dashed bg-transparent p-2 font-handwriting text-xl leading-snug"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-main)' }}
              />
            </label>
            <label className="block space-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>Czego życzę sobie na kolejny rok?</span>
              <textarea
                rows={2}
                value={record.nextYearWish || ''}
                onChange={(e) => onUpdateYearBook(selectedYear, { nextYearWish: e.target.value })}
                className="w-full resize-none rounded-lg border border-dashed bg-transparent p-2 font-handwriting text-xl leading-snug"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-main)' }}
              />
            </label>
          </div>

          <div className="pt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                const nextSealed = !record.isSealed;
                onUpdateYearBook(selectedYear, {
                  isSealed: nextSealed,
                  sealedDate: nextSealed ? todayIso() : undefined,
                });
                if (nextSealed) onCelebrate(`Księga Roku ${selectedYear} została uroczyście zapieczętowana!`);
              }}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap transition-opacity hover:opacity-90"
              style={{
                backgroundColor: record.isSealed ? 'var(--sage)' : 'var(--accent)',
                color: '#FFFFFF',
              }}
            >
              {record.isSealed ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              <span>{record.isSealed ? 'Rozpieczętuj tom' : 'Zapieczętuj ten tom lakową pieczęcią'}</span>
            </button>
          </div>
        </div>
      ),
    });

    // 11. Back Cover & Export
    list.push({
      id: 'back',
      section: 'Posłowie',
      title: 'Tylna Okładka & Eksport',
      render: () => (
        <div
          className="flex h-full min-h-[470px] flex-col items-center justify-between rounded-xl p-8 text-center"
          style={{ background: coverTheme.bg, color: coverTheme.foil }}
        >
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] opacity-80">Oprawa tomu {selectedYear}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {(Object.keys(COVER_THEME) as BookCoverColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onUpdateYearBook(selectedYear, { coverColor: c })}
                  className="rounded-lg border px-3 py-1.5 text-xs font-medium transition-transform hover:scale-105"
                  style={{
                    background: COVER_THEME[c].bg,
                    borderColor: record.coverColor === c ? '#FFFFFF' : 'rgba(255,255,255,0.3)',
                    color: '#FFFFFF',
                  }}
                >
                  {COVER_THEME[c].label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <BotanicalMotifSvg motif="olive" color={coverTheme.foil} className="mx-auto h-12 w-12" />
            <p className="font-serif-display text-xl italic">
              Zachowaj ten rok na pamiątkę
            </p>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FBF6F0] px-4 py-2.5 text-xs font-semibold text-[#2B2120] whitespace-nowrap hover:opacity-90"
              >
                <Printer className="h-4 w-4" />
                <span>Drukuj / Zapisz PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setWrappedOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold text-[#FBF6F0] whitespace-nowrap hover:bg-white/10"
                style={{ borderColor: coverTheme.foil }}
              >
                <Download className="h-4 w-4" />
                <span>Pobierz pocztówkę PNG</span>
              </button>
            </div>
          </div>

          <p className="text-[11px] opacity-75">
            Ogród Opowieści {userName === 'Joanna' ? 'Joanny' : userName} · {selectedYear}
          </p>
        </div>
      ),
    });

    return list;
  }, [
    selectedYear,
    coverTheme,
    record,
    userName,
    kluskaName,
    completedBooks,
    completedMovies,
    completedSeries,
    completedGames,
    completedVisuals,
    visualTabLabel,
    visualHeading,
    stats,
    yearItems,
    topPearls,
    quotes,
    unlockedBadges,
    onUpdateYearBook,
    onOpenItem,
    onCelebrate,
  ]);

  // Step size: 2 pages on desktop spread, 1 on mobile
  const step = isMobile ? 1 : 2;
  const maxIndex = isMobile ? Math.max(0, pages.length - 1) : Math.max(0, pages.length - (pages.length % 2 === 0 ? 2 : 1));
  const safeIndex = Math.min(pageIndex, maxIndex);

  const goPrev = () => {
    const next = Math.max(0, safeIndex - step);
    if (next !== safeIndex) {
      setFlipDir('prev');
      setPageIndex(next);
      if (paperSoundEnabled) playPaperFlipSound();
    }
  };

  const goNext = () => {
    const next = Math.min(maxIndex, safeIndex + step);
    if (next !== safeIndex) {
      setFlipDir('next');
      setPageIndex(next);
      if (paperSoundEnabled) playPaperFlipSound();
    }
  };

  const jumpToSection = (section: string) => {
    const found = pages.findIndex((p) => p.section === section);
    if (found < 0) return;
    const target = isMobile ? found : found % 2 === 0 ? found : Math.max(0, found - 1);
    setFlipDir(target >= safeIndex ? 'next' : 'prev');
    setPageIndex(target);
    if (paperSoundEnabled) playPaperFlipSound();
  };

  // Keyboard arrows navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Generate PNG preview when modal opens or format changes
  useEffect(() => {
    if (!wrappedOpen) return;
    void generateWrappedPng({
      items,
      yearFilter: selectedYear,
      coverColor: record.coverColor,
      userName,
      kluskaName,
      format: wrappedFormat,
    }).then(setWrappedPreview);
  }, [wrappedOpen, wrappedFormat, items, selectedYear, record.coverColor, userName, kluskaName]);

  const ribbonTabs = ['Okładka', 'Przedmowa', 'Statystyki', 'Ogród', 'Książki', visualTabLabel, 'Perły', 'Posłowie'];
  const ribbonColors = ['#841C31', '#B8533B', '#3D5B47', '#2F4F3B', '#8C4D3B', '#5E4B78', '#A67B35', '#422B21'];

  const leftPage = pages[safeIndex];
  const rightPage = !isMobile ? pages[safeIndex + 1] : undefined;

  return (
    <div className="space-y-6">
      {/* Header & Top controls */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Album pamiątkowy
          </p>
          <h1 className="font-serif-display text-3xl font-semibold sm:text-4xl" style={{ color: 'var(--text-main)' }}>
            Księga Roku {selectedYear}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePaperSound}
            aria-label={paperSoundEnabled ? 'Wycisz szelest kartek' : 'Włącz szelest kartek'}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap hover:opacity-80"
            style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)', backgroundColor: 'var(--bg-surface)' }}
          >
            {paperSoundEnabled ? <Volume2 className="h-4 w-4" style={{ color: 'var(--accent)' }} /> : <VolumeX className="h-4 w-4" />}
            <span>{paperSoundEnabled ? 'Dźwięk włączony' : 'Dźwięk kartki'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap hover:opacity-80"
            style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)', backgroundColor: 'var(--bg-surface)' }}
          >
            <Printer className="h-4 w-4" />
            <span>PDF / Drukuj</span>
          </button>
          <button
            type="button"
            onClick={() => setWrappedOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <Download className="h-4 w-4" />
            <span>Pocztówka PNG</span>
          </button>
        </div>
      </div>

      {/* Wooden Shelf of Year Volumes */}
      <div className="no-print">
        <div
          className="flex items-end gap-3 overflow-x-auto rounded-t-2xl border-x border-t px-6 pt-5 pb-3"
          style={{
            backgroundColor: 'var(--bg-linen)',
            borderColor: 'var(--border-line)',
          }}
        >
          {availableYears.map((yr) => {
            const yb = yearBooks[yr];
            const theme = COVER_THEME[yb?.coverColor ?? (yr === 2025 ? 'olive' : yr === 2027 ? 'terracotta' : 'burgundy')];
            const active = yr === selectedYear;
            return (
              <button
                key={yr}
                type="button"
                onClick={() => onSelectYear(yr)}
                className={`group relative flex h-28 w-16 shrink-0 flex-col items-center justify-between rounded-t-md rounded-b-xs border px-1.5 py-2.5 text-center transition-all sm:w-20 ${
                  active ? '-translate-y-2 shadow-xl' : 'opacity-85 hover:-translate-y-1 hover:opacity-100'
                }`}
                style={{
                  background: theme.bg,
                  borderColor: active ? theme.foil : 'rgba(255,255,255,0.2)',
                  color: theme.foil,
                }}
              >
                <span className="h-0.5 w-8 rounded-full opacity-60" style={{ backgroundColor: theme.foil }} />
                <span className="font-serif-display text-lg font-semibold tabular-nums">{yr}</span>
                {yb?.isSealed ? (
                  <WaxSealBadge icon="seal" color="#A63A46" size="sm" label="Zapieczętowana" />
                ) : (
                  <span className="h-0.5 w-8 rounded-full opacity-60" style={{ backgroundColor: theme.foil }} />
                )}
              </button>
            );
          })}
        </div>
        <div
          className="h-3.5 rounded-b-xl shadow-md"
          style={{ background: 'linear-gradient(180deg, var(--wood-light) 0%, var(--wood-mid) 50%, var(--wood-dark) 100%)' }}
        />
      </div>

      {/* Ribbon Chapter Tabs */}
      <div className="no-print flex flex-wrap gap-1.5">
        {ribbonTabs.map((sec, idx) => {
          const isActive = leftPage?.section === sec || rightPage?.section === sec;
          return (
            <button
              key={sec}
              type="button"
              onClick={() => jumpToSection(sec)}
              className="rounded-t-md rounded-b-sm px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-transform hover:-translate-y-0.5"
              style={{
                backgroundColor: isActive ? ribbonColors[idx % ribbonColors.length] : 'var(--bg-linen)',
                color: isActive ? '#FFFFFF' : 'var(--text-main)',
                border: `1px solid ${isActive ? 'transparent' : 'var(--border-line)'}`,
              }}
            >
              {sec}
            </button>
          );
        })}
      </div>

      {/* Interactive Flipbook Spread */}
      <div
        className="no-print flip-perspective relative mx-auto w-full max-w-[1060px]"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (dx < -45) goNext();
          if (dx > 45) goPrev();
        }}
      >
        <div
          key={`${selectedYear}_${safeIndex}_${isMobile ? 'm' : 'd'}`}
          className={`grid overflow-hidden rounded-2xl border p-2 sm:p-3 ${
            isMobile ? 'grid-cols-1' : 'grid-cols-2'
          } ${flipDir === 'next' ? 'animate-page-next' : 'animate-page-prev'}`}
          style={{
            background: coverTheme.bg,
            borderColor: coverTheme.edge,
            boxShadow: 'var(--shadow-book)',
          }}
        >
          {/* Left Page */}
          <div className="book-paper relative min-h-[470px] overflow-hidden rounded-l-xl border-r" style={{ borderColor: 'var(--border-line)' }}>
            {leftPage?.render()}
            {!isMobile && <div className="book-gutter-left pointer-events-none absolute inset-y-0 right-0 w-10" />}
          </div>

          {/* Right Page (Desktop/Tablet) */}
          {!isMobile && (
            <div className="book-paper relative min-h-[470px] overflow-hidden rounded-r-xl">
              <div className="book-gutter-right pointer-events-none absolute inset-y-0 left-0 w-10" />
              {rightPage ? (
                rightPage.render()
              ) : (
                <div className="flex h-full items-center justify-center p-8 text-center">
                  <p className="font-serif-display text-lg italic" style={{ color: 'var(--text-muted)' }}>
                    Koniec tomu {selectedYear}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Turn Controls */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goPrev}
            disabled={safeIndex <= 0}
            className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium whitespace-nowrap disabled:opacity-35"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Poprzednia</span>
          </button>

          <p className="text-xs font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {isMobile
              ? `Strona ${safeIndex + 1} z ${pages.length}`
              : `Strony ${safeIndex + 1}${rightPage ? `–${safeIndex + 2}` : ''} z ${pages.length}`}
          </p>

          <button
            type="button"
            onClick={goNext}
            disabled={safeIndex >= maxIndex}
            className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium whitespace-nowrap disabled:opacity-35"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
          >
            <span>Następna</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Wrapped PNG Generator Modal */}
      {wrappedOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Generator pocztówki PNG"
          onClick={(e) => {
            if (e.target === e.currentTarget) setWrappedOpen(false);
          }}
        >
          <div
            className="w-full max-w-lg rounded-2xl border p-6 shadow-2xl"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-line)' }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
                Pocztówka z Księgi {selectedYear}
              </h3>
              <button
                type="button"
                aria-label="Zamknij generator pocztówki"
                onClick={() => setWrappedOpen(false)}
                className="p-1 opacity-70 hover:opacity-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mb-4 flex gap-2">
              <button
                type="button"
                onClick={() => setWrappedFormat('story')}
                className="rounded-lg border px-3 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: wrappedFormat === 'story' ? 'var(--accent)' : 'var(--bg-linen)',
                  color: wrappedFormat === 'story' ? '#FFFFFF' : 'var(--text-main)',
                  borderColor: 'var(--border-line)',
                }}
              >
                Relacja 9:16
              </button>
              <button
                type="button"
                onClick={() => setWrappedFormat('square')}
                className="rounded-lg border px-3 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: wrappedFormat === 'square' ? 'var(--accent)' : 'var(--bg-linen)',
                  color: wrappedFormat === 'square' ? '#FFFFFF' : 'var(--text-main)',
                  borderColor: 'var(--border-line)',
                }}
              >
                Kwadrat 1:1
              </button>
            </div>
            <div className="flex max-h-[55vh] justify-center overflow-hidden rounded-xl border bg-black/5 p-3" style={{ borderColor: 'var(--border-line)' }}>
              {wrappedPreview && (
                <img
                  src={wrappedPreview}
                  alt={`Pocztówka roku ${selectedYear}`}
                  className="max-h-[50vh] w-auto rounded-lg shadow-md"
                />
              )}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWrappedOpen(false)}
                className="rounded-lg border px-4 py-2 text-xs font-medium"
                style={{ borderColor: 'var(--border-line)', color: 'var(--text-muted)' }}
              >
                Zamknij
              </button>
              <button
                type="button"
                onClick={() => {
                  if (wrappedPreview) {
                    downloadDataUrl(wrappedPreview, `ksiega-opowiesci-${selectedYear}-${wrappedFormat}.png`);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                <Download className="h-4 w-4" />
                <span>Pobierz PNG</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print-only Booklet rendering */}
      <div className="print-only-book" aria-hidden="true">
        {pages.map((p) => (
          <div key={p.id} className="print-page">
            {p.render(true)}
          </div>
        ))}
      </div>
    </div>
  );
}
