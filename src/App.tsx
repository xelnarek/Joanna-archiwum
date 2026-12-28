import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Download,
  Flower2,
  Heart,
  Home,
  Library,
  Mail,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import type {
  ActiveTimer,
  AppData,
  AppSettings,
  CatalogItem,
  CoverStyle,
  ItemStatus,
  ProposalItem,
  SessionEntry,
  ThemeId,
  ViewId,
  YearBookRecord,
  YearFilter,
  YearlyGoal,
} from './types';
import { createSeedData } from './data/seedData';
import { computeYearStats } from './utils/analytics';
import { formatDaysCount, formatEpisodesCount, generateId, isSeriesCategory, todayIso } from './utils/formatters';
import { decodeSyncPayload, mergeAppData } from './utils/shareLink';
import { exportJsonDownload, loadAppData, saveAppData } from './utils/storage';
import { FloatingTimerWidget } from './components/common/FloatingTimerWidget';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { PWAInstallButton } from './components/common/PWAInstallButton';
import { RosePetals } from './components/common/RosePetals';
import { ToastBanner, type ToastMessage } from './components/common/Toast';
import { ExLibrisLogo } from './components/illustrations/FlamencoArt';
import { KluskaMascot } from './components/illustrations/KluskaMascot';
import { ItemDetailDrawer } from './components/modals/ItemDetailDrawer';
import { ItemFormModal } from './components/modals/ItemFormModal';
import { QuickSessionModal } from './components/modals/QuickSessionModal';
import { CalendarSessionsView } from './views/CalendarSessions';
import { CatalogView } from './views/Catalog';
import { DashboardView } from './views/Dashboard';
import { GardenView } from './views/Garden';
import { ProposalsAndAiView } from './views/ProposalsAndAi';
import { SettingsView } from './views/Settings';
import { StatsView } from './views/Stats';
import { WishlistView } from './views/Wishlist';
import { YearBookView } from './views/YearBook';

const THEME_ORDER: ThemeId[] = ['seville', 'olive', 'velvet'];
const THEME_LABELS: Record<ThemeId, string> = {
  seville: 'Sewilla',
  olive: 'Oliwny',
  velvet: 'Aksamit',
};

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [view, setView] = useState<ViewId>('dashboard');
  const [yearFilter, setYearFilter] = useState<YearFilter>(() => data.settings.defaultYear || 2026);
  const [globalSearch, setGlobalSearch] = useState('');
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  // Modals & Drawers
  const [detailItemId, setDetailItemId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  const [formDefaultStatus, setFormDefaultStatus] = useState<ItemStatus>('completed');
  const [sessionModalItem, setSessionModalItem] = useState<CatalogItem | null>(null);
  const [sessionModalDefaultMins, setSessionModalDefaultMins] = useState<number>(45);

  // Toast & Petals
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [petalsActive, setPetalsActive] = useState(false);

  // Incoming #sync=... link confirmation modal
  const [pendingSyncData, setPendingSyncData] = useState<AppData | null>(null);

  // Active floating timer
  const [timer, setTimer] = useState<ActiveTimer | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const notify = (text: string, tone: ToastMessage['tone'] = 'info') => {
    setToast({ id: generateId('toast'), text, tone });
  };

  const triggerPetals = (message: string) => {
    setPetalsActive(true);
    notify(message, 'success');
    window.setTimeout(() => setPetalsActive(false), 3500);
  };

  // Persist to localStorage with QuotaExceededError toast handling
  useEffect(() => {
    const res = saveAppData(data);
    if (!res.ok && res.message) {
      notify(res.message, 'error');
    }
  }, [data]);

  // Apply theme & handwriting font attributes on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', data.settings.theme);
    document.documentElement.setAttribute('data-handwriting', data.settings.handwritingFont);
  }, [data.settings.theme, data.settings.handwritingFont]);

  // Detect #sync=... URL hash on initial load
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || !hash.includes('#sync=')) return;
    let cancelled = false;
    void decodeSyncPayload(hash).then((incoming) => {
      if (cancelled) return;
      if (incoming) {
        setPendingSyncData(incoming);
      } else {
        notify('Nie udało się odczytać linku synchronizacji.', 'error');
      }
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Global keyboard shortcuts: Escape closes modals/drawers, Ctrl+K or / focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (formOpen) setFormOpen(false);
        else if (sessionModalItem) setSessionModalItem(null);
        else if (detailItemId) setDetailItemId(null);
        else if (moreMenuOpen) setMoreMenuOpen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName || '')
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [formOpen, sessionModalItem, detailItemId, moreMenuOpen]);

  // Timer tick
  useEffect(() => {
    if (!timer || !timer.isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec(timer.elapsedBeforePauseSec + Math.floor((Date.now() - timer.startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer]);

  const activeYearNumber = yearFilter === 'all' ? data.settings.defaultYear : yearFilter;
  const wishlistCount = data.items.filter((i) => i.status === 'wishlist').length;
  const pendingProposalsCount = data.proposals.filter((p) => p.status === 'pending').length;
  const detailItem = useMemo(() => data.items.find((i) => i.id === detailItemId) ?? null, [data.items, detailItemId]);
  const timerItem = useMemo(() => (timer ? data.items.find((i) => i.id === timer.itemId) : undefined), [data.items, timer]);
  const currentGoal = data.yearlyGoals[activeYearNumber] ?? { books: 12, games: 8, hours: 180, pages: 4200 };
  const quickStats = useMemo(() => computeYearStats(data.items, yearFilter, data.settings.defaultYear), [data.items, yearFilter, data.settings.defaultYear]);

  // Mutations
  const handleSaveItem = (item: CatalogItem, isNew: boolean) => {
    setData((prev) => {
      const nextYears = prev.availableYears.includes(item.year)
        ? prev.availableYears
        : [...prev.availableYears, item.year].sort((a, b) => a - b);
      const oldItem = prev.items.find((x) => x.id === item.id);
      const oldLinkedId = oldItem?.linkedItemId;
      const newLinkedId = item.linkedItemId;

      const baseItems = isNew ? [item, ...prev.items] : prev.items.map((x) => (x.id === item.id ? item : x));
      // Keep linkedItemId bidirectional between paired entries
      const syncedItems = baseItems.map((x) => {
        if (x.id === item.id) return x;
        if (oldLinkedId && oldLinkedId !== newLinkedId && x.id === oldLinkedId && x.linkedItemId === item.id) {
          return { ...x, linkedItemId: undefined };
        }
        if (newLinkedId && x.id === newLinkedId) {
          return { ...x, linkedItemId: item.id };
        }
        return x;
      });
      return { ...prev, items: syncedItems, availableYears: nextYears };
    });
    if (isNew && item.status === 'completed') {
      triggerPetals(`„${item.title}” rozkwita w Twoim ogrodzie!`);
    } else {
      notify(isNew ? `Dodano „${item.title}”.` : `Zapisano zmiany w „${item.title}”.`, 'success');
    }
  };

  const handleDeleteItem = (id: string) => {
    const target = data.items.find((i) => i.id === id);
    setData((prev) => ({
      ...prev,
      items: prev.items
        .filter((i) => i.id !== id)
        .map((i) => (i.linkedItemId === id ? { ...i, linkedItemId: undefined } : i)),
    }));
    if (target) notify(`Usunięto „${target.title}”.`, 'info');
  };

  const handleDuplicateItem = (item: CatalogItem) => {
    const copy: CatalogItem = {
      ...item,
      id: generateId('item'),
      title: `${item.title} (powrót)`,
      status: 'in_progress',
      year: activeYearNumber,
      startDate: todayIso(),
      endDate: undefined,
      hours: 0,
      minutes: 0,
      currentPage: 0,
      progressPercent: 0,
      sessions: [],
    };
    setData((prev) => ({ ...prev, items: [copy, ...prev.items] }));
    setDetailItemId(copy.id);
    notify(`Utworzono ponowne przeżycie dla „${item.title}”.`, 'success');
  };

  const handleQuickAddMinutes = (itemId: string, mins: number) => {
    setData((prev) => ({
      ...prev,
      items: prev.items.map((i) => {
        if (i.id !== itemId) return i;
        const total = i.hours * 60 + i.minutes + mins;
        return {
          ...i,
          hours: Math.floor(total / 60),
          minutes: total % 60,
          sessions: [...i.sessions, { id: generateId('ses'), date: todayIso(), minutes: mins, note: 'Szybka sesja' }],
        };
      }),
    }));
    notify(`Dodano ${mins} min do sesji.`, 'success');
  };

  const handleAddSession = (itemId: string, session: SessionEntry) => {
    setData((prev) => ({
      ...prev,
      items: prev.items.map((i) => {
        if (i.id !== itemId) return i;
        const total = i.hours * 60 + i.minutes + session.minutes;
        const nextPage =
          session.pagesRead && i.pages
            ? Math.min(i.pages, (i.currentPage ?? 0) + session.pagesRead)
            : i.currentPage;
        const nextEp =
          session.episodesWatched && isSeriesCategory(i.category)
            ? i.totalEpisodes
              ? Math.min(i.totalEpisodes, (i.currentEpisode ?? 0) + session.episodesWatched)
              : (i.currentEpisode ?? 0) + session.episodesWatched
            : i.currentEpisode;
        const nextProgress =
          nextEp !== undefined && i.totalEpisodes && i.totalEpisodes > 0
            ? Math.round((nextEp / i.totalEpisodes) * 100)
            : nextPage && i.pages
              ? Math.round((nextPage / i.pages) * 100)
              : i.progressPercent;
        return {
          ...i,
          hours: Math.floor(total / 60),
          minutes: total % 60,
          currentPage: nextPage,
          currentEpisode: nextEp,
          progressPercent: nextProgress,
          sessions: [...i.sessions, session],
        };
      }),
    }));
    notify(`Zapisano sesję (${session.minutes} min).`, 'success');
  };

  const handleIncrementEpisode = (itemId: string) => {
    const target = data.items.find((i) => i.id === itemId);
    if (!target || !isSeriesCategory(target.category)) return;
    const nextEp = target.totalEpisodes
      ? Math.min(target.totalEpisodes, (target.currentEpisode ?? 0) + 1)
      : (target.currentEpisode ?? 0) + 1;
    const finishedAll = Boolean(target.totalEpisodes && nextEp >= target.totalEpisodes);

    setData((prev) => ({
      ...prev,
      items: prev.items.map((i) =>
        i.id === itemId
          ? {
              ...i,
              currentEpisode: nextEp,
              progressPercent: i.totalEpisodes ? Math.round((nextEp / i.totalEpisodes) * 100) : i.progressPercent,
              status: finishedAll ? 'completed' : i.status,
              endDate: finishedAll ? todayIso() : i.endDate,
            }
          : i
      ),
    }));

    if (finishedAll) {
      triggerPetals(`Finał! Ukończyłaś cały serial „${target.title}”!`);
    } else {
      notify(`Zapisano postęp: ${formatEpisodesCount(nextEp)}.`, 'success');
    }
  };

  const handleToggleCoverStyle = (itemId: string, style: CoverStyle) => {
    setData((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === itemId ? { ...i, coverStyle: style } : i)),
    }));
  };

  const handleSetCoverUrl = (itemId: string, coverUrl: string) => {
    setData((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === itemId ? { ...i, coverUrl, coverStyle: 'poster' } : i)),
    }));
    notify('Ustawiono plakat / okładkę.', 'success');
  };

  const handleMarkCompleted = (itemId: string) => {
    const target = data.items.find((i) => i.id === itemId);
    setData((prev) => ({
      ...prev,
      items: prev.items.map((i) =>
        i.id === itemId
          ? {
              ...i,
              status: 'completed',
              endDate: todayIso(),
              progressPercent: 100,
              currentPage: i.pages ?? i.currentPage,
              currentEpisode: i.totalEpisodes ?? i.currentEpisode,
            }
          : i
      ),
    }));
    if (target) triggerPetals(`Brawo! „${target.title}” ukończone — płatki róż dla Ciebie!`);
  };

  const handleStartWishlistNow = (itemId: string) => {
    setData((prev) => ({
      ...prev,
      items: prev.items.map((i) =>
        i.id === itemId ? { ...i, status: 'in_progress', year: activeYearNumber, startDate: todayIso() } : i
      ),
    }));
    notify('Przeniesiono do „Aktualnie przeżywam”!', 'success');
    setView('dashboard');
  };

  const handleStartTimer = (itemId?: string) => {
    const chosenId = itemId || data.items.find((i) => i.status === 'in_progress')?.id || data.items[0]?.id;
    if (!chosenId) {
      notify('Dodaj najpierw pozycję, aby uruchomić timer.', 'info');
      return;
    }
    setTimer({
      itemId: chosenId,
      startedAt: Date.now(),
      elapsedBeforePauseSec: 0,
      isRunning: true,
    });
    setElapsedSec(0);
  };

  const handleToggleTimerPause = () => {
    if (!timer) return;
    if (timer.isRunning) {
      const elapsed = timer.elapsedBeforePauseSec + Math.floor((Date.now() - timer.startedAt) / 1000);
      setTimer({ ...timer, isRunning: false, elapsedBeforePauseSec: elapsed });
      setElapsedSec(elapsed);
    } else {
      setTimer({ ...timer, isRunning: true, startedAt: Date.now() });
    }
  };

  const handleSaveTimer = () => {
    if (!timer) return;
    const item = data.items.find((i) => i.id === timer.itemId);
    const mins = Math.max(1, Math.round(elapsedSec / 60));
    setTimer(null);
    setElapsedSec(0);
    if (item) {
      setSessionModalDefaultMins(mins);
      setSessionModalItem(item);
    }
  };

  const handleUpdateYearBook = (year: number, patch: Partial<YearBookRecord>) => {
    setData((prev) => ({
      ...prev,
      yearBooks: {
        ...prev.yearBooks,
        [year]: {
          ...(prev.yearBooks[year] ?? { coverColor: 'burgundy', createdDate: `${year}-01-01` }),
          ...patch,
        },
      },
    }));
  };

  const handleAddYear = () => {
    const maxYear = Math.max(...data.availableYears, 2026);
    const nextYear = maxYear + 1;
    setData((prev) => ({
      ...prev,
      availableYears: [...prev.availableYears, nextYear].sort((a, b) => a - b),
      yearlyGoals: {
        ...prev.yearlyGoals,
        [nextYear]: prev.yearlyGoals[nextYear] ?? { books: 12, games: 8, hours: 180, pages: 4200 },
      },
      yearBooks: {
        ...prev.yearBooks,
        [nextYear]: prev.yearBooks[nextYear] ?? { coverColor: 'terracotta', createdDate: `${nextYear}-01-01` },
      },
    }));
    setYearFilter(nextYear);
    notify(`Dodano nowy rocznik ${nextYear}.`, 'success');
  };

  const handleSaveProposal = (proposal: ProposalItem, isNew: boolean) => {
    setData((prev) => ({
      ...prev,
      proposals: isNew ? [proposal, ...prev.proposals] : prev.proposals.map((p) => (p.id === proposal.id ? proposal : p)),
    }));
    notify(isNew ? `Włożono „${proposal.title}” do Złotej Koperty!` : 'Zaktualizowano kartkę.', 'success');
  };

  const handleAcceptProposal = (prop: ProposalItem, targetStatus: 'wishlist' | 'in_progress') => {
    const newItem: CatalogItem = {
      id: generateId('item'),
      title: prop.title,
      creator: prop.creator,
      category: prop.category,
      status: targetStatus,
      year: activeYearNumber,
      startDate: targetStatus === 'in_progress' ? todayIso() : undefined,
      hours: 0,
      minutes: 0,
      sumFromSessions: false,
      platform:
        prop.category === 'game' || prop.category === 'dlc'
          ? 'Nintendo Switch'
          : prop.category === 'movie'
            ? 'Kino / Streaming'
            : prop.category === 'series'
              ? 'Netflix / Streaming'
              : 'Papierowa',
      genre: 'Od męża',
      proceduralCover: { palette: 'crimson', motif: 'rose', archStyle: 'horseshoe' },
      rating: 0,
      kluskaApproved: false,
      wouldReplayOrReread: false,
      isFavoriteOfYear: false,
      moodTags: ['z koperty'],
      shortReview: '',
      hasSpoilers: false,
      personalComment: prop.message,
      recommendedBy: prop.fromName,
      estimatedHours: prop.estimatedHours,
      priority: 'high',
      sessions: [],
    };
    setData((prev) => ({
      ...prev,
      items: [newItem, ...prev.items],
      proposals: prev.proposals.map((p) => (p.id === prop.id ? { ...p, status: 'accepted' } : p)),
    }));
    notify(
      targetStatus === 'wishlist'
        ? `Dodano „${prop.title}” do Listy marzeń!`
        : `Zaczynasz „${prop.title}” — miłych chwil!`,
      'success'
    );
  };

  const cycleTheme = () => {
    const idx = THEME_ORDER.indexOf(data.settings.theme);
    const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    setData((prev) => ({ ...prev, settings: { ...prev.settings, theme: next } }));
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const handleUpdateGoal = (year: number, goal: YearlyGoal) => {
    setData((prev) => ({ ...prev, yearlyGoals: { ...prev.yearlyGoals, [year]: goal } }));
  };

  const navItems: Array<{ id: ViewId; label: string; icon: typeof Home; badge?: number }> = [
    { id: 'dashboard', label: 'Pulpit', icon: Home },
    { id: 'catalog', label: 'Katalog', icon: Library },
    { id: 'yearbook', label: 'Księga Roku', icon: BookOpen },
    { id: 'garden', label: 'Ogród Roku', icon: Flower2 },
    { id: 'calendar', label: 'Kalendarz & Sesje', icon: Calendar },
    { id: 'stats', label: 'Statystyki', icon: BarChart3 },
    { id: 'wishlist', label: 'Lista Marzeń', icon: Heart, badge: wishlistCount },
    { id: 'proposals', label: 'Złota Koperta', icon: Mail, badge: pendingProposalsCount > 0 ? pendingProposalsCount : undefined },
    { id: 'settings', label: 'Ustawienia & Kopia', icon: Settings },
  ];

  const openNewForm = (status: ItemStatus = 'completed') => {
    setEditingItem(null);
    setFormDefaultStatus(status);
    setFormOpen(true);
  };

  return (
    <div className="relative z-10 flex min-h-dvh">
      {/* Desktop Sidebar (272px, sticky h-screen) */}
      <aside
        className="no-print sticky top-0 hidden h-screen w-[272px] shrink-0 flex-col justify-between overflow-y-auto border-r px-4 py-5 lg:flex"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-line)' }}
      >
        <div className="space-y-5">
          {/* Logo */}
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="flex w-full items-center gap-3 px-1 text-left"
          >
            <ExLibrisLogo className="h-10 w-10 shrink-0" />
            <div className="min-w-0">
              <p className="truncate font-serif-display text-lg font-semibold leading-tight" style={{ color: 'var(--text-main)' }}>
                Ex Libris {data.settings.userName === 'Joanna' ? 'Joanny' : data.settings.userName}
              </p>
              <p className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Libros, Cine, Series y {data.settings.kluskaName}
              </p>
            </div>
          </button>

          {/* Year Switcher */}
          <div className="space-y-1 rounded-xl border p-1" style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}>
            <div className="grid grid-cols-3 gap-1">
              {data.availableYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setYearFilter(yr)}
                  className="rounded-lg px-2 py-1 text-center text-xs font-medium tabular-nums transition-colors"
                  style={{
                    backgroundColor: yearFilter === yr ? 'var(--bg-surface)' : 'transparent',
                    color: yearFilter === yr ? 'var(--accent)' : 'var(--text-muted)',
                    boxShadow: yearFilter === yr ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                  }}
                >
                  {yr}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 border-t pt-1" style={{ borderColor: 'var(--border-line)' }}>
              <button
                type="button"
                onClick={() => setYearFilter('all')}
                className="flex-1 rounded-lg px-2 py-1 text-center text-xs font-medium transition-colors"
                style={{
                  backgroundColor: yearFilter === 'all' ? 'var(--bg-surface)' : 'transparent',
                  color: yearFilter === 'all' ? 'var(--accent)' : 'var(--text-muted)',
                  boxShadow: yearFilter === 'all' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                Wszystkie lata
              </button>
              <button
                type="button"
                onClick={handleAddYear}
                aria-label="Dodaj nowy rok"
                title="Dodaj nowy rok"
                className="rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-muted)' }}
              >
                +
              </button>
            </div>
          </div>

          {/* Navigation */}
          <nav aria-label="Nawigacja główna" className="space-y-0.5">
            {navItems.map((nav) => {
              const Icon = nav.icon;
              const active = view === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setView(nav.id)}
                  className="relative flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent)' : 'var(--text-main)',
                    boxShadow: active ? 'inset 3px 0 0 var(--accent)' : 'none',
                  }}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{nav.label}</span>
                  </span>
                  {nav.badge !== undefined && (
                    <span
                      className="shrink-0 text-xs font-semibold tabular-nums"
                      style={{ color: nav.id === 'proposals' ? 'var(--gold)' : 'var(--text-muted)' }}
                    >
                      {nav.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Kluska Mini Corner + Quick Timer + JSON backup */}
        <div className="mt-5 space-y-3 border-t pt-4" style={{ borderColor: 'var(--border-line)' }}>
          <div className="flex items-center gap-2.5 rounded-xl border p-2.5" style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}>
            <KluskaMascot
              outfit={data.settings.kluskaOutfit}
              photoUrl={data.settings.kluskaPhoto}
              size={44}
              name={data.settings.kluskaName}
            />
            <div className="min-w-0 text-[11px]">
              <p className="font-semibold truncate" style={{ color: 'var(--text-main)' }}>
                {data.settings.kluskaName} czuwa
              </p>
              <p className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                Passa: {formatDaysCount(quickStats.streakDays)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleStartTimer()}
              className="inline-flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-medium whitespace-nowrap hover:opacity-90"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <Timer className="h-3.5 w-3.5" />
              <span>Start sesji</span>
            </button>
            <button
              type="button"
              onClick={() => {
                exportJsonDownload(`ogrod-opowiesci-${activeYearNumber}.json`, data);
                notify('Pobrano szybką kopię JSON.', 'success');
              }}
              className="inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium whitespace-nowrap hover:opacity-80"
              style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Kopia</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Topbar */}
        <header
          className="no-print sticky top-0 z-30 flex items-center justify-between gap-2 border-b px-3.5 py-2.5 backdrop-blur-md sm:gap-3 sm:px-8 sm:py-3"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 88%, transparent)',
            borderColor: 'var(--border-line)',
            paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
          }}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setView('dashboard')}
              className="lg:hidden shrink-0 active:scale-95 transition-transform"
              aria-label="Wróć na Pulpit"
            >
              <ExLibrisLogo className="h-8 w-8" />
            </button>

            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 opacity-55" />
              <input
                ref={searchInputRef}
                type="search"
                aria-label="Szukaj w katalogu, cytatach i notatkach"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  if (e.target.value.trim() && view !== 'catalog') setView('catalog');
                }}
                placeholder="Szukaj…"
                className="min-h-[38px] w-full rounded-xl border py-2 pl-9 pr-3 text-sm sm:min-h-0"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-line)',
                  color: 'var(--text-main)',
                }}
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <PWAInstallButton variant="compact" />

            <button
              type="button"
              onClick={() => setView('proposals')}
              aria-label={`Koperta od męża (${pendingProposalsCount} nowych)`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors hover:opacity-85 sm:h-9 sm:w-9"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: pendingProposalsCount > 0 ? 'var(--gold)' : 'var(--border-line)',
                color: pendingProposalsCount > 0 ? 'var(--gold)' : 'var(--text-muted)',
              }}
            >
              <Mail className="h-4 w-4" />
              {pendingProposalsCount > 0 && (
                <span
                  className="absolute top-2 right-2 h-2 w-2 rounded-full sm:top-1.5 sm:right-1.5"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
              )}
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Zmień motyw (obecny: ${THEME_LABELS[data.settings.theme]})`}
              className="inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-medium whitespace-nowrap transition-colors hover:opacity-85 sm:h-9 sm:w-auto sm:px-3"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-line)',
                color: 'var(--text-main)',
              }}
            >
              {data.settings.theme === 'velvet' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              <span className="hidden sm:inline">{THEME_LABELS[data.settings.theme]}</span>
            </button>

            <button
              type="button"
              onClick={() => openNewForm('completed')}
              aria-label="Dodaj nową pozycję"
              className="inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-opacity hover:opacity-90 sm:h-9 sm:w-auto sm:px-3.5"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Dodaj pozycję</span>
            </button>
          </div>
        </header>

        {/* Active View Content */}
        <main
          className={`mx-auto w-full flex-1 px-4 pt-5 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:pt-6 lg:pb-12 ${
            view === 'garden' ? 'max-w-[1480px] sm:px-6 lg:px-8' : 'max-w-[1380px] sm:px-8 lg:px-10'
          }`}
        >
          {view === 'dashboard' && (
            <DashboardView
              items={data.items}
              yearFilter={yearFilter}
              defaultYear={data.settings.defaultYear}
              goal={currentGoal}
              userName={data.settings.userName}
              kluskaName={data.settings.kluskaName}
              kluskaPhoto={data.settings.kluskaPhoto}
              kluskaOutfit={data.settings.kluskaOutfit}
              pendingProposalsCount={pendingProposalsCount}
              onNavigate={setView}
              onOpenItem={(item) => setDetailItemId(item.id)}
              onQuickAddMinutes={handleQuickAddMinutes}
              onIncrementEpisode={handleIncrementEpisode}
              onMarkCompleted={handleMarkCompleted}
              onStartTimer={(id) => handleStartTimer(id)}
              onOpenSessionModal={(item) => {
                setSessionModalDefaultMins(45);
                setSessionModalItem(item);
              }}
              onUpdateGoal={(g) => handleUpdateGoal(activeYearNumber, g)}
            />
          )}

          {view === 'catalog' && (
            <CatalogView
              items={data.items}
              yearFilter={yearFilter}
              defaultYear={data.settings.defaultYear}
              globalSearch={globalSearch}
              kluskaName={data.settings.kluskaName}
              onOpenItem={(item) => setDetailItemId(item.id)}
            />
          )}

          {view === 'yearbook' && (
            <YearBookView
              availableYears={data.availableYears}
              selectedYear={activeYearNumber}
              onSelectYear={(yr) => setYearFilter(yr)}
              items={data.items}
              yearBooks={data.yearBooks}
              onUpdateYearBook={handleUpdateYearBook}
              userName={data.settings.userName}
              kluskaName={data.settings.kluskaName}
              paperSoundEnabled={data.settings.paperSoundEnabled}
              onTogglePaperSound={() =>
                handleUpdateSettings({ paperSoundEnabled: !data.settings.paperSoundEnabled })
              }
              onOpenItem={(item) => setDetailItemId(item.id)}
              onCelebrate={triggerPetals}
            />
          )}

          {view === 'garden' && (
            <GardenView
              items={data.items}
              yearFilter={yearFilter}
              defaultYear={data.settings.defaultYear}
              season={data.settings.gardenSeason ?? 'spring'}
              nightMode={Boolean(data.settings.gardenNightMode)}
              kluskaName={data.settings.kluskaName}
              kluskaOutfit={data.settings.kluskaOutfit}
              onChangeSeason={(gardenSeason) => handleUpdateSettings({ gardenSeason })}
              onToggleNightMode={() => handleUpdateSettings({ gardenNightMode: !data.settings.gardenNightMode })}
              onOpenItem={(item) => setDetailItemId(item.id)}
            />
          )}

          {view === 'calendar' && (
            <CalendarSessionsView
              items={data.items}
              yearFilter={yearFilter}
              defaultYear={data.settings.defaultYear}
              onAddSession={handleAddSession}
              onOpenItem={(item) => setDetailItemId(item.id)}
            />
          )}

          {view === 'stats' && (
            <StatsView
              items={data.items}
              yearFilter={yearFilter}
              defaultYear={data.settings.defaultYear}
              onNavigate={setView}
            />
          )}

          {view === 'wishlist' && (
            <WishlistView
              items={data.items}
              onOpenItem={(item) => setDetailItemId(item.id)}
              onStartNow={handleStartWishlistNow}
              onOpenNewWishlist={() => openNewForm('wishlist')}
            />
          )}

          {view === 'proposals' && (
            <ProposalsAndAiView
              items={data.items}
              proposals={data.proposals}
              kluskaName={data.settings.kluskaName}
              onSaveProposal={handleSaveProposal}
              onDeleteProposal={(id) =>
                setData((prev) => ({ ...prev, proposals: prev.proposals.filter((p) => p.id !== id) }))
              }
              onUpdateProposalStatus={(id, status) =>
                setData((prev) => ({
                  ...prev,
                  proposals: prev.proposals.map((p) => (p.id === id ? { ...p, status } : p)),
                }))
              }
              onAcceptProposalToCatalog={handleAcceptProposal}
              onStartWishlistItem={handleStartWishlistNow}
              onNotify={notify}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              data={data}
              currentYear={activeYearNumber}
              onUpdateSettings={handleUpdateSettings}
              onUpdateGoal={handleUpdateGoal}
              onReplaceData={(next) => setData(next)}
              onMergeData={(incoming) =>
                setData((prev) => {
                  const existingIds = new Set(prev.items.map((i) => i.id));
                  const mergedItems = [
                    ...prev.items,
                    ...(incoming.items ?? []).filter((i) => !existingIds.has(i.id)),
                  ];
                  return {
                    ...prev,
                    items: mergedItems,
                    proposals: incoming.proposals
                      ? [...prev.proposals, ...incoming.proposals.filter((p) => !prev.proposals.some((ep) => ep.id === p.id))]
                      : prev.proposals,
                  };
                })
              }
              onClearToEmpty={() => {
                setData((prev) => ({ ...prev, items: [], proposals: [] }));
                notify('Wyczyszczono dane przykładowe.', 'info');
              }}
              onRestoreSeed={() => {
                const seed = createSeedData();
                setData(seed);
                setYearFilter(2026);
                notify('Przywrócono dane przykładowe.', 'success');
              }}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 items) */}
      <nav
        aria-label="Nawigacja mobilna"
        className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t px-1 pt-1.5 backdrop-blur-md lg:hidden"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 95%, transparent)',
          borderColor: 'var(--border-line)',
          paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))',
        }}
      >
        {([
          { id: 'dashboard', label: 'Pulpit', icon: Home },
          { id: 'catalog', label: 'Katalog', icon: Library },
          { id: 'yearbook', label: 'Księga', icon: BookOpen },
          { id: 'garden', label: 'Ogród', icon: Flower2 },
        ] as const).map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setView(item.id);
                setMoreMenuOpen(false);
              }}
              className="flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition-colors"
              style={{ color: active ? 'var(--accent)' : 'var(--text-muted)' }}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreMenuOpen(true)}
          className="relative flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition-colors"
          style={{ color: ['calendar', 'stats', 'wishlist', 'proposals', 'settings'].includes(view) ? 'var(--accent)' : 'var(--text-muted)' }}
        >
          <Menu className="h-5 w-5" />
          <span>Więcej</span>
          {pendingProposalsCount > 0 && (
            <span
              className="absolute top-2 right-[28%] h-2 w-2 rounded-full"
              style={{ backgroundColor: 'var(--gold)' }}
              aria-hidden="true"
            />
          )}
        </button>
      </nav>

      {/* Mobile "Więcej" Drawer */}
      {moreMenuOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-[2px] lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMoreMenuOpen(false);
          }}
        >
          <div
            className="max-h-[88dvh] w-full space-y-4 overflow-y-auto rounded-t-3xl border-t px-5 pt-3 shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-line)',
              paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))',
            }}
          >
            <div className="mx-auto h-1 w-10 rounded-full opacity-35" style={{ backgroundColor: 'var(--text-muted)' }} aria-hidden="true" />
            <div className="flex items-center justify-between">
              <span className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
                Więcej zakładek
              </span>
              <button
                type="button"
                onClick={() => setMoreMenuOpen(false)}
                aria-label="Zamknij menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Compact Year Selector for Mobile */}
            <div className="space-y-1.5 rounded-2xl border p-1.5" style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}>
              <p className="px-2 pt-0.5 text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                Rocznik
              </p>
              <div className="flex flex-wrap gap-1.5">
                {data.availableYears.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setYearFilter(yr)}
                    className="min-h-[38px] flex-1 rounded-xl px-2.5 text-xs font-semibold tabular-nums transition-colors"
                    style={{
                      backgroundColor: yearFilter === yr ? 'var(--bg-surface)' : 'transparent',
                      color: yearFilter === yr ? 'var(--accent)' : 'var(--text-muted)',
                      boxShadow: yearFilter === yr ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                    }}
                  >
                    {yr}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setYearFilter('all')}
                  className="min-h-[38px] flex-1 rounded-xl px-2.5 text-xs font-semibold whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: yearFilter === 'all' ? 'var(--bg-surface)' : 'transparent',
                    color: yearFilter === 'all' ? 'var(--accent)' : 'var(--text-muted)',
                    boxShadow: yearFilter === 'all' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                  }}
                >
                  Wszystkie
                </button>
                <button
                  type="button"
                  onClick={handleAddYear}
                  aria-label="Dodaj nowy rok"
                  className="min-h-[38px] rounded-xl px-3 text-sm font-semibold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {navItems.slice(4).map((nav) => {
                const Icon = nav.icon;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => {
                      setView(nav.id);
                      setMoreMenuOpen(false);
                    }}
                    className="flex min-h-[46px] items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium"
                    style={{
                      borderColor: 'var(--border-line)',
                      backgroundColor: view === nav.id ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                      color: view === nav.id ? 'var(--accent)' : 'var(--text-main)',
                    }}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      <span>{nav.label}</span>
                    </span>
                    {nav.badge !== undefined && <span className="tabular-nums text-xs font-semibold">{nav.badge}</span>}
                  </button>
                );
              })}
            </div>

            <PWAInstallButton variant="drawer" />
          </div>
        </div>
      )}

      {/* Detail Slide-Over Drawer */}
      <ItemDetailDrawer
        item={detailItem}
        allItems={data.items}
        kluskaName={data.settings.kluskaName}
        onClose={() => setDetailItemId(null)}
        onEdit={(item) => {
          setDetailItemId(null);
          setEditingItem(item);
          setFormOpen(true);
        }}
        onDelete={handleDeleteItem}
        onDuplicate={handleDuplicateItem}
        onStartTimer={(id) => {
          handleStartTimer(id);
          setDetailItemId(null);
        }}
        onOpenSessionModal={(item) => {
          setSessionModalDefaultMins(45);
          setSessionModalItem(item);
        }}
        onOpenLinkedItem={(linked) => setDetailItemId(linked.id)}
        onToggleCoverStyle={handleToggleCoverStyle}
        onSetCoverUrl={handleSetCoverUrl}
        onIncrementEpisode={handleIncrementEpisode}
      />

      {/* Add / Edit Item Form Modal */}
      {formOpen && (
        <ItemFormModal
          initialItem={editingItem}
          allItems={data.items}
          defaultYear={activeYearNumber}
          defaultStatus={formDefaultStatus}
          kluskaName={data.settings.kluskaName}
          onClose={() => setFormOpen(false)}
          onSave={handleSaveItem}
        />
      )}

      {/* Quick Session Modal */}
      {sessionModalItem && (
        <QuickSessionModal
          item={sessionModalItem}
          defaultMinutes={sessionModalDefaultMins}
          onClose={() => setSessionModalItem(null)}
          onSave={handleAddSession}
        />
      )}

      {/* Floating Session Timer */}
      <FloatingTimerWidget
        timer={timer}
        elapsedSec={elapsedSec}
        item={timerItem}
        onTogglePause={handleToggleTimerPause}
        onSave={handleSaveTimer}
        onCancel={() => {
          setTimer(null);
          setElapsedSec(0);
        }}
      />

      {/* Incoming #sync link confirmation modal */}
      {pendingSyncData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Import z linku synchronizacji"
        >
          <div
            className="w-full max-w-md space-y-4 rounded-2xl border p-6 shadow-2xl"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-line)' }}
          >
            <h2 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
              Wykryto link z kopią ogrodu
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Link zawiera <strong>{pendingSyncData.items.length}</strong> pozycji. Czy chcesz połączyć je z obecnym
              katalogiem, czy zastąpić wszystkie dane?
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingSyncData(null)}
                className="rounded-lg border px-3.5 py-2 text-xs font-medium"
                style={{ borderColor: 'var(--border-line)', color: 'var(--text-muted)' }}
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={() => {
                  setData(pendingSyncData);
                  setPendingSyncData(null);
                  notify('Zastąpiono katalog danymi z linku.', 'success');
                }}
                className="rounded-lg border px-3.5 py-2 text-xs font-medium"
                style={{ borderColor: 'var(--border-line)', color: '#9E2A3B' }}
              >
                Zastąp wszystko
              </button>
              <button
                type="button"
                onClick={() => {
                  setData((prev) => mergeAppData(prev, pendingSyncData));
                  setPendingSyncData(null);
                  notify('Połączono dane z linku z Twoim katalogiem!', 'success');
                }}
                className="rounded-lg px-4 py-2 text-xs font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                Połącz z obecnymi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Falling Rose Petals, Offline Indicator & Toast */}
      <RosePetals active={petalsActive} />
      <OfflineIndicator />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
