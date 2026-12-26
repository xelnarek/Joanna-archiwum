import { Pause, Play, Save, Timer, X } from 'lucide-react';
import type { ActiveTimer, CatalogItem } from '../../types';

function formatClock(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function FloatingTimerWidget({
  timer,
  elapsedSec,
  item,
  onTogglePause,
  onSave,
  onCancel,
}: {
  timer: ActiveTimer | null;
  elapsedSec: number;
  item: CatalogItem | undefined;
  onTogglePause: () => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  if (!timer || !item) return null;

  return (
    <div
      className="no-print fixed bottom-20 left-4 right-4 z-40 flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 shadow-xl sm:left-auto sm:right-6 sm:w-auto sm:min-w-[330px] lg:bottom-6"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--accent)',
        boxShadow: 'var(--shadow-book)',
      }}
      role="region"
      aria-label="Aktywny timer sesji"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
        >
          <Timer className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold" style={{ color: 'var(--text-main)' }}>
            {item.title}
          </p>
          <p className="font-mono text-sm font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
            {formatClock(elapsedSec)}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={timer.isRunning ? 'Wstrzymaj timer' : 'Wznów timer'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors hover:opacity-80"
          style={{ borderColor: 'var(--border-line)', color: 'var(--text-main)' }}
        >
          {timer.isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onSave}
          aria-label="Zapisz sesję"
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
        >
          <Save className="h-3.5 w-3.5" />
          <span>Zapisz</span>
        </button>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Anuluj timer"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-opacity hover:opacity-70"
          style={{ color: 'var(--text-muted)' }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
