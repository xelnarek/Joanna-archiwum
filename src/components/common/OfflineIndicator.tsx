import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed right-4 left-4 bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-40 mx-auto flex max-w-sm items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-lg lg:right-auto lg:bottom-5 lg:left-5"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--gold)',
        color: 'var(--text-main)',
      }}
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--gold)' }} />
      <span>Tryb offline — korzystasz z zapisanych danych.</span>
    </div>
  );
}
