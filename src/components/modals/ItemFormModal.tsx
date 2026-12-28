import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Clapperboard, Gamepad2, ImagePlus, Loader2, Search, Trash2, Tv, X } from 'lucide-react';
import type {
  ArchStyle,
  CatalogItem,
  Category,
  CompanionType,
  ItemStatus,
  PaceLevel,
  ProceduralMotif,
  ProceduralPalette,
  WishlistPriority,
} from '../../types';
import {
  fetchTvMazeSeriesDetails,
  searchTitleSuggestions,
  type TitleSuggestion,
} from '../../utils/autocomplete';
import { PROCEDURAL_PALETTES, searchCovers, type CoverSearchCandidate } from '../../utils/covers';
import {
  generateId,
  getCategoryLabel,
  getNameGenitive,
  isBookCategory,
  isMovieCategory,
  isSeriesCategory,
  todayIso,
} from '../../utils/formatters';
import { compressImageFile } from '../../utils/storage';
import { CoverArtwork } from '../common/CoverArtwork';
import { DictationButton } from '../common/DictationButton';
import { RoseRating } from '../common/RoseRating';

type FormTab = 'basic' | 'time' | 'cover' | 'review' | 'details';

const TABS: Array<{ id: FormTab; label: string }> = [
  { id: 'basic', label: 'Podstawowe' },
  { id: 'time', label: 'Czas & Postęp' },
  { id: 'cover', label: 'Okładka & Zdjęcia' },
  { id: 'review', label: 'Recenzja & Notatki' },
  { id: 'details', label: 'Szczegóły & Tagi' },
];

const MOTIFS: Array<{ id: ProceduralMotif; label: string }> = [
  { id: 'rose', label: 'Róża' },
  { id: 'carnation', label: 'Goździk' },
  { id: 'peony', label: 'Peonia' },
  { id: 'lavender', label: 'Lawenda' },
  { id: 'sunflower', label: 'Słonecznik' },
  { id: 'olive', label: 'Oliwka' },
  { id: 'lantern', label: 'Latarenka' },
  { id: 'fan', label: 'Wachlarz' },
];

const ARCH_STYLES: Array<{ id: ArchStyle; label: string }> = [
  { id: 'semicircle', label: 'Półkolisty' },
  { id: 'horseshoe', label: 'Podkowiasty' },
  { id: 'pointed', label: 'Ostrołukowy' },
];

function makeBlankItem(defaultYear: number, defaultStatus: ItemStatus = 'completed'): CatalogItem {
  return {
    id: generateId('item'),
    title: '',
    creator: '',
    category: 'book',
    status: defaultStatus,
    year: defaultYear,
    startDate: defaultStatus === 'wishlist' ? undefined : todayIso(),
    endDate: defaultStatus === 'completed' ? todayIso() : undefined,
    hours: 0,
    minutes: 0,
    sumFromSessions: false,
    platform: 'Papierowa',
    genre: 'Literatura obyczajowa',
    companion: 'z Kluską',
    proceduralCover: { palette: 'crimson', motif: 'rose', archStyle: 'semicircle' },
    rating: 0,
    kluskaApproved: false,
    wouldReplayOrReread: false,
    isFavoriteOfYear: false,
    moodTags: [],
    shortReview: '',
    hasSpoilers: false,
    personalComment: '',
    priority: 'medium',
    sessions: [],
    memories: [],
  };
}

export function ItemFormModal({
  initialItem,
  allItems,
  defaultYear,
  defaultStatus,
  kluskaName,
  onClose,
  onSave,
}: {
  initialItem?: CatalogItem | null;
  allItems: CatalogItem[];
  defaultYear: number;
  defaultStatus?: ItemStatus;
  kluskaName: string;
  onClose: () => void;
  onSave: (item: CatalogItem, isNew: boolean) => void;
}) {
  const isNew = !initialItem;
  const [form, setForm] = useState<CatalogItem>(() =>
    initialItem ? { ...initialItem, moodTags: [...initialItem.moodTags], memories: [...(initialItem.memories ?? [])] } : makeBlankItem(defaultYear, defaultStatus)
  );
  const [tab, setTab] = useState<FormTab>('basic');
  const [tagsInput, setTagsInput] = useState((initialItem?.moodTags ?? []).join(', '));
  const [coverQuery, setCoverQuery] = useState(initialItem?.title ?? '');
  const [searching, setSearching] = useState(false);
  const [coverCandidates, setCoverCandidates] = useState<CoverSearchCandidate[]>([]);
  const [coverMsg, setCoverMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Live title autocomplete state
  const [suggestions, setSuggestions] = useState<TitleSuggestion[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [titleTouched, setTitleTouched] = useState(false);
  const [autofillNote, setAutofillNote] = useState('');
  const [lookupError, setLookupError] = useState(false);
  const suppressLookupRef = useRef(false);
  const autocompleteRef = useRef<HTMLDivElement | null>(null);

  const genreSuggestions = useMemo(() => {
    const base = [
      'Fantasy',
      'Dystopia',
      'Sci-Fi',
      'Obyczajowa / Dramat',
      'Kryminał / Thriller',
      'Romans',
      'Historyczna / Literatura faktu',
      'Klasyka',
      'Komedia / Satyra',
      'Przygodowa / Akcja',
      'Cozy / Niezależna',
      'RPG',
      'Strategia',
      'Platformowa',
    ];
    const fromItems = allItems.map((i) => i.genre).filter(Boolean);
    return Array.from(new Set([...fromItems, ...base])).slice(0, 24);
  }, [allItems]);

  const seriesSuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const item of allItems) {
      if (item.seriesName?.trim()) set.add(item.seriesName.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pl'));
  }, [allItems]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!titleTouched || tab !== 'basic') return;
    if (suppressLookupRef.current) {
      suppressLookupRef.current = false;
      return;
    }
    const query = form.title.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      setIsSuggesting(false);
      setLookupError(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSuggesting(true);
      setLookupError(false);
      try {
        const results = await searchTitleSuggestions(query, form.category, controller.signal);
        if (!controller.signal.aborted) {
          setSuggestions(results);
          setActiveIdx(results.length > 0 ? 0 : -1);
          setShowSuggestions(true);
        }
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError' && !controller.signal.aborted) {
          setSuggestions([]);
          setLookupError(true);
          setShowSuggestions(true);
        }
      } finally {
        if (!controller.signal.aborted) setIsSuggesting(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [form.title, form.category, titleTouched, tab]);

  const applySuggestion = async (s: TitleSuggestion) => {
    suppressLookupRef.current = true;
    setShowSuggestions(false);
    setSuggestions([]);
    setActiveIdx(-1);
    setCoverQuery(s.title);
    setForm((prev) => ({
      ...prev,
      title: s.title,
      creator: s.creator || prev.creator,
      genre: s.genre || prev.genre,
      platform: s.platform || prev.platform,
      pages: s.pages && isBookCategory(prev.category) ? s.pages : prev.pages,
      hours: s.hours !== undefined && prev.hours === 0 ? s.hours : prev.hours,
      minutes: s.minutes !== undefined && prev.hours === 0 && prev.minutes === 0 ? s.minutes : prev.minutes,
      coverUrl: s.coverUrl || prev.coverUrl,
      coverStyle: s.coverUrl ? 'poster' : prev.coverStyle,
    }));

    const parts: string[] = [];
    if (s.creator) parts.push('twórca');
    if (s.genre) parts.push('gatunek');
    if (s.platform && !isBookCategory(form.category)) parts.push(s.platform);
    if (s.pages) parts.push(`${s.pages} str.`);
    if (s.hours !== undefined || s.minutes !== undefined) {
      parts.push(`${s.hours ?? 0}h ${s.minutes ?? 0}m`);
    }
    if (s.coverUrl) parts.push('okładka');
    setAutofillNote(`Uzupełniono z ${s.source}${parts.length ? ` (${parts.join(', ')})` : ''}.`);

    if (s.tvMazeId && isSeriesCategory(form.category)) {
      const details = await fetchTvMazeSeriesDetails(s.tvMazeId);
      if (details.totalSeasons || details.totalEpisodes) {
        setForm((prev) => ({
          ...prev,
          totalSeasons: details.totalSeasons ?? prev.totalSeasons,
          totalEpisodes: details.totalEpisodes ?? prev.totalEpisodes,
        }));
        const epParts = [
          details.totalSeasons ? `${details.totalSeasons} sez.` : null,
          details.totalEpisodes ? `${details.totalEpisodes} odc.` : null,
        ].filter(Boolean);
        if (epParts.length) {
          setAutofillNote(`Uzupełniono z ${s.source} (${[...parts, ...epParts].join(', ')}).`);
        }
      }
    }
  };

  const update = <K extends keyof CatalogItem>(key: K, value: CatalogItem[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSearchCover = async () => {
    const q = coverQuery.trim() || form.title.trim();
    if (!q) {
      setCoverMsg('Wpisz tytuł, aby wyszukać okładkę.');
      return;
    }
    setSearching(true);
    setCoverMsg('');
    try {
      const results = await searchCovers(q, form.category);
      setCoverCandidates(results);
      if (results.length === 0) {
        setCoverMsg('Nie znaleziono okładek online — możesz wgrać własny plik albo użyć generatora botanicznego.');
      }
    } catch {
      setCoverMsg('Nie udało się połączyć z wyszukiwarką okładek.');
    } finally {
      setSearching(false);
    }
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 360, 0.68);
      setForm((prev) => ({ ...prev, coverUrl: dataUrl, coverStyle: 'poster' }));
      setCoverMsg('Okładka została skompresowana i zapisana.');
    } catch {
      setCoverMsg('Nie udało się przetworzyć pliku graficznego.');
    }
  };

  const handleAddMemory = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if ((form.memories ?? []).length >= 3) {
      setCoverMsg('Możesz dodać maksymalnie 3 zdjęcia wspomnień.');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file, 360, 0.65);
      update('memories', [
        ...(form.memories ?? []),
        { id: generateId('mem'), dataUrl, caption: '' },
      ]);
    } catch {
      setCoverMsg('Nie udało się dodać zdjęcia wspomnienia.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setTab('basic');
      setErrorMsg('Podaj tytuł opowieści.');
      return;
    }
    setErrorMsg('');
    const moodTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    onSave({ ...form, title: form.title.trim(), creator: form.creator.trim() || 'Autor nieznany', moodTags }, isNew);
    onClose();
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-line)',
    color: 'var(--text-main)',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Dodaj nową pozycję' : `Edytuj: ${form.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-line)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4" style={{ borderColor: 'var(--border-line)' }}>
          <h2 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
            {isNew ? 'Nowa opowieść w ogrodzie' : 'Edycja wpisu'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij formularz"
            className="rounded-lg p-1.5 hover:opacity-75"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div
          className="flex gap-1 overflow-x-auto border-b px-4 py-2"
          style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}
          role="tablist"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor: tab === t.id ? 'var(--bg-surface)' : 'transparent',
                color: tab === t.id ? 'var(--accent)' : 'var(--text-muted)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {errorMsg && (
            <p className="rounded-lg border px-3 py-2 text-xs font-medium" style={{ borderColor: '#9E2A3B', color: '#9E2A3B', backgroundColor: '#FDEEEF' }}>
              {errorMsg}
            </p>
          )}

          {tab === 'basic' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div ref={autocompleteRef} className="relative space-y-1 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="item-title-input"
                      className="text-xs font-medium"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Tytuł *
                    </label>
                    <span className="inline-flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-subtle)' }}>
                      {isSuggesting ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" style={{ color: 'var(--accent)' }} />
                          <span>Szukam podpowiedzi…</span>
                        </>
                      ) : (
                        <span>Autouzupełnianie według wybranej kategorii</span>
                      )}
                    </span>
                  </div>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                      style={{ color: 'var(--text-subtle)' }}
                    />
                    <input
                      id="item-title-input"
                      type="text"
                      required
                      autoComplete="off"
                      role="combobox"
                      aria-expanded={showSuggestions && (suggestions.length > 0 || lookupError)}
                      aria-controls="title-autocomplete-listbox"
                      aria-autocomplete="list"
                      value={form.title}
                      onFocus={() => {
                        if (suggestions.length > 0) setShowSuggestions(true);
                      }}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTitleTouched(true);
                        setAutofillNote('');
                        update('title', val);
                        setCoverQuery(val);
                      }}
                      onKeyDown={(e) => {
                        if (!showSuggestions || suggestions.length === 0) return;
                        if (e.key === 'ArrowDown') {
                          e.preventDefault();
                          const next = (activeIdx + 1) % suggestions.length;
                          setActiveIdx(next);
                          document.getElementById(`title-opt-${next}`)?.scrollIntoView({ block: 'nearest' });
                        } else if (e.key === 'ArrowUp') {
                          e.preventDefault();
                          const next = (activeIdx - 1 + suggestions.length) % suggestions.length;
                          setActiveIdx(next);
                          document.getElementById(`title-opt-${next}`)?.scrollIntoView({ block: 'nearest' });
                        } else if (e.key === 'Enter' && activeIdx >= 0 && suggestions[activeIdx]) {
                          e.preventDefault();
                          void applySuggestion(suggestions[activeIdx]);
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          setShowSuggestions(false);
                        }
                      }}
                      placeholder={
                        isBookCategory(form.category)
                          ? 'Np. Cień wiatru, Dune, Wiedźmin…'
                          : isMovieCategory(form.category)
                            ? 'Np. Dzień świra, Interstellar…'
                            : isSeriesCategory(form.category)
                              ? 'Np. Dark, The Bear, Wiedźmin…'
                              : 'Np. Gris, Baldur’s Gate 3, Stardew Valley…'
                      }
                      className="w-full rounded-lg border py-2 pr-3 pl-9 text-sm"
                      style={inputStyle}
                    />
                  </div>

                  {autofillNote && (
                    <p className="text-[11px] font-medium" style={{ color: 'var(--sage)' }}>
                      {autofillNote}
                    </p>
                  )}

                  {showSuggestions && (suggestions.length > 0 || (!isSuggesting && titleTouched && form.title.trim().length >= 2)) && (
                    <div
                      id="title-autocomplete-listbox"
                      role="listbox"
                      aria-label="Podpowiedzi tytułów"
                      className="absolute right-0 left-0 z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border shadow-xl"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-strong)',
                        boxShadow: 'var(--shadow-card-hover)',
                      }}
                    >
                      {suggestions.length === 0 ? (
                        <p className="px-3.5 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                          {lookupError
                            ? 'Nie udało się pobrać podpowiedzi online — możesz wpisać dane ręcznie.'
                            : 'Brak podpowiedzi dla tej frazy — możesz dodać wpis ręcznie.'}
                        </p>
                      ) : (
                        suggestions.map((s, idx) => {
                          const isActive = idx === activeIdx;
                          const CategoryIcon = isBookCategory(form.category)
                            ? BookOpen
                            : isMovieCategory(form.category)
                              ? Clapperboard
                              : isSeriesCategory(form.category)
                                ? Tv
                                : Gamepad2;
                          const metaBits = [
                            s.creator || null,
                            s.releaseYear ? String(s.releaseYear) : null,
                            s.genre || null,
                            s.platform && !isBookCategory(form.category) ? s.platform : null,
                            s.pages ? `${s.pages} str.` : null,
                            s.hours !== undefined || s.minutes !== undefined
                              ? `${s.hours ?? 0}h ${s.minutes ?? 0}m`
                              : null,
                          ].filter(Boolean);
                          return (
                            <button
                              key={s.id}
                              id={`title-opt-${idx}`}
                              type="button"
                              role="option"
                              aria-selected={isActive}
                              onMouseEnter={() => setActiveIdx(idx)}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => void applySuggestion(s)}
                              className="flex w-full items-center gap-3 border-b px-3 py-2.5 text-left transition-colors last:border-b-0"
                              style={{
                                borderColor: 'var(--border-line)',
                                backgroundColor: isActive ? 'var(--bg-linen)' : 'transparent',
                              }}
                            >
                              <div
                                className="flex h-12 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md border"
                                style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-canvas)' }}
                              >
                                {s.coverUrl ? (
                                  <img
                                    src={s.coverUrl}
                                    alt=""
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <CategoryIcon className="h-4 w-4" style={{ color: 'var(--text-subtle)' }} />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold" style={{ color: 'var(--text-main)' }}>
                                  {s.title}
                                </p>
                                <p className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                  {metaBits.length > 0 ? metaBits.join(' · ') : 'Brak dodatkowych metadanych'}
                                </p>
                              </div>
                              <span
                                className="shrink-0 text-[10px] font-medium whitespace-nowrap"
                                style={{ color: 'var(--text-subtle)' }}
                              >
                                {s.source}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Autor / Studio</span>
                  <input
                    type="text"
                    value={form.creator}
                    onChange={(e) => update('creator', e.target.value)}
                    placeholder="Np. Carlos Ruiz Zafón"
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Kategoria</span>
                  <select
                    value={form.category}
                    onChange={(e) => {
                      const cat = e.target.value as Category;
                      update('category', cat);
                      setSuggestions([]);
                      setAutofillNote('');
                      if (form.title.trim().length >= 2) setTitleTouched(true);
                      if (cat === 'game' || cat === 'dlc') update('platform', 'Nintendo Switch');
                      else if (cat === 'movie') update('platform', 'Kino / Streaming');
                      else if (cat === 'series') update('platform', 'Netflix / Streaming');
                      else if (cat === 'ebook') update('platform', 'Kindle');
                      else if (cat === 'audiobook') update('platform', 'Audioteka');
                      else update('platform', 'Papierowa');
                    }}
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  >
                    <option value="book">Książka</option>
                    <option value="ebook">E-book</option>
                    <option value="audiobook">Audiobook</option>
                    <option value="movie">Film</option>
                    <option value="series">Serial</option>
                    <option value="game">Gra</option>
                    <option value="dlc">DLC / Dodatek</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Status</span>
                  <select
                    value={form.status}
                    onChange={(e) => update('status', e.target.value as ItemStatus)}
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  >
                    <option value="completed">Ukończona</option>
                    <option value="in_progress">W trakcie</option>
                    <option value="wishlist">Lista marzeń</option>
                    <option value="paused">Wstrzymana</option>
                    <option value="abandoned">Porzucona</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Rok</span>
                  <input
                    type="number"
                    min={2000}
                    max={2100}
                    value={form.year}
                    onChange={(e) => update('year', Number(e.target.value))}
                    className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                    style={inputStyle}
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Gatunek</span>
                  <input
                    type="text"
                    list="genre-suggestions-list"
                    value={form.genre}
                    onChange={(e) => update('genre', e.target.value)}
                    placeholder="Np. Cozy / Przygodowa"
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  />
                  <datalist id="genre-suggestions-list">
                    {genreSuggestions.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Platforma / Wydanie</span>
                  <input
                    type="text"
                    value={form.platform}
                    onChange={(e) => update('platform', e.target.value)}
                    placeholder="Np. Papierowa, Kindle, Switch"
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  />
                </label>
              </div>
              <div className="pt-1">
                <span className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Ocena w różach (krok 0,5)
                </span>
                <RoseRating value={form.rating} onChange={(v) => update('rating', v)} showLabel size={24} />
              </div>
            </div>
          )}

          {tab === 'time' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Data rozpoczęcia</span>
                  <input
                    type="date"
                    value={form.startDate || ''}
                    onChange={(e) => update('startDate', e.target.value || undefined)}
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Data ukończenia</span>
                  <input
                    type="date"
                    value={form.endDate || ''}
                    onChange={(e) => update('endDate', e.target.value || undefined)}
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Godziny</span>
                  <input
                    type="number"
                    min={0}
                    value={form.hours}
                    onChange={(e) => update('hours', Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                    style={inputStyle}
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Minuty</span>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={form.minutes}
                    onChange={(e) => update('minutes', Math.min(59, Math.max(0, Number(e.target.value))))}
                    className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                    style={inputStyle}
                  />
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-main)' }}>
                <input
                  type="checkbox"
                  checked={form.sumFromSessions}
                  onChange={(e) => update('sumFromSessions', e.target.checked)}
                />
                <span>Automatycznie sumuj czas z zapisanych sesji (zamiast ręcznych godzin)</span>
              </label>

              <div className="grid gap-4 sm:grid-cols-3">
                {isBookCategory(form.category) && (
                  <>
                    <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      <span>Liczba stron</span>
                      <input
                        type="number"
                        min={0}
                        value={form.pages ?? ''}
                        onChange={(e) => update('pages', e.target.value ? Number(e.target.value) : undefined)}
                        className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                        style={inputStyle}
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      <span>Aktualna strona</span>
                      <input
                        type="number"
                        min={0}
                        value={form.currentPage ?? ''}
                        onChange={(e) => update('currentPage', e.target.value ? Number(e.target.value) : undefined)}
                        className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                        style={inputStyle}
                      />
                    </label>
                  </>
                )}
                {isSeriesCategory(form.category) && (
                  <>
                    <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      <span>Sezony (łącznie)</span>
                      <input
                        type="number"
                        min={1}
                        value={form.totalSeasons ?? ''}
                        onChange={(e) => update('totalSeasons', e.target.value ? Number(e.target.value) : undefined)}
                        className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                        style={inputStyle}
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      <span>Aktualny sezon</span>
                      <input
                        type="number"
                        min={1}
                        value={form.currentSeason ?? ''}
                        onChange={(e) => update('currentSeason', e.target.value ? Number(e.target.value) : undefined)}
                        className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                        style={inputStyle}
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      <span>Odcinki (łącznie)</span>
                      <input
                        type="number"
                        min={1}
                        value={form.totalEpisodes ?? ''}
                        onChange={(e) => update('totalEpisodes', e.target.value ? Number(e.target.value) : undefined)}
                        className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                        style={inputStyle}
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      <span>Obejrzane odcinki</span>
                      <input
                        type="number"
                        min={0}
                        value={form.currentEpisode ?? ''}
                        onChange={(e) => {
                          const val = e.target.value ? Number(e.target.value) : undefined;
                          setForm((prev) => ({
                            ...prev,
                            currentEpisode: val,
                            progressPercent:
                              val !== undefined && prev.totalEpisodes && prev.totalEpisodes > 0
                                ? Math.min(100, Math.round((val / prev.totalEpisodes) * 100))
                                : prev.progressPercent,
                          }));
                        }}
                        className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                        style={inputStyle}
                      />
                    </label>
                  </>
                )}
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Postęp (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.progressPercent ?? 0}
                    onChange={(e) => update('progressPercent', Math.min(100, Math.max(0, Number(e.target.value))))}
                    className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                    style={inputStyle}
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                <span>Zakładka / punkt zapisu</span>
                <input
                  type="text"
                  value={form.currentCheckpoint || ''}
                  onChange={(e) => update('currentCheckpoint', e.target.value || undefined)}
                  placeholder="Np. Rozdział 7 lub Akt II"
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                  style={inputStyle}
                />
              </label>

              {form.status === 'wishlist' && (
                <div className="grid gap-4 rounded-xl border p-4 sm:grid-cols-3" style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}>
                  <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    <span>Priorytet</span>
                    <select
                      value={form.priority || 'medium'}
                      onChange={(e) => update('priority', e.target.value as WishlistPriority)}
                      className="w-full rounded-lg border px-3 py-2 text-sm"
                      style={inputStyle}
                    >
                      <option value="high">Koniecznie wkrótce</option>
                      <option value="medium">Kiedyś</option>
                      <option value="low">Pomysł na prezent</option>
                    </select>
                  </label>
                  <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    <span>Szacowany czas (godz.)</span>
                    <input
                      type="number"
                      min={0}
                      value={form.estimatedHours ?? ''}
                      onChange={(e) => update('estimatedHours', e.target.value ? Number(e.target.value) : undefined)}
                      className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                      style={inputStyle}
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    <span>Link zewnętrzny</span>
                    <input
                      type="url"
                      value={form.externalLink || ''}
                      onChange={(e) => update('externalLink', e.target.value || undefined)}
                      placeholder="https://…"
                      className="w-full rounded-lg border px-3 py-2 text-sm"
                      style={inputStyle}
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {tab === 'cover' && (
            <div className="space-y-5">
              <div className="flex flex-col gap-5 sm:flex-row">
                <div className="mx-auto h-48 w-32 shrink-0 overflow-hidden rounded-t-[2rem] rounded-b-xl border shadow-sm sm:mx-0" style={{ borderColor: 'var(--border-line)' }}>
                  <CoverArtwork item={form} />
                </div>
                <div className="flex-1 space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={coverQuery}
                      onChange={(e) => setCoverQuery(e.target.value)}
                      placeholder="Szukaj okładki po tytule…"
                      className="flex-1 rounded-lg border px-3 py-2 text-sm"
                      style={inputStyle}
                    />
                    <button
                      type="button"
                      onClick={handleSearchCover}
                      disabled={searching}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap"
                      style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                    >
                      {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                      <span>Szukaj</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium" style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}>
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>Wgraj plik</span>
                      <input type="file" accept="image/*" onChange={handleUploadCover} className="hidden" />
                    </label>
                    {form.coverUrl && (
                      <div className="inline-flex overflow-hidden rounded-lg border text-xs font-medium" style={{ borderColor: 'var(--border-line)' }}>
                        <button
                          type="button"
                          onClick={() => update('coverStyle', 'poster')}
                          className="px-2.5 py-1.5"
                          style={{
                            backgroundColor: form.coverStyle !== 'botanical' ? 'var(--accent)' : 'var(--bg-linen)',
                            color: form.coverStyle !== 'botanical' ? 'var(--accent-text)' : 'var(--text-muted)',
                          }}
                        >
                          Plakat / Zdjęcie
                        </button>
                        <button
                          type="button"
                          onClick={() => update('coverStyle', 'botanical')}
                          className="border-l px-2.5 py-1.5"
                          style={{
                            borderColor: 'var(--border-line)',
                            backgroundColor: form.coverStyle === 'botanical' ? 'var(--accent)' : 'var(--bg-linen)',
                            color: form.coverStyle === 'botanical' ? 'var(--accent-text)' : 'var(--text-muted)',
                          }}
                        >
                          Botaniczna SVG
                        </button>
                      </div>
                    )}
                  </div>
                  <input
                    type="url"
                    value={form.coverUrl && !form.coverUrl.startsWith('data:') ? form.coverUrl : ''}
                    onChange={(e) => update('coverUrl', e.target.value || undefined)}
                    placeholder="Lub wklej własny adres URL obrazka…"
                    className="w-full rounded-lg border px-3 py-1.5 text-xs"
                    style={inputStyle}
                  />
                  {coverMsg && (
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{coverMsg}</p>
                  )}
                </div>
              </div>

              {coverCandidates.length > 0 && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {coverCandidates.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, coverUrl: c.coverUrl, coverStyle: 'poster' }))}
                      className="overflow-hidden rounded-lg border p-1 text-left transition-transform hover:scale-105"
                      style={{ borderColor: form.coverUrl === c.coverUrl ? 'var(--accent)' : 'var(--border-line)' }}
                    >
                      <img src={c.coverUrl} alt={c.title} referrerPolicy="no-referrer" className="h-20 w-full rounded object-cover" />
                      <p className="mt-1 truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>{c.source}</p>
                    </button>
                  ))}
                </div>
              )}

              {/* Botanical Cover Generator */}
              <div className="space-y-3 rounded-xl border p-4" style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}>
                <p className="text-xs font-semibold" style={{ color: 'var(--text-main)' }}>
                  Generator Botanicznej Okładki (zapasowy)
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="block space-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <span>Paleta</span>
                    <select
                      value={form.proceduralCover.palette}
                      onChange={(e) => update('proceduralCover', { ...form.proceduralCover, palette: e.target.value as ProceduralPalette })}
                      className="w-full rounded-lg border px-2 py-1.5 text-xs"
                      style={inputStyle}
                    >
                      {Object.entries(PROCEDURAL_PALETTES).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <span>Motyw</span>
                    <select
                      value={form.proceduralCover.motif}
                      onChange={(e) => update('proceduralCover', { ...form.proceduralCover, motif: e.target.value as ProceduralMotif })}
                      className="w-full rounded-lg border px-2 py-1.5 text-xs"
                      style={inputStyle}
                    >
                      {MOTIFS.map((m) => (
                        <option key={m.id} value={m.id}>{m.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <span>Łuk</span>
                    <select
                      value={form.proceduralCover.archStyle}
                      onChange={(e) => update('proceduralCover', { ...form.proceduralCover, archStyle: e.target.value as ArchStyle })}
                      className="w-full rounded-lg border px-2 py-1.5 text-xs"
                      style={inputStyle}
                    >
                      {ARCH_STYLES.map((a) => (
                        <option key={a.id} value={a.id}>{a.label}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              {/* Memories gallery */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Galeria wspomnień ({(form.memories ?? []).length}/3)
                  </span>
                  {(form.memories ?? []).length < 3 && (
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium" style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}>
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>Dodaj zdjęcie</span>
                      <input type="file" accept="image/*" onChange={handleAddMemory} className="hidden" />
                    </label>
                  )}
                </div>
                {(form.memories ?? []).length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {(form.memories ?? []).map((mem, idx) => (
                      <div key={mem.id} className="relative space-y-1 rounded-lg border p-1" style={{ borderColor: 'var(--border-line)' }}>
                        <img src={mem.dataUrl} alt="Wspomnienie" className="h-20 w-full rounded object-cover" />
                        <input
                          type="text"
                          value={mem.caption}
                          placeholder="Podpis…"
                          onChange={(e) => {
                            const next = [...(form.memories ?? [])];
                            next[idx] = { ...mem, caption: e.target.value };
                            update('memories', next);
                          }}
                          className="w-full rounded border px-1.5 py-1 text-[11px]"
                          style={inputStyle}
                        />
                        <button
                          type="button"
                          aria-label="Usuń zdjęcie wspomnienia"
                          onClick={() => update('memories', (form.memories ?? []).filter((m) => m.id !== mem.id))}
                          className="absolute top-2 right-2 rounded-full bg-black/60 p-1 text-white"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'review' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-xl border p-4" style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}>
                {(['story', 'atmosphere', 'emotions', 'artOrStyle'] as const).map((key) => {
                  const labels = { story: 'Fabuła', atmosphere: 'Klimat', emotions: 'Emocje', artOrStyle: 'Styl / Grafika' };
                  return (
                    <div key={key} className="space-y-1">
                      <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{labels[key]}</span>
                      <div>
                        <RoseRating
                          value={form.subRatings?.[key] ?? 0}
                          onChange={(v) => update('subRatings', { ...(form.subRatings ?? {}), [key]: v })}
                          size={16}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Krótka recenzja</label>
                  <DictationButton onTranscript={(t) => update('shortReview', form.shortReview ? `${form.shortReview} ${t}` : t)} />
                </div>
                <textarea
                  rows={3}
                  value={form.shortReview}
                  onChange={(e) => update('shortReview', e.target.value)}
                  placeholder="Co najbardziej Cię poruszyło lub zostało w pamięci?"
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                  style={inputStyle}
                />
                <label className="inline-flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <input
                    type="checkbox"
                    checked={form.hasSpoilers}
                    onChange={(e) => update('hasSpoilers', e.target.checked)}
                  />
                  <span>Recenzja zawiera spojlery (ukryj za osłoną)</span>
                </label>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Odręczna notatka na marginesie</label>
                  <DictationButton onTranscript={(t) => update('personalComment', form.personalComment ? `${form.personalComment} ${t}` : t)} />
                </div>
                <textarea
                  rows={2}
                  value={form.personalComment}
                  onChange={(e) => update('personalComment', e.target.value)}
                  placeholder="Np. Herbata jaśminowa i Kluska przy nogach…"
                  className="w-full rounded-lg border px-3 py-2 font-handwriting text-xl"
                  style={inputStyle}
                />
              </div>

              <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                <span>Ulubiony cytat</span>
                <input
                  type="text"
                  value={form.favoriteQuote || ''}
                  onChange={(e) => update('favoriteQuote', e.target.value || undefined)}
                  placeholder="Zdanie, które chcesz zachować…"
                  className="w-full rounded-lg border px-3 py-2 text-sm italic"
                  style={inputStyle}
                />
              </label>
            </div>
          )}

          {tab === 'details' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Nazwa serii / sagi</span>
                  <input
                    type="text"
                    list="series-suggestions-list"
                    value={form.seriesName || ''}
                    onChange={(e) => update('seriesName', e.target.value || undefined)}
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  />
                  <datalist id="series-suggestions-list">
                    {seriesSuggestions.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Tom / część</span>
                  <input
                    type="number"
                    min={1}
                    value={form.seriesNumber ?? ''}
                    onChange={(e) => update('seriesNumber', e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums"
                    style={inputStyle}
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Towarzysz</span>
                  <select
                    value={form.companion || 'z Kluską'}
                    onChange={(e) => update('companion', e.target.value as CompanionType)}
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  >
                    <option value="solo">Solo</option>
                    <option value="z Kluską">z Kluską</option>
                    <option value="z mężem">z mężem</option>
                    <option value="klub / znajomi">klub / znajomi</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Tempo / poziom</span>
                  <select
                    value={form.difficultyOrPace || 'wyważona'}
                    onChange={(e) => update('difficultyOrPace', e.target.value as PaceLevel)}
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  >
                    <option value="lekka">Lekka</option>
                    <option value="wyważona">Wyważona</option>
                    <option value="wymagająca">Wymagająca</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Źródło</span>
                  <input
                    type="text"
                    value={form.source || ''}
                    onChange={(e) => update('source', e.target.value || undefined)}
                    placeholder="Np. Biblioteczka, Prezent, Abonament"
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Gdzie przeżyta</span>
                  <input
                    type="text"
                    value={form.placeContext || ''}
                    onChange={(e) => update('placeContext', e.target.value || undefined)}
                    placeholder="Np. Fotel przy oknie, Kanapa"
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Polecone przez</span>
                  <input
                    type="text"
                    value={form.recommendedBy || ''}
                    onChange={(e) => update('recommendedBy', e.target.value || undefined)}
                    placeholder="Np. Twój mąż, Przyjaciółka"
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <span>Tagi nastroju (po przecinku)</span>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="ciepła, przytulna, słoneczna"
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium sm:col-span-2" style={{ color: 'var(--text-muted)' }}>
                  <span>Powiązana pozycja (porównanie książka ↔ film / serial)</span>
                  <select
                    value={form.linkedItemId || ''}
                    onChange={(e) => update('linkedItemId', e.target.value || undefined)}
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    style={inputStyle}
                  >
                    <option value="">Brak powiązania</option>
                    {allItems
                      .filter((candidate) => candidate.id !== form.id)
                      .map((candidate) => (
                        <option key={candidate.id} value={candidate.id}>
                          {candidate.title} ({getCategoryLabel(candidate.category)})
                        </option>
                      ))}
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap gap-4 pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-main)' }}>
                  <input
                    type="checkbox"
                    checked={form.kluskaApproved}
                    onChange={(e) => update('kluskaApproved', e.target.checked)}
                  />
                  <span>Certyfikat {getNameGenitive(kluskaName)}</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-main)' }}>
                  <input
                    type="checkbox"
                    checked={form.isFavoriteOfYear}
                    onChange={(e) => update('isFavoriteOfYear', e.target.checked)}
                  />
                  <span>Perła Roku</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-main)' }}>
                  <input
                    type="checkbox"
                    checked={form.wouldReplayOrReread}
                    onChange={(e) => update('wouldReplayOrReread', e.target.checked)}
                  />
                  <span>Chętnie wrócę</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-end gap-2 border-t px-6 py-4"
          style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}
        >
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
            className="rounded-lg px-5 py-2 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            {isNew ? 'Dodaj do ogrodu' : 'Zapisz zmiany'}
          </button>
        </div>
      </form>
    </div>
  );
}
