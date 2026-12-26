import React, { useState } from 'react';
import {
  Clock,
  Dice5,
  Download,
  Heart,
  Mail,
  Pencil,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { CatalogItem, Category, ProposalItem } from '../types';
import { formatDatePl, generateId, getCategoryLabel, getNameDative, getNameGenitive, todayIso } from '../utils/formatters';
import { exportJsonDownload } from '../utils/storage';
import { SignaturePad } from '../components/common/SignaturePad';
import { AbanicoDivider, AzulejoCorner, WaxSealBadge } from '../components/illustrations/FlamencoArt';

export function ProposalsAndAiView({
  items,
  proposals,
  kluskaName,
  onSaveProposal,
  onDeleteProposal,
  onUpdateProposalStatus,
  onAcceptProposalToCatalog,
  onStartWishlistItem,
  onNotify,
}: {
  items: CatalogItem[];
  proposals: ProposalItem[];
  kluskaName: string;
  onSaveProposal: (proposal: ProposalItem, isNew: boolean) => void;
  onDeleteProposal: (id: string) => void;
  onUpdateProposalStatus: (id: string, status: ProposalItem['status']) => void;
  onAcceptProposalToCatalog: (proposal: ProposalItem, targetStatus: 'wishlist' | 'in_progress') => void;
  onStartWishlistItem: (itemId: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}) {
  // Proposal modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProposalItem | null>(null);
  const [pTitle, setPTitle] = useState('');
  const [pCreator, setPCreator] = useState('');
  const [pCategory, setPCategory] = useState<Category>('book');
  const [pMessage, setPMessage] = useState('');
  const [pFrom, setPFrom] = useState('Twój mąż');
  const [pHours, setPHours] = useState(8);
  const [pSig, setPSig] = useState<string | undefined>(undefined);

  // Roulette state
  const wishlist = items.filter((i) => i.status === 'wishlist');
  const [rouletteType, setRouletteType] = useState<'all' | 'books' | 'movies' | 'series' | 'games'>('all');
  const [spinning, setSpinning] = useState(false);
  const [picked, setPicked] = useState<CatalogItem | null>(null);

  const openNewProposal = () => {
    setEditing(null);
    setPTitle('');
    setPCreator('');
    setPCategory('book');
    setPMessage('');
    setPFrom('Twój mąż');
    setPHours(8);
    setPSig(undefined);
    setFormOpen(true);
  };

  const openEditProposal = (prop: ProposalItem) => {
    setEditing(prop);
    setPTitle(prop.title);
    setPCreator(prop.creator);
    setPCategory(prop.category);
    setPMessage(prop.message);
    setPFrom(prop.fromName);
    setPHours(prop.estimatedHours ?? 8);
    setPSig(prop.signatureDataUrl);
    setFormOpen(true);
  };

  const handleProposalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim()) return;
    const item: ProposalItem = {
      id: editing?.id ?? generateId('prop'),
      title: pTitle.trim(),
      creator: pCreator.trim() || 'Nieznany',
      category: pCategory,
      message: pMessage.trim(),
      fromName: pFrom.trim() || 'Twój mąż',
      dateAdded: editing?.dateAdded ?? todayIso(),
      estimatedHours: pHours > 0 ? pHours : undefined,
      signatureDataUrl: pSig,
      status: editing?.status ?? 'pending',
    };
    onSaveProposal(item, !editing);
    setFormOpen(false);
  };

  const handleImportCard = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<ProposalItem>;
        if (!parsed.title) throw new Error('Brak tytułu');
        onSaveProposal(
          {
            id: generateId('prop'),
            title: parsed.title,
            creator: parsed.creator || 'Nieznany',
            category: parsed.category || 'book',
            message: parsed.message || '',
            fromName: parsed.fromName || 'Twój mąż',
            dateAdded: todayIso(),
            estimatedHours: parsed.estimatedHours,
            signatureDataUrl: parsed.signatureDataUrl,
            status: 'pending',
          },
          true
        );
        onNotify(`Włożono kartkę „${parsed.title}” do Złotej Koperty!`, 'success');
      } catch {
        onNotify('Nie udało się odczytać pliku kartki JSON.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleSpinRoulette = () => {
    const pool = wishlist.filter((i) => {
      if (rouletteType === 'books') return i.category === 'book' || i.category === 'ebook' || i.category === 'audiobook';
      if (rouletteType === 'movies') return i.category === 'movie';
      if (rouletteType === 'series') return i.category === 'series';
      if (rouletteType === 'games') return i.category === 'game' || i.category === 'dlc';
      return true;
    });
    if (pool.length === 0) {
      onNotify('Brak pasujących tytułów na Liście marzeń.', 'info');
      return;
    }
    setSpinning(true);
    window.setTimeout(() => {
      const winner = pool[Math.floor(Math.random() * pool.length)];
      setPicked(winner);
      setSpinning(false);
    }, 650);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Propozycje i losowanie z listy marzeń
          </p>
          <h1 className="font-serif-display text-3xl font-semibold sm:text-4xl" style={{ color: 'var(--text-main)' }}>
            Złota Koperta
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap hover:opacity-80" style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)', backgroundColor: 'var(--bg-surface)' }}>
            <Upload className="h-3.5 w-3.5" />
            <span>Importuj kartkę JSON</span>
            <input type="file" accept="application/json" onChange={handleImportCard} className="hidden" />
          </label>
          <button
            type="button"
            onClick={openNewProposal}
            className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <Plus className="h-4 w-4" />
            <span>Wrzuć propozycję</span>
          </button>
        </div>
      </div>

      {/* Golden Envelopes */}
      <section className="space-y-4">
        {proposals.length === 0 ? (
          <div className="surface-linen rounded-2xl p-10 text-center">
            <Mail className="mx-auto mb-2 h-8 w-8 opacity-45" style={{ color: 'var(--gold)' }} />
            <p className="font-serif-display text-xl italic" style={{ color: 'var(--text-muted)' }}>
              Koperta czeka na pierwszą propozycję od męża.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {proposals.map((prop) => (
              <article
                key={prop.id}
                className="relative overflow-hidden rounded-2xl border p-6 shadow-md"
                style={{
                  backgroundColor: 'var(--bg-paper)',
                  borderColor: 'var(--gold)',
                }}
              >
                <AzulejoCorner className="pointer-events-none absolute top-2 right-2 h-7 w-7 opacity-60" position="tr" />
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium" style={{ color: 'var(--gold)' }}>
                      Od: {prop.fromName} · {formatDatePl(prop.dateAdded)} · {getCategoryLabel(prop.category)}
                    </p>
                    <h2 className="mt-1 font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
                      {prop.title}
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {prop.creator}
                      {prop.estimatedHours ? ` · ok. ${prop.estimatedHours} godz.` : ''}
                    </p>
                  </div>
                  <WaxSealBadge
                    icon={prop.status === 'accepted' ? 'rose' : 'seal'}
                    color={prop.status === 'accepted' ? '#3D5B47' : '#841C31'}
                    size="sm"
                    label={prop.status === 'pending' ? 'Nowa propozycja' : prop.status === 'accepted' ? 'Przyjęta' : 'Na później'}
                  />
                </div>

                {prop.message && (
                  <p className="mt-4 font-handwriting text-2xl leading-snug" style={{ color: 'var(--text-main)' }}>
                    „{prop.message}”
                  </p>
                )}

                {prop.signatureDataUrl && (
                  <img
                    src={prop.signatureDataUrl}
                    alt={`Podpis od ${prop.fromName}`}
                    className="mt-2 h-12 w-auto object-contain opacity-90"
                  />
                )}

                <div className="mt-5 flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
                  <button
                    type="button"
                    onClick={() => onAcceptProposalToCatalog(prop, 'wishlist')}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 hover:opacity-90"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                  >
                    <Heart className="h-3.5 w-3.5" />
                    <span>Lista marzeń</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAcceptProposalToCatalog(prop, 'in_progress')}
                    className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 hover:opacity-80"
                    style={{ borderColor: 'var(--sage)', color: 'var(--sage)' }}
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Zacznij</span>
                  </button>
                  {prop.status !== 'later' && (
                    <button
                      type="button"
                      onClick={() => onUpdateProposalStatus(prop.id, 'later')}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0"
                      style={{ borderColor: 'var(--border-line)', color: 'var(--text-muted)' }}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>Później</span>
                    </button>
                  )}
                  <div className="ml-auto flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Eksportuj kartkę ${prop.title}`}
                      onClick={() => exportJsonDownload(`kartka-${prop.title.toLowerCase().replace(/\s+/g, '-')}.json`, prop)}
                      className="rounded-lg border p-1.5"
                      style={{ borderColor: 'var(--border-line)', color: 'var(--text-muted)' }}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Edytuj propozycję ${prop.title}`}
                      onClick={() => openEditProposal(prop)}
                      className="rounded-lg border p-1.5"
                      style={{ borderColor: 'var(--border-line)', color: 'var(--text-muted)' }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Usuń propozycję ${prop.title}`}
                      onClick={() => onDeleteProposal(prop.id)}
                      className="rounded-lg border p-1.5"
                      style={{ borderColor: 'var(--border-line)', color: '#9E2A3B' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <AbanicoDivider label={`Ruletka Losu ${getNameGenitive(kluskaName)}`} />

      <div className="mx-auto w-full max-w-3xl">
        {/* Kluska Roulette */}
        <section className="surface-card flex flex-col justify-between space-y-4 rounded-2xl p-6">
          <div className="space-y-2">
            <h2 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
              Ruletka Losu {getNameGenitive(kluskaName)}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Nie możesz się zdecydować? Pozwól {getNameDative(kluskaName)} wylosować następny tytuł z Twojej Listy marzeń.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {([
                { id: 'all', label: 'Wszystko' },
                { id: 'books', label: 'Książki' },
                { id: 'movies', label: 'Filmy' },
                { id: 'series', label: 'Seriale' },
                { id: 'games', label: 'Gry' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRouletteType(t.id)}
                  className="rounded-lg border px-3 py-1.5 text-xs font-medium"
                  style={{
                    backgroundColor: rouletteType === t.id ? 'var(--accent-soft)' : 'transparent',
                    borderColor: rouletteType === t.id ? 'var(--accent)' : 'var(--border-line)',
                    color: rouletteType === t.id ? 'var(--accent)' : 'var(--text-muted)',
                  }}
                >
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleSpinRoulette}
                disabled={spinning}
                className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium hover:opacity-90"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                <Dice5 className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`} />
                <span>{spinning ? 'Losuję…' : 'Wylosuj'}</span>
              </button>
            </div>
          </div>

          {picked && (
            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--gold)', backgroundColor: 'var(--gold-soft)' }}>
              <p className="text-xs font-medium" style={{ color: 'var(--gold)' }}>Wylosowany tytuł</p>
              <p className="mt-1 font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
                {picked.title}
              </p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {picked.creator} · {getCategoryLabel(picked.category)}
              </p>
              <button
                type="button"
                onClick={() => onStartWishlistItem(picked.id)}
                className="mt-3 inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                <Play className="h-3.5 w-3.5" />
                <span>Zacznij teraz</span>
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Add/Edit Proposal Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Formularz propozycji"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFormOpen(false);
          }}
        >
          <form
            onSubmit={handleProposalSubmit}
            className="w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-4"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-line)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
                {editing ? 'Edytuj kartkę' : 'Nowa kartka w Złotej Kopercie'}
              </h3>
              <button type="button" onClick={() => setFormOpen(false)} aria-label="Zamknij formularz propozycji" className="p-1 opacity-70 hover:opacity-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                type="text"
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                placeholder="Tytuł *"
                className="rounded-lg border px-3 py-2 text-sm sm:col-span-2"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
              />
              <input
                type="text"
                value={pCreator}
                onChange={(e) => setPCreator(e.target.value)}
                placeholder="Autor / Studio"
                className="rounded-lg border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
              />
              <select
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value as Category)}
                className="rounded-lg border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
              >
                <option value="book">Książka</option>
                <option value="ebook">E-book</option>
                <option value="audiobook">Audiobook</option>
                <option value="movie">Film</option>
                <option value="series">Serial</option>
                <option value="game">Gra</option>
                <option value="dlc">DLC</option>
              </select>
              <input
                type="text"
                value={pFrom}
                onChange={(e) => setPFrom(e.target.value)}
                placeholder="Od kogo?"
                className="rounded-lg border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
              />
              <input
                type="number"
                min={1}
                value={pHours}
                onChange={(e) => setPHours(Number(e.target.value))}
                placeholder="Szac. godziny"
                className="rounded-lg border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
              />
            </div>
            <textarea
              rows={3}
              value={pMessage}
              onChange={(e) => setPMessage(e.target.value)}
              placeholder="Ciepła wiadomość dlaczego warto…"
              className="w-full rounded-lg border px-3 py-2 font-handwriting text-xl"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
            />
            <SignaturePad label="Podpis (opcjonalnie)" value={pSig} onChange={setPSig} compact />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border px-4 py-2 text-xs font-medium" style={{ borderColor: 'var(--border-line)', color: 'var(--text-muted)' }}>
                Anuluj
              </button>
              <button type="submit" className="rounded-lg px-4 py-2 text-xs font-medium" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
                Zapisz w Kopercie
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
