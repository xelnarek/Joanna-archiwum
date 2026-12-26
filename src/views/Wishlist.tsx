import { useMemo, useState } from 'react';
import { ExternalLink, Play, Plus } from 'lucide-react';
import type { CatalogItem, WishlistPriority } from '../types';
import { getCategoryLabel, getPriorityLabel } from '../utils/formatters';
import { CoverArtwork } from '../components/common/CoverArtwork';

export function WishlistView({
  items,
  onOpenItem,
  onStartNow,
  onOpenNewWishlist,
}: {
  items: CatalogItem[];
  onOpenItem: (item: CatalogItem) => void;
  onStartNow: (itemId: string) => void;
  onOpenNewWishlist: () => void;
}) {
  const [priorityFilter, setPriorityFilter] = useState<WishlistPriority | 'all'>('all');
  const [maxHours, setMaxHours] = useState<number>(0);

  const wishlist = useMemo(
    () =>
      items
        .filter((i) => i.status === 'wishlist')
        .filter((i) => (priorityFilter === 'all' ? true : (i.priority || 'medium') === priorityFilter))
        .filter((i) => (maxHours > 0 ? (i.estimatedHours ?? 0) <= maxHours : true)),
    [items, priorityFilter, maxHours]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Wspólna dla wszystkich lat · {wishlist.length} na liście
          </p>
          <h1 className="font-serif-display text-3xl font-semibold sm:text-4xl" style={{ color: 'var(--text-main)' }}>
            Lista Marzeń
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenNewWishlist}
          className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap hover:opacity-90"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
        >
          <Plus className="h-4 w-4" />
          <span>Dodaj marzenie</span>
        </button>
      </div>

      {/* Filters */}
      <div className="surface-card flex flex-wrap items-center gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap gap-1 rounded-xl border p-1" style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}>
          {([
            { id: 'all', label: 'Wszystkie' },
            { id: 'high', label: 'Koniecznie wkrótce' },
            { id: 'medium', label: 'Kiedyś' },
            { id: 'low', label: 'Pomysł na prezent' },
          ] as const).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setPriorityFilter(btn.id)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap"
              style={{
                backgroundColor: priorityFilter === btn.id ? 'var(--bg-surface)' : 'transparent',
                color: priorityFilter === btn.id ? 'var(--accent)' : 'var(--text-muted)',
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Maksymalny czas"
          value={maxHours}
          onChange={(e) => setMaxHours(Number(e.target.value))}
          className="rounded-lg border px-3 py-2 text-xs"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
        >
          <option value={0}>Dowolna długość</option>
          <option value={5}>Do 5 godzin</option>
          <option value={12}>Do 12 godzin</option>
          <option value={25}>Do 25 godzin</option>
        </select>
      </div>

      {wishlist.length === 0 ? (
        <div className="surface-linen rounded-2xl p-12 text-center">
          <p className="font-serif-display text-2xl italic" style={{ color: 'var(--text-muted)' }}>
            Lista marzeń jest teraz pusta — czas dopisać kolejną przygodę!
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {wishlist.map((item) => (
            <article key={item.id} className="surface-card flex gap-4 rounded-2xl p-5">
              <button
                type="button"
                onClick={() => onOpenItem(item)}
                className="h-36 w-24 shrink-0 overflow-hidden rounded-t-[1.6rem] rounded-b-lg border shadow-xs"
                style={{ borderColor: 'var(--border-line)' }}
              >
                <CoverArtwork item={item} compact />
              </button>
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-xs" style={{ color: 'var(--gold)' }}>
                    {getPriorityLabel(item.priority)} · {getCategoryLabel(item.category)}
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
                    {item.creator} · {item.genre}
                    {item.estimatedHours ? ` · ok. ${item.estimatedHours} godz.` : ''}
                  </p>
                  {item.personalComment && (
                    <p className="font-handwriting text-lg leading-snug" style={{ color: 'var(--text-main)' }}>
                      {item.personalComment}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onStartNow(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:opacity-90"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Zacznij teraz!</span>
                  </button>
                  {item.externalLink && (
                    <a
                      href={item.externalLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Więcej</span>
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
