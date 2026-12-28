import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export function PWAInstallButton({
  variant = 'compact',
  className = '',
}: {
  variant?: 'compact' | 'drawer' | 'card';
  className?: string;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;
  // On desktop browsers without prompt and non-iOS, still show the helpful Settings card button,
  // while keeping compact header button hidden unless prompt/iOS is actually available.
  if (variant === 'compact' && !isInstallable && !isIOS) return null;

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <div
          className={`flex flex-col gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ${className}`}
          style={{ borderColor: 'var(--border-line)', backgroundColor: 'var(--bg-linen)' }}
        >
          <div className="flex items-start gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-serif-display text-xl font-semibold leading-tight" style={{ color: 'var(--text-main)' }}>
                Zainstaluj na telefonie
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Dodaj Ogród Joanny jako ikonę na ekranie głównym — działa płynnie na pełnym ekranie i offline.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClick}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            {isIOS ? <Share className="h-4 w-4" /> : <Download className="h-4 w-4" />}
            <span>{isInstallable ? 'Zainstaluj aplikację' : 'Jak dodać ikonę?'}</span>
          </button>
        </div>
      ) : variant === 'drawer' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`flex min-h-[46px] w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium ${className}`}
          style={{
            borderColor: 'var(--gold)',
            backgroundColor: 'var(--gold-soft)',
            color: 'var(--text-main)',
          }}
        >
          <span className="flex items-center gap-3">
            <Smartphone className="h-4 w-4" style={{ color: 'var(--gold)' }} />
            <span>{isInstallable ? 'Zainstaluj jako aplikację' : 'Dodaj na ekran telefonu'}</span>
          </span>
          {isIOS ? <Share className="h-4 w-4 opacity-70" /> : <Download className="h-4 w-4 opacity-70" />}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium whitespace-nowrap transition-colors hover:opacity-85 ${className}`}
          style={{
            borderColor: 'var(--gold)',
            backgroundColor: 'var(--gold-soft)',
            color: 'var(--text-main)',
          }}
          aria-label="Zainstaluj aplikację na telefonie"
        >
          {isIOS ? <Share className="h-3.5 w-3.5" style={{ color: 'var(--gold)' }} /> : <Download className="h-3.5 w-3.5" style={{ color: 'var(--gold)' }} />}
          <span className="hidden sm:inline">Zainstaluj</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Instrukcja instalacji na telefonie"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-2xl border p-6 shadow-2xl"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-line)' }}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-serif-display text-2xl font-semibold leading-tight" style={{ color: 'var(--text-main)' }}>
                {isIOS ? 'Instalacja na iPhone / iPad' : 'Dodaj ikonę na ekran'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Zamknij instrukcję"
                className="rounded-lg p-1 hover:opacity-75"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {isIOS ? (
              <ol className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-main)' }}>
                <li>1. Stuknij przycisk <strong>Udostępnij</strong> w dolnym pasku Safari.</li>
                <li>2. Przewiń listę i wybierz <strong>Do ekranu początkowego</strong>.</li>
                <li>3. Potwierdź przyciskiem <strong>Dodaj</strong> w prawym górnym rogu.</li>
              </ol>
            ) : (
              <ol className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-main)' }}>
                <li>1. Otwórz menu przeglądarki (trzy kropki w rogu ekranu).</li>
                <li>2. Wybierz <strong>Zainstaluj aplikację</strong> lub <strong>Dodaj do ekranu głównego</strong>.</li>
                <li>3. Aplikacja otworzy się jak zwykła apka, bez paska przeglądarki.</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rounded-xl py-2.5 text-sm font-semibold transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              Rozumiem
            </button>
          </div>
        </div>
      )}
    </>
  );
}
